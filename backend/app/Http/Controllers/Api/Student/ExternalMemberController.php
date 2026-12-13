<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\StoreExternalMemberRequest;
use App\Http\Resources\Student\MyTeamResource;
use App\Models\AcademicTerm;
use App\Models\Team;
use App\Models\TeamExternalMember;
use App\Notifications\ExternalMemberInvitationNotification;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;

// أعضاء الفريق غير المسجّلين بالمنصة: القائد يضيفهم باسم وبريد، ويُربطون تلقائياً عند تسجيلهم
class ExternalMemberController extends Controller
{
    // العلاقات التي يحتاجها MyTeamResource
    private const WITH = ['members.student', 'externalMembers', 'idea', 'supervisor', 'academicTerm'];

    // POST /api/student/team/external-members   { name, email }
    public function store(StoreExternalMemberRequest $request): JsonResponse
    {
        $leader = $request->user();
        $term   = AcademicTerm::current();
        $team   = $term ? $leader->ledTeamInTerm($term->id) : null;

        if (! $team) {
            return $this->forbidden('هذا الإجراء متاح لقائد الفريق فقط');
        }

        if ($blocked = $this->locked($team)) {
            return $blocked;
        }

        $data = $request->validated();

        try {
            $result = DB::transaction(function () use ($team, $term, $leader, $data) {
                // قفل صف الفريق: إضافتان أو إضافة وقبول طلب في نفس اللحظة لا يتجاوزان السعة
                $team = Team::query()->lockForUpdate()->find($team->id);

                // البريد مضاف مسبقاً في هذا الفصل (لفريقي أو لفريق آخر)
                $existing = TeamExternalMember::where('email', $data['email'])
                    ->where('academic_term_id', $term->id)
                    ->first();

                if ($existing) {
                    return $existing->team_id === $team->id ? 'already_mine' : 'other_team';
                }

                // المقاعد: المسجّلون + غير المسجّلين + الدعوات المعلّقة لا يتجاوزون السعة
                $freeSeats          = $team->freeSeats();
                $pendingInvitations = $team->joinRequests()->invitations()->pending()->count();

                if ($freeSeats === 0) {
                    return 'full';
                }

                if ($pendingInvitations >= $freeSeats) {
                    return ['invitations', $pendingInvitations, $freeSeats];
                }

                $member = TeamExternalMember::create([
                    'team_id'          => $team->id,
                    'academic_term_id' => $term->id,
                    'added_by'         => $leader->id,
                    'name'             => $data['name'],
                    'email'            => $data['email'],
                ]);

                // امتلأ الفريق: الطلبات الواردة المعلّقة تُرفض (نفس قاعدة قبول عضو)
                if ($team->isFull()) {
                    $team->joinRequests()->pending()->requests()
                        ->update(['status' => 'rejected', 'responded_at' => now()]);
                }

                return $member;
            });
        } catch (UniqueConstraintViolationException) {
            $result = 'other_team';     // سباق نادر: نفس البريد أُضيف في نفس اللحظة
        }

        if ($result === 'already_mine') {
            return $this->fieldError('هذا الشخص مضاف إلى فريقك بالفعل');
        }

        if ($result === 'other_team') {
            return $this->fieldError('هذا البريد مضاف إلى فريق آخر في هذا الفصل');
        }

        if ($result === 'full') {
            return $this->fail('فريقك ممتلئ، لا يمكن إضافة أعضاء');
        }

        if (is_array($result)) {
            [, $pending, $free] = $result;

            return $this->fail("لديك {$pending} دعوات معلّقة وعدد المقاعد الشاغرة {$free}، ألغِ دعوة أولاً لتضيف عضواً غير مسجّل");
        }

        // إيميل دعوة للتسجيل (فشل الإرسال لا يُفشل الإضافة)
        try {
            Notification::route('mail', $result->email)
                ->notify(new ExternalMemberInvitationNotification($result->name, $leader->name, $team->name));
        } catch (\Throwable $e) {
            Log::warning('External member invitation mail failed: ' . $e->getMessage());
        }

        return response()->json([
            'message'         => 'تمت إضافة ' . $result->name . ' إلى الفريق، وسيُربط حسابه تلقائياً عند تسجيله بنفس البريد',
            'external_member' => $result->toApi(),
            'team'            => new MyTeamResource(Team::with(self::WITH)->find($team->id)),
        ], 201);
    }

    // DELETE /api/student/team/external-members/{id}
    public function destroy(Request $request, int $id): JsonResponse
    {
        $term = AcademicTerm::current();
        $team = $term ? $request->user()->ledTeamInTerm($term->id) : null;

        if (! $team) {
            return $this->forbidden('هذا الإجراء متاح لقائد الفريق فقط');
        }

        // ليس في فريقي = غير موجود
        $member = $team->externalMembers()->whereKey($id)->first();

        if (! $member) {
            return $this->notFound('هذا العضو غير موجود في فريقك');
        }

        if ($team->isFinalized()) {
            return $this->fail('اعتمدت اللجنة العلامات النهائية لفريقك، لا يمكن تعديل الأعضاء');
        }

        $member->delete();

        return response()->json([
            'message' => 'تمت إزالة ' . $member->name . ' من الفريق',
            'team'    => new MyTeamResource(Team::with(self::WITH)->find($team->id)),
        ]);
    }

    // ---------- دوال مساعدة ----------

    // لا إضافة لفريق مرفوض أو مغلق أو اعتُمدت علاماته
    private function locked(Team $team): ?JsonResponse
    {
        if ($team->status === 'rejected') {
            return $this->fail('رفض المشرف فريقك، لا يمكن إضافة أعضاء');
        }

        if ($team->status === 'closed') {
            return $this->fail('الفريق مغلق، لا يمكن إضافة أعضاء');
        }

        if ($team->isFinalized()) {
            return $this->fail('اعتمدت اللجنة العلامات النهائية لفريقك، لا يمكن إضافة أعضاء');
        }

        return null;
    }

    // خطأ يظهر تحت حقل البريد في الواجهة (نفس شكل أخطاء Laravel)
    private function fieldError(string $message): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'errors'  => ['email' => [$message]],
        ], 422);
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function forbidden(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 403);
    }

    private function notFound(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 404);
    }
}
