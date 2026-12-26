<?php
declare(strict_types=1);

function reportStorageRoot(): string
{
    return __DIR__ . '/uploads/rapports';
}

function reportUserDirectory(int $userId): string
{
    return reportStorageRoot() . '/' . $userId;
}

function reportAbsolutePath(string $relativePath, int $userId): string
{
    $base = realpath(reportUserDirectory($userId));
    $path = realpath(__DIR__ . '/' . $relativePath);

    if ($base === false || $path === false) {
        throw new RuntimeException('Le fichier du rapport est introuvable.');
    }

    if (!str_starts_with($path, $base . DIRECTORY_SEPARATOR)) {
        throw new RuntimeException('Le chemin du rapport est invalide.');
    }

    return $path;
}

function sanitizeReportHtml(string $html): string
{
    if (trim($html) === '') {
        throw new InvalidArgumentException('Le contenu HTML est vide.');
    }

    if (strlen($html) > 5 * 1024 * 1024) {
        throw new InvalidArgumentException('Le contenu HTML dépasse la taille maximale de 5 Mo.');
    }

    if (!class_exists('DOMDocument')) {
        throw new RuntimeException('L’extension PHP DOM est requise.');
    }

    $document = new DOMDocument();
    $previousErrors = libxml_use_internal_errors(true);
    $loaded = $document->loadHTML($html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
    libxml_clear_errors();
    libxml_use_internal_errors($previousErrors);

    if (!$loaded) {
        throw new InvalidArgumentException('Le contenu HTML est invalide.');
    }

    $forbiddenTags = ['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'link', 'base'];

    foreach ($forbiddenTags as $tagName) {
        $nodes = [];
        foreach ($document->getElementsByTagName($tagName) as $node) {
            $nodes[] = $node;
        }
        foreach ($nodes as $node) {
            $node->parentNode?->removeChild($node);
        }
    }

    $styles = [];
    foreach ($document->getElementsByTagName('style') as $style) {
        $styles[] = $style;
    }
    foreach ($styles as $style) {
        $css = preg_replace('/<\/style/ii', '', $style->textContent) ?? '';
        if (preg_match('/@import|expression\s*\(|javascript\s*:|behavior\s*:|-moz-binding/i', $css)) {
            $style->parentNode?->removeChild($style);
        } else {
            $style->textContent = $css;
        }
    }

    $metaNodes = [];
    foreach ($document->getElementsByTagName('meta') as $meta) {
        $metaNodes[] = $meta;
    }
    foreach ($metaNodes as $meta) {
        if (strtolower($meta->getAttribute('http-equiv')) === 'refresh') {
            $meta->parentNode?->removeChild($meta);
        }
    }

    foreach ($document->getElementsByTagName('*') as $element) {
        $attributes = [];
        foreach ($element->attributes as $attribute) {
            $attributes[] = $attribute;
        }

        foreach ($attributes as $attribute) {
            $name = strtolower($attribute->name);
            $value = $attribute->value;
            $dangerousCss = $name === 'style' && preg_match('/expression\s*\(|javascript\s*:|behavior\s*:|-moz-binding/i', $value);
            $dangerousUrl = in_array($name, ['href', 'src', 'xlink:href', 'action', 'poster'], true)
                && preg_match('/^\s*(?:javascript|vbscript|data\s*:\s*text\/html)/i', $value);

            if (str_starts_with($name, 'on') || in_array($name, ['srcdoc', 'formaction'], true) || $dangerousCss || $dangerousUrl) {
                $element->removeAttribute($attribute->name);
            }
        }
    }

    $result = $document->saveHTML();

    if ($result === false) {
        throw new RuntimeException('Impossible de nettoyer le contenu HTML.');
    }

    return stripos($result, '<!DOCTYPE') === false ? "<!DOCTYPE html>\n" . $result : $result;
}

function readReportDocument(string $relativePath, int $userId): array
{
    $path = reportAbsolutePath($relativePath, $userId);
    $html = file_get_contents($path);

    if ($html === false) {
        throw new RuntimeException('Impossible de lire le rapport.');
    }

    $document = new DOMDocument();
    $previousErrors = libxml_use_internal_errors(true);
    $document->loadHTML($html, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
    libxml_clear_errors();
    libxml_use_internal_errors($previousErrors);

    $content = '';
    $body = $document->getElementsByTagName('body')->item(0);

    if ($body) {
        foreach ($body->childNodes as $child) {
            $content .= $document->saveHTML($child);
        }
    }

    $styles = [];
    foreach ($document->getElementsByTagName('style') as $style) {
        $styles[] = $style->textContent;
    }

    return ['content' => $content, 'styles' => $styles];
}

function validateDocxUpload(array $file): array
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException('Le fichier Word est requis.');
    }

    if (($file['size'] ?? 0) > 10 * 1024 * 1024) {
        throw new InvalidArgumentException('Le fichier Word dépasse la taille maximale de 10 Mo.');
    }

    if (strtolower(pathinfo($file['name'] ?? '', PATHINFO_EXTENSION)) !== 'docx') {
        throw new InvalidArgumentException('Seuls les fichiers .docx sont acceptés.');
    }

    if (!class_exists('finfo') || !class_exists('ZipArchive')) {
        throw new RuntimeException('Les extensions PHP fileinfo et zip sont requises.');
    }

    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $allowedMimes = [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
        'application/x-zip',
        'application/x-zip-compressed',
        'application/octet-stream',
    ];

    if (!in_array($mime, $allowedMimes, true)) {
        throw new InvalidArgumentException('Le type du fichier Word est invalide.');
    }

    $zip = new ZipArchive();
    if ($zip->open($file['tmp_name']) !== true) {
        throw new InvalidArgumentException('Le fichier DOCX est illisible.');
    }

    $valid = $zip->statName('word/document.xml') !== false;
    $zip->close();

    if (!$valid) {
        throw new InvalidArgumentException('Le fichier DOCX ne contient pas de document Word valide.');
    }

    return $file;
}

function validateImageUpload(array $file): ?string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return null;
    }

    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new InvalidArgumentException('Impossible de téléverser l’image.');
    }

    if (($file['size'] ?? 0) > 5 * 1024 * 1024) {
        throw new InvalidArgumentException('L’image dépasse la taille maximale de 5 Mo.');
    }

    $info = @getimagesize($file['tmp_name']);
    $extensions = [
        'image/jpeg' => '.jpg',
        'image/png' => '.png',
        'image/gif' => '.gif',
        'image/webp' => '.webp',
    ];
    $mime = $info['mime'] ?? '';

    if (!isset($extensions[$mime])) {
        throw new InvalidArgumentException('Formats d’image acceptés : JPEG, PNG, GIF et WebP.');
    }

    return $extensions[$mime];
}

