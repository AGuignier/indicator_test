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

### Vérifications statiques

```bash
php -l index.php
node --input-type=module --check < assets/editor.js
node --input-type=module --check < assets/word-document.js
node --input-type=module --check < assets/word-styles.js
```
