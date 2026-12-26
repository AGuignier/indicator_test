<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
// Vérifie si l'utilisateur est connecté
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit();
}

// Récupère les informations de l'utilisateur (exemple : depuis une base de données)
$user = [
    'id' => $_SESSION['user_id'],
    'prenom' => 'Antoine', // À remplacer par les données réelles
    'nom' => 'Guignier',  // À remplacer par les données réelles
    'image' => 'https://via.placeholder.com/50' // URL de l'image de l'utilisateur
];
?>

<link href="https://googleapis.com" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
<link rel="stylesheet" href="styles.css" />

<div class="sidebar-header">
    <h2 onclick="location.href='index.php'" style="cursor: pointer;">Indicator</h2>
</div>

<ul class="sidebar-menu">
    <!-- AJOUT DU TABLEAU DE BORD AU DÉBUT -->
    <li onclick="window.location.href='index.php'"><i class="fas fa-th-large"></i><span>Tableau de bord</span></li>
    <li onclick="window.location.href='mesgraphes.php'"><i class="fas fa-chart-line"></i><span>Mes graphes</span></li>
    <!-- ICÔNE REMPLACÉE PAR DES SLIDES (POWERPOINT) -->
    <li onclick="window.location.href='presentations.php'"><i class="fas fa-file-powerpoint"></i><span>Mes présentations</span></li>
    <li onclick="window.location.href='Rapports.php'"><i class="fas fa-file-word"></i><span>Mes rapports</span></li>
    <li onclick="window.location.href='mesthemes.php'"><i class="fas fa-palette"></i><span>Mes thèmes</span></li>
    <li><i class="fas fa-paper-plane"></i><span>Mes flux</span></li>
    <li><i class="fas fa-cog"></i><span>Paramètres</span></li>
    <li><i class="fas fa-user"></i><span>Profil</span></li>
</ul>

<div class="popup-content">
    <h4>Bonjour <?php echo htmlspecialchars($user['prenom'].'!') ; ?></h4>
    <br>
    <form action="logout.php" method="post">
        <button type="submit" class="btn">Déconnexion</button>
    </form>
</div>

<script>
function togglePopup() {
    const popup = document.getElementById("popup");
    popup.style.display = popup.style.display === "block" ? "none" : "block";
}
// Ferme le popup si on clique ailleurs
window.onclick = function(event) {
    const popup = document.getElementById("popup");
    if (!event.target.matches('.user-initial') && popup.style.display === "block") {
        popup.style.display = "none";
    }
}
</script>
