<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

// إشعار داخل التطبيق (قناة database فقط)
// كلاس واحد لكل الأحداث: ما يتغير هو البيانات (النوع، العنوان، النص، الرابط، الأهمية)
class AppNotification extends Notification
{
    public const TYPES  = ['join_request', 'team', 'note', 'task', 'deadline', 'submission', 'idea', 'system'];
    public const LEVELS = ['normal', 'important', 'urgent'];

    public function __construct(
        public readonly string $category,   // join_request / team / note / ...
        public readonly string $title,
        public readonly ?string $body = null,
        public readonly ?string $url = null,
        public readonly string $level = 'normal',
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    // ما يُحفظ في عمود data
    public function toArray(object $notifiable): array
    {
        return [
            'type'  => $this->category,
            'title' => $this->title,
            'body'  => $this->body,
            'url'   => $this->url,
            'level' => $this->level,
        ];
    }
}
