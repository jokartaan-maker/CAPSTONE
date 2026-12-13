<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Admin\AuthController as AdminAuthController;
use App\Http\Controllers\Api\Admin\CommitteeMemberController as AdminCommitteeMemberController;
use App\Http\Controllers\Api\Admin\PasswordResetController as AdminPasswordResetController;
use App\Http\Controllers\Api\Admin\ProfileController as AdminProfileController;
use App\Http\Controllers\Api\Admin\StatisticsController as AdminStatisticsController;
use App\Http\Controllers\Api\Admin\StudentController as AdminStudentController;
use App\Http\Controllers\Api\Admin\SupervisorController as AdminSupervisorController;
use App\Http\Controllers\Api\Admin\TermController as AdminTermController;
use App\Http\Controllers\Api\Committee\AuthController as CommitteeAuthController;
use App\Http\Controllers\Api\Committee\DeadlineController as CommitteeDeadlineController;
use App\Http\Controllers\Api\Committee\EvaluationController as CommitteeEvaluationController;
use App\Http\Controllers\Api\Committee\IdeaController as CommitteeIdeaController;
use App\Http\Controllers\Api\Committee\PasswordResetController as CommitteePasswordResetController;
use App\Http\Controllers\Api\Committee\ProfileController as CommitteeProfileController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\Student\AuthController;
use App\Http\Controllers\Api\Student\DashboardController;
use App\Http\Controllers\Api\Student\DeadlineController;
use App\Http\Controllers\Api\Student\ExternalMemberController;
use App\Http\Controllers\Api\Student\FinalGradeController;
use App\Http\Controllers\Api\Student\IdeaController;
use App\Http\Controllers\Api\Student\JoinRequestController;
use App\Http\Controllers\Api\Student\MyTeamController;
use App\Http\Controllers\Api\Student\PasswordResetController;
use App\Http\Controllers\Api\Student\ProfileController;
use App\Http\Controllers\Api\Student\SupervisorController;
use App\Http\Controllers\Api\Student\SupervisorNoteController;
use App\Http\Controllers\Api\Student\TaskController;
use App\Http\Controllers\Api\Student\TeamController;
use App\Http\Controllers\Api\Supervisor\AuthController as SupervisorAuthController;
use App\Http\Controllers\Api\Supervisor\DashboardController as SupervisorDashboardController;
use App\Http\Controllers\Api\Supervisor\NoteController as SupervisorNoteManageController;
use App\Http\Controllers\Api\Supervisor\PasswordResetController as SupervisorPasswordResetController;
use App\Http\Controllers\Api\Supervisor\ProfileController as SupervisorProfileController;
use App\Http\Controllers\Api\Supervisor\SubmissionController as SupervisorSubmissionController;
use App\Http\Controllers\Api\Supervisor\TaskController as SupervisorTaskController;
use App\Http\Controllers\Api\Supervisor\TeamController as SupervisorTeamController;

