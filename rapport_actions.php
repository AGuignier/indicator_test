<?php
declare(strict_types=1);

require_once __DIR__ . '/report_bootstrap.php';

$userId = requireApiUser();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

verifyCsrf();

try {
    $input = $_POST !== [] ? $_POST : readJsonBody();
    $action = $input['action'] ?? '';

    if ($action === 'save') {
        $id = (int) ($input['id'] ?? 0);
        $name = validatedReportName((string) ($input['nom'] ?? ''));
        $existing = $id > 0 ? findReport($id, $userId) : null;
        $files = storeReportFiles(
            $userId,
            (string) ($input['html'] ?? ''),
            $_FILES['docx'] ?? [],
            $_FILES['image'] ?? null,
            $existing
        );

        try {
            if ($existing) {
                $statement = database()->prepare(
                    'UPDATE rapports
                     SET nom = :nom, lienDoc = :lienDoc, lienHtml = :lienHtml, lienImage = :lienImage
                     WHERE id = :id AND idutilisateur = :idutilisateur'
                );
                $statement->execute([
                    'nom' => $name,
                    'lienDoc' => $files['lienDoc'],
                    'lienHtml' => $files['lienHtml'],
                    'lienImage' => $files['lienImage'],
                    'id' => $id,
                    'idutilisateur' => $userId,
                ]);
                $report = findReport($id, $userId);
                deleteReportFiles($existing, $userId);
            } else {
                $statement = database()->prepare(
                    'INSERT INTO rapports (idutilisateur, nom, lienDoc, lienHtml, lienImage)
                     VALUES (:idutilisateur, :nom, :lienDoc, :lienHtml, :lienImage)'
                );
                $statement->execute([
                    'idutilisateur' => $userId,
                    'nom' => $name,
                    'lienDoc' => $files['lienDoc'],
                    'lienHtml' => $files['lienHtml'],
                    'lienImage' => $files['lienImage'],
                ]);
                $id = (int) database()->lastInsertId();
                $report = findReport($id, $userId);
            }
        } catch (Throwable $error) {
            cleanupReportDirectory($files['directory'], $userId);
            throw $error;
        }

        jsonResponse(['success' => true, 'message' => 'Rapport enregistré.', 'report' => $report]);
    }

    if ($action === 'duplicate') {
        $id = (int) ($input['id'] ?? 0);
        $existing = findReport($id, $userId);
        $files = copyReportFiles($existing, $userId);

        try {
            $statement = database()->prepare(
                'INSERT INTO rapports (idutilisateur, nom, lienDoc, lienHtml, lienImage)
                 VALUES (:idutilisateur, :nom, :lienDoc, :lienHtml, :lienImage)'
            );
            $statement->execute([
                'idutilisateur' => $userId,
                'nom' => validatedReportName($existing['nom'] . ' (copie)'),
                'lienDoc' => $files['lienDoc'],
                'lienHtml' => $files['lienHtml'],
                'lienImage' => $files['lienImage'],
            ]);
            $report = findReport((int) database()->lastInsertId(), $userId);
        } catch (Throwable $error) {
            cleanupReportDirectory($files['directory'], $userId);
            throw $error;
        }

        jsonResponse(['success' => true, 'message' => 'Rapport dupliqué.', 'report' => $report]);
    }

    if ($action === 'delete') {
        $id = (int) ($input['id'] ?? 0);
        $report = findReport($id, $userId);
        $statement = database()->prepare('DELETE FROM rapports WHERE id = :id AND idutilisateur = :idutilisateur');
        $statement->execute(['id' => $id, 'idutilisateur' => $userId]);

        if ($statement->rowCount() !== 1) {
            throw new ReportNotFoundException('Rapport introuvable.');
        }

        deleteReportFiles($report, $userId);
        jsonResponse(['success' => true, 'message' => 'Rapport supprimé.']);
    }

    throw new InvalidArgumentException('Action invalide.');
} catch (ReportNotFoundException $error) {
    jsonResponse(['success' => false, 'message' => $error->getMessage()], 404);
} catch (InvalidArgumentException $error) {
    jsonResponse(['success' => false, 'message' => $error->getMessage()], 400);
} catch (Throwable $error) {
    error_log($error->getMessage());
    jsonResponse(['success' => false, 'message' => 'Erreur serveur lors du traitement du rapport.'], 500);
}
