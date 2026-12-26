# indicator_test

Dépôt de tests et de prototypes.

## Éditeur Word / HTML avec Tiptap

`index.php` est une page de test permettant d’importer un document `.docx`, de le modifier avec Tiptap et d’exporter le résultat en HTML ou en Word.

### Fonctionnalités

- Import local d’un fichier `.docx` avec Mammoth, jusqu’à 10 Mo.
- Édition visuelle avec Tiptap : gras, italique, titres, listes, citations, annulation et rétablissement.
- Édition directe du code HTML avec nettoyage par DOMPurify avant application.
- Export en page HTML autonome ou en `.docx` avec une mise en page simplifiée.
- Aucune transmission du document au serveur PHP : les conversions sont effectuées dans le navigateur.

### Lancement local

Prérequis : PHP 8 ou supérieur et une connexion Internet pour charger les bibliothèques depuis leurs CDN.

```bash
php -S 127.0.0.1:8000
```

Ouvrir ensuite <http://127.0.0.1:8000/index.php>.

### Limites

Mammoth convertit le contenu des documents Word en HTML simplifié. Les en-têtes, pieds de page, styles avancés et mises en page complexes peuvent ne pas être conservés. L’export `.docx` est destiné à des tests et ne garantit pas une fidélité visuelle identique au document source.

### Vérifications statiques

```bash
php -l index.php
node --input-type=module --check < assets/editor.js
```