Route::prefix('student')->group(function () {
    // عام: أي زائر
    Route::get('register-options', [AuthController::class, 'registerOptions']);

    Route::post('register', [AuthController::class, 'register'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('login', [AuthController::class, 'login'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('forgot-password', [PasswordResetController::class, 'forgot'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('verify-otp', [PasswordResetController::class, 'verifyOtp'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('reset-password', [PasswordResetController::class, 'reset'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    // محمي: يحتاج token طالب صالح
    Route::middleware(['auth:sanctum', 'abilities:student'])->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);

        // الإشعارات
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::patch('notifications/{id}/read', [NotificationController::class, 'markRead']);
        Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);

        // لوحة الطالب
        Route::get('dashboard', [DashboardController::class, 'show']);

        // الملف الشخصي
        Route::get('profile', [ProfileController::class, 'show']);
        Route::patch('profile', [ProfileController::class, 'update']);
        Route::put('profile/password', [ProfileController::class, 'changePassword'])
            ->middleware('throttle:5,1');

        // بنك الأفكار
        Route::get('ideas', [IdeaController::class, 'index']);
        Route::get('ideas/{id}', [IdeaController::class, 'show'])->whereNumber('id');

        // اقتراح فكرة
        Route::get('supervisors', [SupervisorController::class, 'index']);
        Route::post('ideas', [IdeaController::class, 'store'])->middleware('throttle:10,1');
        Route::get('my-ideas', [IdeaController::class, 'myIdeas']);

        // الفرق
        Route::get('teams/explore', [TeamController::class, 'explore']);
        Route::post('teams', [TeamController::class, 'store'])->middleware('throttle:10,1');

        // طلبات الانضمام والدعوات
        Route::post('teams/{id}/join-requests', [JoinRequestController::class, 'send'])
            ->whereNumber('id')->middleware('throttle:10,1');
        Route::get('my-join-requests', [JoinRequestController::class, 'mine']);

        Route::get('students/available', [JoinRequestController::class, 'availableStudents']);
        Route::post('team/invitations', [JoinRequestController::class, 'invite'])->middleware('throttle:10,1');
        Route::get('team/join-requests', [JoinRequestController::class, 'teamRequests']);

        Route::post('join-requests/{id}/accept', [JoinRequestController::class, 'accept'])->whereNumber('id');
        Route::post('join-requests/{id}/reject', [JoinRequestController::class, 'reject'])->whereNumber('id');
        Route::delete('join-requests/{id}', [JoinRequestController::class, 'cancel'])->whereNumber('id');

        // فريقي
        Route::get('my-team', [MyTeamController::class, 'show']);
        Route::post('team/leave', [MyTeamController::class, 'leave']);
        Route::delete('team/members/{studentId}', [MyTeamController::class, 'removeMember'])->whereNumber('studentId');
        Route::post('team/transfer-leadership', [MyTeamController::class, 'transferLeadership']);

        // أعضاء غير مسجّلين بالمنصة (القائد فقط)
        Route::post('team/external-members', [ExternalMemberController::class, 'store']);
        Route::delete('team/external-members/{id}', [ExternalMemberController::class, 'destroy'])->whereNumber('id');

        // المهام
        Route::get('team/tasks', [TaskController::class, 'index']);
        Route::post('team/tasks', [TaskController::class, 'store'])->middleware('throttle:30,1');
        Route::patch('team/tasks/{id}', [TaskController::class, 'update'])->whereNumber('id');
        Route::patch('team/tasks/{id}/status', [TaskController::class, 'updateStatus'])->whereNumber('id');
        Route::delete('team/tasks/{id}', [TaskController::class, 'destroy'])->whereNumber('id');

        // المواعيد والتسليمات
        Route::get('deadlines', [DeadlineController::class, 'index']);
        Route::get('deadlines/{id}', [DeadlineController::class, 'show'])->whereNumber('id');
        Route::post('deadlines/{id}/submissions', [DeadlineController::class, 'submit'])
            ->whereNumber('id')->middleware('throttle:10,1');
        Route::get('submissions/{id}/download', [DeadlineController::class, 'download'])->whereNumber('id');

        // ملاحظات المشرف
        Route::get('team/notes', [SupervisorNoteController::class, 'index']);
        Route::get('team/notes/{id}', [SupervisorNoteController::class, 'show'])->whereNumber('id');
        Route::post('team/notes/{id}/replies', [SupervisorNoteController::class, 'reply'])
            ->whereNumber('id')->middleware('throttle:20,1');
        Route::patch('team/notes/{id}/resolve', [SupervisorNoteController::class, 'resolve'])->whereNumber('id');

        // علامتي النهائية (بعد اعتماد اللجنة)
        Route::get('final-grade', [FinalGradeController::class, 'show']);
    });
});

// =========================================================================
//  المشرف
// =========================================================================
Route::prefix('supervisor')->group(function () {
    // عام: أي زائر
    Route::get('register-options', [SupervisorAuthController::class, 'registerOptions']);

    Route::post('register', [SupervisorAuthController::class, 'register'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('login', [SupervisorAuthController::class, 'login'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    // استعادة كلمة المرور بـ OTP
    Route::post('forgot-password', [SupervisorPasswordResetController::class, 'forgot'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('verify-otp', [SupervisorPasswordResetController::class, 'verifyOtp'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('reset-password', [SupervisorPasswordResetController::class, 'reset'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    // محمي: يحتاج token مشرف صالح
    Route::middleware(['auth:sanctum', 'abilities:supervisor'])->group(function () {
        Route::get('me', [SupervisorAuthController::class, 'me']);
        Route::post('logout', [SupervisorAuthController::class, 'logout']);

        // الإشعارات
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::patch('notifications/{id}/read', [NotificationController::class, 'markRead']);
        Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);

        // لوحة المشرف
        Route::get('dashboard', [SupervisorDashboardController::class, 'show']);

        // الملف الشخصي (عرض فقط) + تغيير كلمة المرور
        Route::get('profile', [SupervisorProfileController::class, 'show']);
        Route::put('profile/password', [SupervisorProfileController::class, 'changePassword'])
            ->middleware('throttle:5,1');

        // فرقي
        Route::get('teams', [SupervisorTeamController::class, 'index']);
        Route::get('teams/{id}', [SupervisorTeamController::class, 'show'])->whereNumber('id');
        Route::post('teams/{id}/approve', [SupervisorTeamController::class, 'approve'])->whereNumber('id');
        Route::post('teams/{id}/reject', [SupervisorTeamController::class, 'reject'])->whereNumber('id');

        // تقييم التسليمات
        Route::get('submissions', [SupervisorSubmissionController::class, 'index']);
        Route::get('submissions/{id}', [SupervisorSubmissionController::class, 'show'])->whereNumber('id');
        Route::get('submissions/{id}/download', [SupervisorSubmissionController::class, 'download'])->whereNumber('id');
        Route::post('submissions/{id}/grade', [SupervisorSubmissionController::class, 'grade'])->whereNumber('id');
        Route::post('submissions/{id}/return', [SupervisorSubmissionController::class, 'returnForRevision'])->whereNumber('id');

        // الملاحظات
        Route::get('notes', [SupervisorNoteManageController::class, 'index']);
        Route::post('teams/{teamId}/notes', [SupervisorNoteManageController::class, 'store'])
            ->whereNumber('teamId')->middleware('throttle:30,1');
        Route::get('notes/{id}', [SupervisorNoteManageController::class, 'show'])->whereNumber('id');
        Route::patch('notes/{id}', [SupervisorNoteManageController::class, 'update'])->whereNumber('id');
        Route::delete('notes/{id}', [SupervisorNoteManageController::class, 'destroy'])->whereNumber('id');
        Route::post('notes/{id}/replies', [SupervisorNoteManageController::class, 'reply'])
            ->whereNumber('id')->middleware('throttle:30,1');
        Route::patch('notes/{id}/resolve', [SupervisorNoteManageController::class, 'resolve'])->whereNumber('id');
        Route::patch('notes/{id}/reopen', [SupervisorNoteManageController::class, 'reopen'])->whereNumber('id');

        // مهام الفرق
        Route::get('teams/{teamId}/tasks', [SupervisorTaskController::class, 'index'])->whereNumber('teamId');
        Route::post('teams/{teamId}/tasks', [SupervisorTaskController::class, 'store'])
            ->whereNumber('teamId')->middleware('throttle:30,1');
        Route::patch('tasks/{id}', [SupervisorTaskController::class, 'update'])->whereNumber('id');
        Route::delete('tasks/{id}', [SupervisorTaskController::class, 'destroy'])->whereNumber('id');
    });
});

// =========================================================================
//  اللجنة
// =========================================================================
Route::prefix('committee')->group(function () {
    // عام: أي زائر (لا يوجد تسجيل: الإدارة تنشئ الحسابات)
    Route::post('login', [CommitteeAuthController::class, 'login'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    // استعادة كلمة المرور بـ OTP
    Route::post('forgot-password', [CommitteePasswordResetController::class, 'forgot'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('verify-otp', [CommitteePasswordResetController::class, 'verifyOtp'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('reset-password', [CommitteePasswordResetController::class, 'reset'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    // محمي: يحتاج token عضو لجنة صالح
    Route::middleware(['auth:sanctum', 'abilities:committee'])->group(function () {
        Route::get('me', [CommitteeAuthController::class, 'me']);
        Route::post('logout', [CommitteeAuthController::class, 'logout']);

        // الإشعارات
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::patch('notifications/{id}/read', [NotificationController::class, 'markRead']);
        Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);

        // الملف الشخصي (عرض فقط) + تغيير كلمة المرور
        Route::get('profile', [CommitteeProfileController::class, 'show']);
        Route::put('profile/password', [CommitteeProfileController::class, 'changePassword'])
            ->middleware('throttle:5,1');

        // مراجعة الأفكار بالتصويت
        Route::get('ideas', [CommitteeIdeaController::class, 'index']);
        Route::get('ideas/{id}', [CommitteeIdeaController::class, 'show'])->whereNumber('id');
        Route::post('ideas/{id}/vote', [CommitteeIdeaController::class, 'vote'])
            ->whereNumber('id')->middleware('throttle:30,1');

        // مراحل التسليم (مواعيد وعلامات)
        Route::get('deadlines', [CommitteeDeadlineController::class, 'index']);
        Route::get('deadlines/{id}', [CommitteeDeadlineController::class, 'show'])->whereNumber('id');
        Route::post('deadlines', [CommitteeDeadlineController::class, 'store'])->middleware('throttle:30,1');
        Route::patch('deadlines/{id}', [CommitteeDeadlineController::class, 'update'])->whereNumber('id');
        Route::delete('deadlines/{id}', [CommitteeDeadlineController::class, 'destroy'])->whereNumber('id');

        // تقييم العرض النهائي والعلامة النهائية
        Route::get('evaluations', [CommitteeEvaluationController::class, 'index']);
        Route::get('evaluations/teams/{teamId}', [CommitteeEvaluationController::class, 'show'])->whereNumber('teamId');
        Route::post('evaluations/teams/{teamId}', [CommitteeEvaluationController::class, 'evaluate'])
            ->whereNumber('teamId')->middleware('throttle:30,1');
        Route::post('evaluations/teams/{teamId}/finalize', [CommitteeEvaluationController::class, 'finalize'])->whereNumber('teamId');
        Route::post('evaluations/teams/{teamId}/reopen', [CommitteeEvaluationController::class, 'reopen'])->whereNumber('teamId');
    });
});

// =========================================================================
//  الإدارة
// =========================================================================
Route::prefix('admin')->group(function () {
    // عام: أي زائر (لا يوجد تسجيل: الحسابات من الـ Seeder)
    Route::post('login', [AdminAuthController::class, 'login'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    // استعادة كلمة المرور بـ OTP
    Route::post('forgot-password', [AdminPasswordResetController::class, 'forgot'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('verify-otp', [AdminPasswordResetController::class, 'verifyOtp'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    Route::post('reset-password', [AdminPasswordResetController::class, 'reset'])
        ->middleware('throttle:auth');  // 5 لكل بريد + 60 لكل IP (AppServiceProvider)

    // محمي: يحتاج token مدير صالح
    Route::middleware(['auth:sanctum', 'abilities:admin'])->group(function () {
        Route::get('me', [AdminAuthController::class, 'me']);
        Route::post('logout', [AdminAuthController::class, 'logout']);

        // الإشعارات
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::patch('notifications/{id}/read', [NotificationController::class, 'markRead']);
        Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);

        // الملف الشخصي + تغيير كلمة المرور
        Route::get('profile', [AdminProfileController::class, 'show']);
        Route::put('profile/password', [AdminProfileController::class, 'changePassword'])
            ->middleware('throttle:5,1');

        // الفصول الدراسية
        Route::get('terms', [AdminTermController::class, 'index']);
        Route::post('terms', [AdminTermController::class, 'store']);
        Route::patch('terms/{id}', [AdminTermController::class, 'update'])->whereNumber('id');
        Route::post('terms/{id}/activate', [AdminTermController::class, 'activate'])->whereNumber('id');
        Route::delete('terms/{id}', [AdminTermController::class, 'destroy'])->whereNumber('id');

        // المشرفون
        Route::get('supervisors', [AdminSupervisorController::class, 'index']);
        Route::get('supervisors/{id}', [AdminSupervisorController::class, 'show'])->whereNumber('id');
        Route::patch('supervisors/{id}', [AdminSupervisorController::class, 'update'])->whereNumber('id');
        Route::post('supervisors/{id}/approve', [AdminSupervisorController::class, 'approve'])->whereNumber('id');
        Route::post('supervisors/{id}/reject', [AdminSupervisorController::class, 'reject'])->whereNumber('id');
        Route::post('supervisors/{id}/activate', [AdminSupervisorController::class, 'activate'])->whereNumber('id');
        Route::post('supervisors/{id}/deactivate', [AdminSupervisorController::class, 'deactivate'])->whereNumber('id');

        // الطلاب
        Route::get('students', [AdminStudentController::class, 'index']);
        Route::get('students/{id}', [AdminStudentController::class, 'show'])->whereNumber('id');
        Route::patch('students/{id}', [AdminStudentController::class, 'update'])->whereNumber('id');
        Route::post('students/{id}/activate', [AdminStudentController::class, 'activate'])->whereNumber('id');
        Route::post('students/{id}/deactivate', [AdminStudentController::class, 'deactivate'])->whereNumber('id');

        // أعضاء اللجنة
        Route::get('committee', [AdminCommitteeMemberController::class, 'index']);
        Route::post('committee', [AdminCommitteeMemberController::class, 'store']);
        Route::get('committee/{id}', [AdminCommitteeMemberController::class, 'show'])->whereNumber('id');
        Route::patch('committee/{id}', [AdminCommitteeMemberController::class, 'update'])->whereNumber('id');
        Route::post('committee/{id}/activate', [AdminCommitteeMemberController::class, 'activate'])->whereNumber('id');
        Route::post('committee/{id}/deactivate', [AdminCommitteeMemberController::class, 'deactivate'])->whereNumber('id');

        // الإحصائيات (رابط لكل قسم، وكلها تقبل ?term_id=)
        Route::prefix('statistics')->group(function () {
            Route::get('people', [AdminStatisticsController::class, 'people']);
            Route::get('majors', [AdminStatisticsController::class, 'majors']);
            Route::get('ideas', [AdminStatisticsController::class, 'ideas']);
            Route::get('teams', [AdminStatisticsController::class, 'teams']);
            Route::get('supervisors-load', [AdminStatisticsController::class, 'supervisorsLoad']);
            Route::get('submissions', [AdminStatisticsController::class, 'submissions']);
            Route::get('tasks', [AdminStatisticsController::class, 'tasks']);
            Route::get('results', [AdminStatisticsController::class, 'results']);
            Route::get('final-grades/export', [AdminStatisticsController::class, 'exportFinalGrades']);   // ملف CSV
        });
    });
});
