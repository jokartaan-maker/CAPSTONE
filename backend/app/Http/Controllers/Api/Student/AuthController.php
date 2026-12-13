<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\LoginRequest;
use App\Http\Requests\Student\RegisterRequest;
use App\Models\Student;
use App\Models\Team;
use App\Models\TeamExternalMember;
use App\Models\TeamMember;
use App\Services\Notifier;
use App\Services\LoginGuard;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // GET /api/student/register-options
    public function registerOptions(): JsonResponse
    {
        return response()->json([
            'majors'      => config('students.majors'),
            'study_years' => config('students.study_years'),
            'max_skills'  => config('students.max_skills'),
        ]);
    }

    // POST /api/student/register
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        // إنشاء الحساب + الربط بالفريق معاً: إما ينجحان معاً أو لا شيء
        [$student, $joined] = DB::transaction(function () use ($data) {
            $student = Student::create([
                'name'              => $data['name'],
                'email'             => $data['email'],
                'password'          => $data['password'], // يُشفَّر تلقائياً (cast: hashed)
                'university_number' => $data['university_number'],
                'major'             => $data['major'],
                'study_year'        => $data['study_year'],
                'skills'            => $data['skills'] ?? [],
            ]);

            return [$student, $this->linkExternalMembership($student)];
        });

        if ($joined) {
            Notifier::toLeader($joined, 'team', 'انضم عضو إلى فريقك',
                $student->name . ' سجّل في المنصة وانضم تلقائياً إلى فريق «' . $joined->name . '»', '/student/my-team');
        }

        $message = $joined
            ? 'تم إنشاء الحساب بنجاح، وانضممت تلقائياً إلى فريق «' . $joined->name . '»'
            : 'تم إنشاء الحساب بنجاح';

        // دخول تلقائي بعد التسجيل
        return $this->tokenResponse($student, false, $message, 201);
    }

    // POST /api/student/login
    public function login(LoginRequest $request): JsonResponse
    {
        $data = $request->validated();

        // الحساب مقفل مؤقتاً بعد محاولات خاطئة متكررة
        if ($locked = LoginGuard::locked('student', $data['email'])) {
            return $locked;
        }

        $student = Student::where('email', strtolower(trim($data['email'])))->first();

        if (! $student || ! Hash::check($data['password'], $student->password)) {
            LoginGuard::failed('student', $data['email']);

            return response()->json([
                'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
            ], 401);
        }

        if (! $student->is_active) {
            SecurityLog::event('login_blocked', ['role' => 'student', 'email' => $student->email], 'warning');

            return response()->json([
                'message' => 'الحساب معطّل، يرجى مراجعة الإدارة',
            ], 403);
        }

        LoginGuard::succeeded('student', $data['email']);

        return $this->tokenResponse($student, $request->boolean('remember'), 'تم تسجيل الدخول بنجاح');
    }

    // GET /api/student/me
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'student' => $this->studentData($request->user()),
        ]);
    }

    // POST /api/student/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'تم تسجيل الخروج بنجاح',
        ]);
    }

    // ---------- دوال مساعدة ----------

    // إذا أضافه قائد فريق مسبقاً بنفس البريد (عضو غير مسجّل): يُنقل إلى team_members ويُحذف السجل المؤقت
    // يُرجع الفريق الذي انضم إليه، أو null
    private function linkExternalMembership(Student $student): ?Team
    {
        $external = TeamExternalMember::with('team')
            ->where('email', $student->email)
            ->latest('id')
            ->lockForUpdate()
            ->first();

        if (! $external || ! $external->team) {
            return null;
        }

        TeamMember::create([
            'team_id'          => $external->team_id,
            'student_id'       => $student->id,
            'academic_term_id' => $external->academic_term_id,
            'role'             => 'member',
            'joined_at'        => now(),
        ]);

        $team = $external->team;

        // كل سجلاته المؤقتة تُحذف (سجل واحد في كل فصل حسب الـ unique)
        TeamExternalMember::where('email', $student->email)->delete();

        return $team;
    }

    private function tokenResponse(Student $student, bool $remember, string $message, int $status = 200): JsonResponse
    {
        $expiresAt = $remember ? now()->addDays(30) : now()->addDay();

        $token = $student->createToken('student-login', ['student'], $expiresAt);

        return response()->json([
            'message'    => $message,
            'token'      => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'student'    => $this->studentData($student),
        ], $status);
    }

    private function studentData(Student $student): array
    {
        return $student->only([
            'id', 'name', 'email', 'phone',
            'university_number', 'major', 'study_year', 'skills',
        ]);
    }
}
