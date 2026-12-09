<?php

namespace Database\Seeders;

use App\Models\NoteReply;
use App\Models\Student;
use App\Models\Submission;
use App\Models\SupervisorNote;
use App\Models\Task;
use App\Models\Team;
use Illuminate\Database\Seeder;

// ملاحظات تجريبية من المشرف (لاحقاً يكتبها المشرف من حسابه)
class SupervisorNoteSeeder extends Seeder
{
    public function run(): void
    {
        $team = Team::where('name', 'فريق المبرمجين')->firstOrFail();
        $lina = Student::where('email', 'lina@aspu.edu.sy')->value('id');
        $ahmad = Student::where('email', 'ahmad@aspu.edu.sy')->value('id');

        $analysis = Submission::where('team_id', $team->id)
            ->whereHas('deadline', fn ($q) => $q->where('title', 'تحليل النظام'))
            ->orderByDesc('version')
            ->first();

        $testsTask = Task::where('team_id', $team->id)->where('title', 'كتابة اختبارات الوحدة')->first();

        // 1) عاجلة، مفتوحة، على تسليم "تحليل النظام"
        $urgent = $this->note($team, [
            'title'         => 'نواقص في وثيقة تحليل النظام',
            'body'          => 'مخطط Use Case ينقصه دور المشرف، والمتطلبات غير الوظيفية غير قابلة للقياس. يرجى التعديل قبل الاجتماع القادم.',
            'priority'      => 'urgent',
            'submission_id' => $analysis?->id,
            'created_at'    => now()->subDays(2),
        ]);
        $this->reply($urgent, ['student_id' => $lina, 'body' => 'تمام دكتور، نعمل على إضافة دور المشرف وسنرفع إصداراً جديداً.'], 1);

        // 2) مهمة، مفتوحة، على مهمة "كتابة اختبارات الوحدة"
        $this->note($team, [
            'title'      => 'الاختبارات متأخرة',
            'body'       => 'مهمة اختبارات الوحدة تجاوزت موعدها، ركزوا على اختبار الـ API أولاً.',
            'priority'   => 'important',
            'task_id'    => $testsTask?->id,
            'created_at' => now()->subDay(),
        ]);

        // 3) عادية، مفتوحة، عامة
        $this->note($team, [
            'title'      => 'موعد الاجتماع الأسبوعي',
            'body'       => 'الاجتماع كل أحد الساعة 12 ظهراً في مكتبي، يرجى حضور كل الأعضاء.',
            'priority'   => 'normal',
            'created_at' => now()->subDays(5),
        ]);

        // 4) عادية، مُعالَجة، مع محادثة
        $resolved = $this->note($team, [
            'title'                  => 'توضيح نطاق المشروع',
            'body'                   => 'هل ستدعمون الحجز للعيادات المتعددة أم عيادة واحدة؟',
            'priority'               => 'normal',
            'status'                 => 'resolved',
            'resolved_at'            => now()->subDays(8),
            'resolved_by_student_id' => $ahmad,
            'created_at'             => now()->subDays(10),
        ]);
        $this->reply($resolved, ['student_id' => $ahmad, 'body' => 'عيادات متعددة، كل عيادة لها أطباؤها ومواعيدها.'], 9);
        $this->reply($resolved, ['supervisor_id' => $team->supervisor_id, 'body' => 'ممتاز، وثّقوا ذلك في المقترح.'], 8);
    }

    private function note(Team $team, array $data): SupervisorNote
    {
        $createdAt = $data['created_at'];
        unset($data['created_at']);

        $note = SupervisorNote::updateOrCreate(
            ['team_id' => $team->id, 'title' => $data['title']],
            $data + ['supervisor_id' => $team->supervisor_id, 'status' => 'open'],
        );

        $note->forceFill(['created_at' => $createdAt])->save();

        return $note;
    }

    private function reply(SupervisorNote $note, array $data, int $daysAgo): void
    {
        $reply = NoteReply::firstOrCreate(['supervisor_note_id' => $note->id, 'body' => $data['body']], $data);
        $reply->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
    }
}
