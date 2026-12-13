<?php

// CORS: أي المواقع يُسمح لمتصفحها باستدعاء الـ API
// الافتراضي في Laravel يسمح لكل المواقع (*)، هنا نسمح لواجهة React فقط
// عدة روابط مفصولة بفاصلة في .env:  FRONTEND_URL=http://localhost:5173,http://127.0.0.1:5173
// ملاحظة: الواجهة أثناء التطوير تمر عبر proxy الخاص بـ Vite، فلا تتأثر بهذا الإعداد

return [

    'paths' => ['api/*'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_map('trim', explode(',',
        (string) env('FRONTEND_URL', 'http://localhost:5173,http://127.0.0.1:5173')
    )))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Accept', 'Authorization', 'Content-Type', 'X-Requested-With'],

    // الواجهة تقرأ Retry-After عند 429، و Content-Disposition لاسم الملف عند التحميل
    'exposed_headers' => ['Retry-After', 'Content-Disposition'],

    'max_age' => 3600,

    // نستخدم توكن Bearer وليس cookies
    'supports_credentials' => false,

];
