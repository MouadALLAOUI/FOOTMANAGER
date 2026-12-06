<?php

namespace App\Http\Middleware;

use App\Http\Controllers\Admin\SettingsController;
use App\Models\AuditLog;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Symfony\Component\HttpFoundation\Response;

/**
 * Logs every successful admin write (POST/PUT/PATCH/DELETE): actor, action, target, redacted payload.
 * Reads are not logged. Settings changes log their own before/after values instead.
 */
class RecordAdminAudit
{
    private const SECRET = '/pass|token|secret|otp|code|card|iban/i';

    private const SKIP = [SettingsController::class.'@update'];

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->isMethodSafe() || $response->getStatusCode() >= 400 || ! $request->user() || $request->attributes->get('audit.recorded')) {
            return $response;
        }

        $route = $request->route();
        $action = $route?->getActionName() ?? $request->path();

        if (in_array($action, self::SKIP, true)) {
            return $response;
        }

        $params = $route?->parameters() ?? [];
        $subjectId = null;
        foreach ($params as $value) {
            $id = is_object($value) && method_exists($value, 'getKey') ? $value->getKey() : $value;
            if (is_numeric($id)) {
                $subjectId = (int) $id;
                break;
            }
        }

        AuditLog::record(
            class_basename(str_replace('@', '::', $action)),
            $params ? (string) array_key_first($params) : null,
            $subjectId,
            null,
            $this->redact($request->all()),
        );

        return $response;
    }

    private function redact(array $data, int $depth = 0): array
    {
        $out = [];
        foreach ($data as $key => $value) {
            if (is_string($key) && preg_match(self::SECRET, $key)) {
                $out[$key] = '[hidden]';
            } elseif ($value instanceof UploadedFile) {
                $out[$key] = '[file] '.$value->getClientOriginalName();
            } elseif (is_array($value)) {
                $out[$key] = $depth < 3 ? $this->redact($value, $depth + 1) : '[…]';
            } elseif (is_string($value) && mb_strlen($value) > 500) {
                $out[$key] = mb_substr($value, 0, 500).'…';
            } else {
                $out[$key] = $value;
            }
        }

        return $out;
    }
}
