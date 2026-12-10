// s12-av2 — Moteur de filtres croisés multi-critères
// Un seul objet d'état + une seule fonction de prédicat : un jeu reste affiché
// seulement s'il passe TOUS les critères (opérateur &&).

// État des filtres (valeurs = les value="" des boutons radio du HTML)
const criteres = {
  texte: "",
  plateformes: [],      // plusieurs choix possibles ; vide = toutes
  statut: "tous",
  duree: "toutes",
  genre: "tous",
  tri: "recents"
};

// "à jouer" → "a-jouer" pour comparer avec les value="" du HTML
function versSlug(texte) {
  return texte.toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replaceAll(" ", "-");
}

function correspondDuree(heures, tranche) {
  if (tranche === "moins-10") return heures < 10;
  if (tranche === "10-20") return heures >= 10 && heures <= 20;
  if (tranche === "20-40") return heures > 20 && heures <= 40;
  if (tranche === "plus-40") return heures > 40;
  return true; // "toutes"
}

function itemCorrespondAuxCriteres(jeu) {
  const okTexte = jeu.titre.toLowerCase().includes(criteres.texte);
  const okPlateforme = criteres.plateformes.length === 0 || criteres.plateformes.includes(versSlug(jeu.plateforme));
  const okStatut = criteres.statut === "tous" || versSlug(jeu.statut) === criteres.statut;
  const okGenre = criteres.genre === "tous" || versSlug(jeu.genre) === criteres.genre;
  const okDuree = correspondDuree(jeu.dureeEstimee, criteres.duree);

  return okTexte && okPlateforme && okStatut && okGenre && okDuree;
}

// "28-11-2025" → nombre comparable 20251128
function dateEnNombre(date) {
  const morceaux = date.split("-");
  return Number(morceaux[2] + morceaux[1] + morceaux[0]);
}

// Trie une copie (slice) : le tableau d'origine ne bouge jamais
function trierJeux(liste) {
  const copie = liste.slice();
  if (criteres.tri === "courts") {
    copie.sort(function (a, b) { return a.dureeEstimee - b.dureeEstimee; });
  } else if (criteres.tri === "longs") {
    copie.sort(function (a, b) { return b.dureeEstimee - a.dureeEstimee; });
  } else {
    copie.sort(function (a, b) { return dateEnNombre(b.dateAjout) - dateEnNombre(a.dateAjout); });
  }
  return copie;
}

function appliquerFiltres(liste) {
  return trierJeux(liste.filter(itemCorrespondAuxCriteres));
}
