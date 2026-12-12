<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\Team;
use App\Services\GradeCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// علامتي النهائية: تظهر فقط بعد اعتماد رئيس اللجنة، والطالب يرى علامته هو فقط
class FinalGradeController extends Controller
{
    // GET /api/student/final-grade
    public function show(Request $request, GradeCalculator $grades): JsonResponse
    {
        $student    = $request->user();
        $term       = AcademicTerm::current();
        $membership = $term ? $student->membershipInTerm($term->id) : null;

        if (! $membership) {
            return response()->json(['message' => 'لست في فريق في الفصل الحالي'], 404);
        }

        $summary = $grades->studentSummary(Team::find($membership->team_id), $student->id);

        if (! $summary) {
            return response()->json([
                'is_published' => false,
                'message'      => 'لم تُعتمد العلامات النهائية لفريقك بعد',
            ]);
        }

        return response()->json([
            'is_published' => true,
            'final_grade'  => $summary,
        ]);
    }
}
