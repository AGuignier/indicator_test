<?php
declare(strict_types=1);

require_once __DIR__ . '/database.php';
require_once __DIR__ . '/report_files.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

final class ReportNotFoundException extends RuntimeException
{
}

function currentUserId(): int
{
    return isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : 0;
}

function jsonResponse(array $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit();
}

function requirePageUser(): int
{
    $userId = currentUserId();

    if ($userId <= 0) {
        header('Location: login.php');
        exit();
    }

    return $userId;
}

function requireApiUser(): int
{
    $userId = currentUserId();

    if ($userId <= 0) {
        jsonResponse(['success' => false, 'message' => 'Authentification requise.'], 401);
    }

    return $userId;
}

function csrfToken(): string
{
    if (empty($_SESSION['report_csrf'])) {
        $_SESSION['report_csrf'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['report_csrf'];
}

function verifyCsrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (!is_string($token) || !hash_equals(csrfToken(), $token)) {
        jsonResponse(['success' => false, 'message' => 'Jeton CSRF invalide.'], 403);
    }
}

function readJsonBody(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);

    if (!is_array($data)) {
        throw new InvalidArgumentException('Le corps de la requête JSON est invalide.');
    }

    return $data;
}

function findReport(int $id, int $userId): array
{
    $statement = database()->prepare(
        'SELECT id, idutilisateur, nom, lienDoc, lienHtml, lienImage, date_creation
         FROM rapports
         WHERE id = :id AND idutilisateur = :idutilisateur
         LIMIT 1'
    );
    $statement->execute(['id' => $id, 'idutilisateur' => $userId]);
    $report = $statement->fetch();

    if (!$report) {
        throw new ReportNotFoundException('Rapport introuvable.');
    }

    return $report;
}

function listReports(int $userId): array
{
    $statement = database()->prepare(
        'SELECT id, idutilisateur, nom, lienDoc, lienHtml, lienImage, date_creation
         FROM rapports
         WHERE idutilisateur = :idutilisateur
         ORDER BY date_creation DESC, id DESC'
    );
    $statement->execute(['idutilisateur' => $userId]);
    return $statement->fetchAll();
}

function validatedReportName(string $name): string
{
    $name = trim($name);
    $length = function_exists('mb_strlen') ? mb_strlen($name) : strlen($name);

    if ($name === '') {
        throw new InvalidArgumentException('Le nom du rapport est requis.');
    }

    if ($length > 255) {
        throw new InvalidArgumentException('Le nom du rapport ne peut pas dépasser 255 caractères.');
    }

    return $name;
}

function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
