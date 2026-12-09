<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NoteReply extends Model
{
    protected $fillable = [
        'supervisor_note_id',
        'student_id',
        'supervisor_id',
        'body',
    ];

    public function note(): BelongsTo
    {
        return $this->belongsTo(SupervisorNote::class, 'supervisor_note_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(Supervisor::class);
    }
}