function cleanupReportDirectory(string $directory, int $userId): void
{
    $base = realpath(reportUserDirectory($userId));
    $path = realpath($directory);

    if ($base === false || $path === false || !str_starts_with($path, $base . DIRECTORY_SEPARATOR)) {
        return;
    }

    foreach (glob($path . '/*') ?: [] as $file) {
        if (is_file($file) || is_link($file)) {
            @unlink($file);
        }
    }

    @rmdir($path);
}

function createReportDirectory(int $userId): array
{
    $userDirectory = reportUserDirectory($userId);

    if (!is_dir($userDirectory) && !mkdir($userDirectory, 0775, true) && !is_dir($userDirectory)) {
        throw new RuntimeException('Impossible de créer le dossier de stockage.');
    }

    $directory = $userDirectory . '/' . bin2hex(random_bytes(16));

    if (!mkdir($directory, 0775, true)) {
        throw new RuntimeException('Impossible de créer le dossier du rapport.');
    }

    return [
        'absolute' => $directory,
        'relative' => 'uploads/rapports/' . $userId . '/' . basename($directory),
    ];
}

function storeReportFiles(int $userId, string $html, array $docx, ?array $image, ?array $existingReport = null): array
{
    $cleanHtml = sanitizeReportHtml($html);
    $docx = validateDocxUpload($docx);
    $imageExtension = $image ? validateImageUpload($image) : null;
    $directory = createReportDirectory($userId);

    try {
        $docxPath = $directory['absolute'] . '/document.docx';
        $htmlPath = $directory['absolute'] . '/document.html';

        if (!move_uploaded_file($docx['tmp_name'], $docxPath)) {
            throw new RuntimeException('Impossible d’enregistrer le fichier Word.');
        }

        if (file_put_contents($htmlPath, $cleanHtml, LOCK_EX) === false) {
            throw new RuntimeException('Impossible d’enregistrer le fichier HTML.');
        }

        $imagePath = null;

        if ($image && $imageExtension) {
            $imagePath = $directory['absolute'] . '/image' . $imageExtension;
            if (!move_uploaded_file($image['tmp_name'], $imagePath)) {
                throw new RuntimeException('Impossible d’enregistrer l’image.');
            }
        } elseif ($existingReport && !empty($existingReport['lienImage'])) {
            $source = reportAbsolutePath($existingReport['lienImage'], $userId);
            $imagePath = $directory['absolute'] . '/' . basename($source);
            if (!copy($source, $imagePath)) {
                throw new RuntimeException('Impossible de conserver l’image du rapport.');
            }
        }

        return [
            'lienDoc' => $directory['relative'] . '/document.docx',
            'lienHtml' => $directory['relative'] . '/document.html',
            'lienImage' => $imagePath ? $directory['relative'] . '/' . basename($imagePath) : null,
            'directory' => $directory['absolute'],
        ];
    } catch (Throwable $error) {
        cleanupReportDirectory($directory['absolute'], $userId);
        throw $error;
    }
}

function copyReportFiles(array $report, int $userId): array
{
    $directory = createReportDirectory($userId);

    try {
        $paths = [];

        foreach (['lienDoc', 'lienHtml', 'lienImage'] as $field) {
            if (empty($report[$field])) {
                $paths[$field] = null;
                continue;
            }

            $source = reportAbsolutePath($report[$field], $userId);
            $target = $directory['absolute'] . '/' . basename($source);

            if (!copy($source, $target)) {
                throw new RuntimeException('Impossible de copier les fichiers du rapport.');
            }

            $paths[$field] = $directory['relative'] . '/' . basename($source);
        }

        $paths['directory'] = $directory['absolute'];
        return $paths;
    } catch (Throwable $error) {
        cleanupReportDirectory($directory['absolute'], $userId);
        throw $error;
    }
}

function deleteReportFiles(array $report, int $userId): void
{
    $directory = null;

    foreach (['lienDoc', 'lienHtml', 'lienImage'] as $field) {
        if (empty($report[$field])) {
            continue;
        }

        try {
            $path = reportAbsolutePath($report[$field], $userId);
            $directory = dirname($path);
            if (is_file($path)) {
                unlink($path);
            }
        } catch (Throwable $error) {
            error_log($error->getMessage());
        }
    }

    if ($directory) {
        cleanupReportDirectory($directory, $userId);
    }
}
