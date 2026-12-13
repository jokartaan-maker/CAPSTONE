<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// ترويسات أمان على كل رد من الـ API
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');      // المتصفح لا يخمّن نوع الملف
        $response->headers->set('X-Frame-Options', 'DENY');                // لا يُعرض داخل iframe (Clickjacking)
        $response->headers->set('Referrer-Policy', 'no-referrer');         // لا يُرسل رابط الصفحة لمواقع أخرى
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        // لا نكشف نسخة PHP (PHP يضيفها خارج Laravel، فنحذفها من الاثنين)
        $response->headers->remove('X-Powered-By');
        if (! headers_sent()) {
            header_remove('X-Powered-By');
        }

        return $response;
    }
}
