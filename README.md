# 🏙️ Ville de Jeux

Jeu multijoueur en ligne en **3D** (Three.js) : crée une session, invite tes amis avec un lien,
promène-toi dans la ville et entre dans les bâtiments. **Chaque bâtiment = un jeu.**

## Lancer en local

```bash
npm install
npm start
```
Puis ouvre http://localhost:3000 (ouvre un 2ᵉ onglet pour simuler un ami).

## Comment jouer
- **Créer une session** → tu obtiens un code (ex. `KSYN2`) et un bouton **Copier le lien d'invitation**.
- Tes amis ouvrent le lien (ou tapent le code) pour te rejoindre.
- Déplacement : **flèches** ou **ZQSD / WASD** (relatif à la caméra).
- Caméra : **clic-glisser** pour tourner, **molette** pour zoomer.
- **Espace** ou **F** : mettre une **gifle** 👋 au joueur devant toi → il s'envole loin en faisant des roulades !
- Va **devant une porte** → appuie sur **Entrée** → écran de chargement → le jeu se lance.
- **Échap** pour ressortir (tu réapparais devant la porte).
- **T** pour écrire dans le chat.

### Sur téléphone / tablette
Le site détecte automatiquement l'écran tactile :
- **Joystick** en bas à gauche pour se déplacer (pousser un peu = marcher lentement).
- Bouton **👋 Gifle** en bas à droite, bouton **🚪 Entrer** qui apparaît devant une porte.
- **Glisser un doigt** sur l'écran pour tourner la caméra, **pincer** pour zoomer.
- **💬** pour ouvrir le chat (un point rouge signale les nouveaux messages), **⛶** pour le plein écran.
- Dans Snake : flèches à l'écran ou glisser le doigt sur le jeu.
- Astuce : « Ajouter à l'écran d'accueil » depuis le navigateur → le jeu s'ouvre en plein écran comme une appli.

## Les bâtiments
| Bâtiment | Jeu |
|---|---|
| ❌ Morpion | 1 contre 1, les autres regardent |
| ⚡ Réflexes | Tout le monde dans le bâtiment : premier à cliquer quand ça passe au vert |
| ✂️ Pierre-Feuille-Ciseaux | Le gagnant reste, le perdant retourne dans la file |
| 🐍 Snake | Solo, avec classement partagé de la session |
| 🚧 En construction | Place libre pour ton prochain jeu ! |

## Mettre en ligne (gratuit) avec Render
1. Mets ce dossier sur un dépôt GitHub.
2. Sur https://render.com → **New → Web Service** → choisis le dépôt.
3. Build command : `npm install` — Start command : `npm start`.
4. Render te donne une adresse `https://xxx.onrender.com` à partager à tes amis.

(Railway, Fly.io ou un VPS fonctionnent aussi : il faut juste Node.js ≥ 18 et les WebSockets.)

## Ajouter un nouveau jeu
1. `server.js` → ajoute une entrée dans `GAMES` (logique : `init`, `enter`, `leave`, `action`, `view`).
2. `public/js/games/monjeu.js` → l'interface (`create(root, api)` qui renvoie `{ onState, onKey?, destroy? }`).
3. `public/js/games/index.js` → ajoute-le à la liste.
4. `public/js/city.js` → ajoute un bâtiment dans `BUILDINGS` (ou remplace celui « En construction »).

## Structure
```
server.js                 Serveur Express + Socket.io (sessions, positions, chat, logique des jeux)
public/index.html         Écrans : accueil, ville, chargement, jeu
public/style.css
public/js/main.js         Réseau, déplacements, physique des gifles, entrée/sortie des bâtiments
public/js/city.js         Carte (bâtiments, portes) et collisions
public/js/city3d.js       Rendu 3D : ville, personnages, gifles, caméra
public/js/games/*.js      Les mini-jeux
```
