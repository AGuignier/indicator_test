<?php
declare(strict_types=1);

require_once __DIR__ . '/report_bootstrap.php';

$userId = requireApiUser();
$id = (int) ($_GET['id'] ?? 0);
$format = $_GET['format'] ?? 'docx';

try {
    $report = findReport($id, $userId);

    if ($format === 'docx') {
        $path = reportAbsolutePath($report['lienDoc'], $userId);
        $filename = trim(preg_replace('/[^a-zA-Z0-9_-]+/', '-', $report['nom']) ?? '', '-');
        $filename = $filename !== '' ? $filename : 'rapport';

        header('Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        header('Content-Length: ' . filesize($path));
        header('Content-Disposition: attachment; filename="' . $filename . '.docx"');
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, no-store');
        readfile($path);
        exit();
    }

    if ($format === 'html') {
        $path = reportAbsolutePath($report['lienHtml'], $userId);
        header('Content-Type: text/html; charset=utf-8');
        header("Content-Security-Policy: sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:;");
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, no-store');
        readfile($path);
        exit();
    }

    if ($format === 'image') {
        if (empty($report['lienImage'])) {
            throw new ReportNotFoundException('Image introuvable.');
        }

        $path = reportAbsolutePath($report['lienImage'], $userId);
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
        $allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

        if (!in_array($mime, $allowedMimes, true)) {
            throw new RuntimeException('Type d’image invalide.');
        }

        header('Content-Type: ' . $mime);
        header('Content-Length: ' . filesize($path));
        header('Content-Disposition: inline');
        header('X-Content-Type-Options: nosniff');
        header('Cache-Control: private, max-age=3600');
        readfile($path);
        exit();
    }

    throw new InvalidArgumentException('Format d’export invalide.');
} catch (ReportNotFoundException $error) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    echo $error->getMessage();
} catch (InvalidArgumentException $error) {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo $error->getMessage();
} catch (Throwable $error) {
    error_log($error->getMessage());
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Erreur lors de l’export du rapport.';
}
