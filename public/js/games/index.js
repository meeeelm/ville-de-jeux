import ttt from './ttt.js';
import reflex from './reflex.js';
import rps from './rps.js';
import snake from './snake.js';
import quiz from './quiz.js';
import justeprix from './justeprix.js';
import cartrace from './cartrace.js';
import connect4 from './connect4.js';
import pendu from './pendu.js';
import catchGame from './catch.js';
import stack from './stack.js';
import memory from './memory.js';
import whack from './whack.js';
import simon from './simon.js';
import runner from './runner.js';
import askus from './askus.js';

// Bâtiment → jeu. Pour ajouter un jeu : créer le fichier ici, l'ajouter à cette liste,
// ajouter le bâtiment dans city.js et sa logique serveur dans games.js.
export const GAMES = {
  ttt,
  reflex,
  rps,
  snake,
  ecole: quiz,
  halles: justeprix,
  hds: cartrace,
  chickenstreet: connect4,
  ardoise: pendu,
  fabbrica: catchGame,
  mysmash: stack,
  bcaftan: memory,
  tastycrousty: whack,
  ilgusto: simon,
  snackmounir: runner,
  askus,
};
