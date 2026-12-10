// s12-av1 — Anti-rebond (debounce)
// Attend que la personne arrête de taper pendant `attenteMs` avant de lancer `action`.
// Chaque nouvelle frappe annule le minuteur précédent (clearTimeout) et en relance un (setTimeout).
// 10 lettres tapées vite = 1 seul filtrage au lieu de 10.

function debounce(action, attenteMs) {
  let minuteur = null;

  return function () {
    const args = arguments;
    clearTimeout(minuteur);
    minuteur = setTimeout(function () {
      action.apply(null, args);
    }, attenteMs);
  };
}
