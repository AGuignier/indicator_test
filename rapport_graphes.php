<?php
declare(strict_types=1);

require_once __DIR__ . '/report_bootstrap.php';

$userId = requireApiUser();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    jsonResponse(['success' => false, 'message' => 'Méthode non autorisée.'], 405);
}

function normalizeReportGraph(array $row): ?array
{
    $id = (int) ($row['id'] ?? $row['id_graphe'] ?? $row['idgraphe'] ?? 0);

    if ($id <= 0) {
        return null;
    }

    $title = trim((string) ($row['titre'] ?? $row['nom'] ?? ''));

    return [
        'id' => $id,
        'titre' => $title !== '' ? $title : 'Graphe ' . $id,
        'description' => trim((string) ($row['description'] ?? '')),
        'lien_execution' => trim((string) ($row['lien_execution'] ?? $row['lien_imagegraph'] ?? '')),
    ];
}

try {
    $statement = database()->prepare(
        'SELECT * FROM graphes WHERE idutilisateur = :idutilisateur'
    );
    $statement->execute(['idutilisateur' => $userId]);
    $graphs = array_values(array_filter(array_map(
        'normalizeReportGraph',
        $statement->fetchAll()
    )));

    usort($graphs, static fn (array $first, array $second): int => strcasecmp($first['titre'], $second['titre']));

    jsonResponse(['success' => true, 'graphes' => $graphs]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    jsonResponse(['success' => false, 'message' => 'Impossible de charger les graphiques.'], 500);
}
