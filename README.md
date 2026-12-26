# indicator_test

Dépôt de tests et de prototypes.

## Éditeur Word / HTML avec Tiptap

`index.php` est une page de test permettant d’importer un document `.docx`, de le modifier avec Tiptap et d’exporter le résultat en HTML ou en Word.

### Fonctionnalités

- Import local d’un fichier `.docx` avec docx-preview et JSZip, jusqu’à 10 Mo.
- Conservation des styles Word sous forme de classes CSS et de styles inline.
- Lecture de `styles.xml` pour alimenter le menu avec les vrais styles Word, regroupés en styles utilisés et autres styles.
- Affichage du style Word du paragraphe courant et application à un ou plusieurs paragraphes sans perdre la numérotation ni la mise en forme directe.
- Conservation des identifiants et noms de styles dans les attributs `data-word-style` et `data-word-style-name` du HTML.
- Conservation des sauts de page manuels et des sauts matérialisés par Word dans des sections de page distinctes.
- Conservation de la numérotation des titres et des listes avec les compteurs CSS générés depuis `numbering.xml`.
- Édition des tableaux avec Tiptap, y compris bordures, fonds, fusions et largeurs de colonnes.
- Conservation du contenu mis en cache du sommaire et de son instruction de champ dans des attributs `data-*`.
- Conservation des images et des liens, avec nettoyage DOMPurify du HTML importé.
- Ruban de modification à icônes SVG avec info-bulles : historique, styles de paragraphe, gras, italique, souligné, barré, indice, exposant, couleurs, surlignage, alignement, listes et liens.
- Commandes contextuelles pour insérer un tableau, ajouter ou supprimer des lignes et colonnes, fusionner ou diviser des cellules et supprimer le tableau.
- Insertion de sauts de page manuels.
- Édition visuelle et édition directe du code HTML, avec ascenseurs verticaux et horizontaux dans les deux fenêtres.
- Export HTML autonome incluant les CSS générés, ou export `.docx` simplifié.
- Aucune transmission du document au serveur PHP : les conversions sont effectuées dans le navigateur.

### Lancement local

Prérequis : PHP 8 ou supérieur et une connexion Internet pour charger les bibliothèques depuis leurs CDN.

```bash
php -S 127.0.0.1:8000
```

Ouvrir ensuite <http://127.0.0.1:8000/index.php>.

### Limites

docx-preview ne recalcule pas les champs Word. Le sommaire importé conserve son contenu mis en cache et son instruction dans le HTML, mais il ne se met pas automatiquement à jour lorsque les titres ou les numéros de page changent.

Les en-têtes, pieds de page, notes de bas de page, notes de fin, polices incorporées et contenus `altChunk` ne sont pas importés dans cette version. Les mises en page très complexes, notamment les zones de texte, peuvent nécessiter des ajustements.

L’export `.docx` utilise une conversion HTML simplifiée. Il ne garantit pas la recréation des champs de sommaire, des compteurs CSS, des sauts de page ou de la fidélité visuelle du document source. L’export HTML est le format qui conserve le mieux le rendu importé.

## Gestion des rapports

- `Rapports.php` affiche les cartes des rapports avec export Word, export PDF, modification, duplication et suppression.
- `page_rapport.php` permet de créer ou modifier un rapport, avec un bouton Retour et le style de la page de création des présentations.
- Après l’import d’un DOCX, `assets/report-thumbnail.js` génère un JPEG de sa première page avec html2canvas, affiche l’aperçu et l’envoie lors de l’enregistrement ; PHP conserve son chemin dans `lienImage`.
- Un clic dans le document affiche un bouton `+` dans la marge. La fenêtre `assets/report-graphs.js` liste les graphes de l’utilisateur avec titre, description et image à droite, dans une zone scrollable.
- `rapport_graphes.php` lit la table `graphes` avec le filtre `utilisateur` pour l’utilisateur connecté et retourne `id`/`id_graphe`, `titre`, `description` et `lien_imagegraph` (`lien_execution` sert seulement de repli).
- Le bouton **Ajouter** insère l’image à la position cliquée avec le nom du graphe en petite légende. L’ID reste visible dans l’éditeur, mais est retiré du HTML, du DOCX et du PDF finaux.
- `menu.php` contient l’entrée **Mes rapports** après **Mes présentations**.
- `rapport_actions.php` gère les écritures et `rapport_export.php` les téléchargements après vérification de la session et de la propriété du rapport.

### Installation MySQL / XAMPP

1. Sélectionner la base dans phpMyAdmin puis importer `sql/create_rapports.sql`.
2. Configurer `DB_HOST`, `DB_NAME`, `DB_USER` et `DB_PASS` dans l’environnement Apache. À défaut, `database.php` utilise `127.0.0.1`, la base `indicator`, l’utilisateur `root` et un mot de passe vide, comme sur une installation XAMPP locale par défaut.
3. Activer les extensions PHP `pdo_mysql`, `dom`, `zip` et `fileinfo`, puis autoriser Apache à écrire dans `uploads/rapports`.
4. Conserver les fichiers existants `styles.css`, `style2.css`, `login.php` et la configuration applicative. Le fichier `config.php` n’est pas inclus dans ce dépôt.
5. Autoriser l’accès Internet du navigateur pour les CDN Tiptap, html2canvas et html2pdf. La vignette et le PDF sont générés par le navigateur.

Les requêtes utilisent PDO avec des requêtes préparées, les actions POST exigent un jeton CSRF et chaque rapport est limité à son `idutilisateur`. Sous Apache, `uploads/rapports/.htaccess` interdit l’accès direct aux fichiers ; sous Nginx, appliquer une règle équivalente.

### Vérifications statiques

```bash
php -l index.php
node --input-type=module --check < assets/editor.js
node --input-type=module --check < assets/word-document.js
node --input-type=module --check < assets/word-styles.js
```
