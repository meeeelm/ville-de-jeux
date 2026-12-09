# 🏙️ Ville de Jeux

Jeu multijoueur en ligne en **3D** (Three.js), mini-jeux compris : crée une session, invite tes amis avec un lien,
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
- **Groupe** : tape un nom de groupe (ex. `Les Potes`) → tout le monde qui tape le même nom arrive dans la même session, sans code. Le groupe reste enregistré sur l'appareil : un clic pour revenir.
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
| Bâtiment | Jeu | Joueurs |
|---|---|---|
| ❌ Morpion | Morpion | 1 contre 1 (les autres regardent) |
| ⚡ Réflexes | Premier à cliquer quand ça passe au vert | tous ensemble |
| ✂️ Pierre-Feuille-Ciseaux | Le gagnant reste | file d'attente |
| 🐍 Snake | Snake | solo + classement |
| 🏫 École | Quiz de la classe (culture générale + calcul) | tous ensemble |
| 🕌 Mosquée | On y entre et on s'y promène (voir plus bas) | |
| 👗 B Caftan | Memory des caftans | solo + classement |
| 🍕 La Fabbrica | Pizzaiolo : attrape les ingrédients, pas l'ananas ! | solo + classement |
| 🍔 My Smash | Smash Tower : empile les steaks | solo + classement |
| 🛒 Les Halles du Sud | Le Juste Prix | tous ensemble |
| 🥤 HDS Cash & Carry | Course de chariots | tous ensemble |
| ⭕ **Rond-point PDP** | | |
| 🍗 Chicken Street | Puissance 4 | 1 contre 1 |
| 🍟 Tasty Crousty | Attrape les tenders | solo + classement |
| 📝 L'Ardoise | Le Pendu | coopératif |
| 🍝 Il Gusto | Simon | solo + classement |
| 🌯 Snack Mounir | Livraison express (course de scooter) | solo + classement |

Une **mini-carte** (en haut à gauche, ou bouton 🗺️ sur mobile) aide à se repérer. **Maj** pour courir.

## La mosquée
Ce n'est pas un jeu : on entre et on se promène à l'intérieur avec son personnage (on y voit les autres joueurs,
les gifles y sont désactivées). Quatre endroits, avec l'école malikite pour la prière et les ablutions :
- 🕋 **Prier** (tapis devant le mihrab) : animation pas à pas de la prière, avec l'arabe, la phonétique et la traduction, et le tableau des 5 prières.
- 💧 **Ablutions** (coin des robinets) : chaque étape illustrée, et les obligations.
- 📚 **Bibliothèque** : douas pour chaque situation, hadiths (avec leurs sources), tasbih numérique pour le dhikr après la prière.
- 📖 **Le Coran** : les 114 sourates en récitation arabe (Mishary Al-Afasy) ou en traduction française, lues depuis le-coran.com
  (contenus libres de reproduction d'après ses mentions légales). Le son continue pendant qu'on se promène dans la mosquée.

Le contenu religieux est dans `public/js/mosque/content.js`. C'est un résumé pédagogique : faites-le relire par une personne de confiance.

## Logos des enseignes
Dépose une image dans `public/logos/` nommée comme le bâtiment : `fabbrica.png`, `mysmash.png`, `halles.png`,
`hds.png`, `bcaftan.png`… (PNG/JPG/WEBP). Elle remplace automatiquement l'enseigne. Voir `public/logos/LISEZMOI.md`.

## Mettre en ligne (gratuit) avec Render
1. Mets ce dossier sur un dépôt GitHub.
2. Sur https://render.com → **New → Web Service** → choisis le dépôt.
3. Build command : `npm install` — Start command : `npm start`.
4. Render te donne une adresse `https://xxx.onrender.com` à partager à tes amis.

(Railway, Fly.io ou un VPS fonctionnent aussi : il faut juste Node.js ≥ 18 et les WebSockets.)

## Ajouter un nouveau jeu
1. `games.js` → ajoute la logique serveur (`init`, `enter`, `leave`, `action`, `view`) ou un simple `leaderboard()` pour un jeu solo.
2. `public/js/games/monjeu.js` → l'interface (`create(root, api)` qui renvoie `{ onState, onKey?, destroy? }`).
3. `public/js/games/index.js` → ajoute-le à la liste.
4. `public/js/city.js` → ajoute un bâtiment dans `BUILDINGS` (position, couleurs, nom du jeu).

## Structure
```
server.js                 Serveur Express + Socket.io (sessions, positions, chat, gifles)
games.js                  Logique serveur des mini-jeux
public/index.html         Écrans : accueil, ville, chargement, jeu
public/style.css
public/js/main.js         Réseau, déplacements, physique des gifles, entrée/sortie des bâtiments
public/js/city.js         Carte (bâtiments, portes) et collisions
public/js/city3d.js       Rendu 3D : ville, personnages, gifles, caméra
public/js/games/*.js      Les mini-jeux
```
