# AURADROME

Projet personnel : les produits, les prix et les commandes sont fictifs.

Voir le site : https://wilfried-ima-nws.github.io/auradrome/

Pour voir le site, double-cliquer sur `index.html` (connexion Internet nécessaire).

`index.html` est fabriqué à partir du dossier `src` : ne pas le modifier directement, sinon la protection du site le bloque.
Après un changement dans `src`, double-cliquer sur `construire.cmd`, puis recharger la page.

## Où changer quoi

| Je veux changer | Fichier |
| --- | --- |
| Un prix, un texte de produit, une caractéristique | `src/js/donnees/catalogue.js` |
| Les photos du Lookbook et leurs légendes | `src/js/donnees/lookbook.js` et `photos/` |
| Les couleurs de l'interface, le grain du métal | `src/css/1-bases.css` |
| Les polices | `src/css/0-polices.css` et `polices/` |
| Les animations de l'interface | `src/css/7-mouvement.css` |
| Le grand nom derrière le produit | `src/js/moteur/lettrage.js` |
| Les teintes et finitions des produits | `src/js/moteur/materiaux.js` |
| Le texte d'une page | `src/html/` (un fichier par page) |
| Le code promo et le panier | `src/js/interface/panier.js` |
| Les cadrages de la caméra | `src/js/moteur/cadrages.js` |

## Mettre en ligne

`construire.cmd` prépare le dossier `en-ligne/`. Le déposer en entier sur Netlify (https://app.netlify.com/drop) ou Cloudflare Pages. Ne rien publier d'autre.
GitHub Pages publie la branche `main` à chaque envoi, mais n'utilise pas `_headers`.
`_headers` contient les protections envoyées par l'hébergeur. Netlify et Cloudflare Pages le lisent directement ; ailleurs, recopier ces réglages dans la configuration du serveur.

## Sécurité

- Seuls les scripts et styles assemblés par `construire.cmd` s'exécutent, reconnus par leur empreinte. Tout code ajouté est refusé.
- Les scripts 3D extérieurs sont vérifiés par empreinte : `src/bibliotheques.txt`. Changer de version demande une nouvelle empreinte.
- Pas de `onclick` ni de `style` dans le HTML. Un bouton porte `data-action="nom"`, et le nom doit figurer dans `src/js/interface/actions.js`.
- Tout HTML créé par un script passe par `` html`…` `` et `setHTML` (`src/js/interface/gabarit.js`), qui échappent les valeurs.
- Le panier ne retient que la configuration. Le prix est recalculé à partir du catalogue.

Le paiement est une démonstration. Une vraie boutique a besoin d'un serveur qui recalcule les prix et vérifie le code promo, et d'un prestataire de paiement.

## Organisation

```
src/
  page.html           squelette : assemble les blocs ci-dessous
  bibliotheques.txt   scripts extérieurs autorisés et leur empreinte
  html/               une page ou une fenêtre par fichier
  css/                0 polices, 1 bases, 2 structure, 3 composants, 4 parcours, 5 fenêtres, 6 petits écrans, 7 mouvement
  js/
    donnees/          produits et photos
    produits/         les quatre modèles 3D
    moteur/           matières, lumière, mannequin, rendu, photo
    interface/        une fonction du site par fichier (atelier, panier, comparateur…)
    boucle.js         ce qui se passe à chaque image
    demarrage.js      ordre de lancement
photos/               photographies du Lookbook
polices/              polices du site et leurs licences
_headers              protections pour l'hébergeur
en-ligne/             copie à publier, refaite par construire.cmd
tools/
  build.ps1           assemble index.html ; tout nouveau script doit être ajouté à sa liste
  serve.ps1           serveur local (-Photos autorise l'enregistrement des photos)
  essais/             contrôles automatiques
  photos/             production des photographies
```

## Contrôles

Avec le serveur local lancé, ouvrir `http://localhost:5178/tools/essais/` : choisir une taille d'écran, puis un contrôle (boutons visibles, clics, parcours, sécurité). Vider le panier avant « Parcours ».
