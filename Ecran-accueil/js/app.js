const conteneur = document.getElementById("liste-cartes");
const titreListe = document.getElementById("titre-liste");

// Classes existantes du CSS, utilisées à tour de rôle pour les jaquettes
const couleurs = ["bleu", "vert", "ocre", "violet", "indigo", "brique"];
const motifs = ["motif-trame", "motif-damier", "motif-rayures"];

// Statut du JSON → classe du badge dans le CSS
const classesStatut = {
  "à jouer": "a-jouer",
  "en cours": "en-cours",
  "terminé": "termine",
  "abandonné": "abandonne"
};

// ---------- Anti-rebond (s12-av1) ----------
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

// ---------- Filtres croisés (s12-av2) ----------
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

// Les vraies images de jaquettes (img/xxx.webp) n'existent pas encore.
// Passe à true quand le dossier img/ est rempli : les images remplaceront les icônes.
const IMAGES_PRETES = false;

// Icônes pixel 12 × 12 par genre ("#" = pixel plein), dessinées en SVG
const iconesGenre = {
  action: [
    "..........##",
    ".........###",
    "........###.",
    ".......###..",
    "......###...",
    ".#...###....",
    ".##.###.....",
    "..####......",
    "...##.......",
    "..####......",
    ".##..##.....",
    "##.........."
  ],
  aventure: [
    "......#.....",
    "......###...",
    "......#.....",
    "......#.....",
    ".....###....",
    "....#####...",
    "...###.###..",
    "..###...###.",
    ".###.....###",
    "###.......##",
    "............",
    "############"
  ],
  rpg: [
    "############",
    "#....##....#",
    "#....##....#",
    "#.########.#",
    "#.########.#",
    "#....##....#",
    ".#...##...#.",
    ".#...##...#.",
    "..#..##..#..",
    "...#.##.#...",
    "....#..#....",
    ".....##....."
  ],
  puzzle: [
    "...##.......",
    "...##.......",
    "............",
    "##.##.##....",
    "##.##.##....",
    "............",
    "......##.##.",
    "......##.##.",
    "............",
    "......##.##.",
    "......##.##.",
    "............"
  ],
  gestion: [
    "..........##",
    "..........##",
    ".......##.##",
    ".......##.##",
    "....##.##.##",
    "....##.##.##",
    ".##.##.##.##",
    ".##.##.##.##",
    ".##.##.##.##",
    "............",
    "############",
    "............"
  ]
};

function iconeGenre(genre) {
  const grille = iconesGenre[genre.toLowerCase()];
  if (!grille) return "";
  let pixels = "";
  grille.forEach(function (ligne, y) {
    ligne.split("").forEach(function (caractere, x) {
      if (caractere === "#") {
        pixels += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      }
    });
  });
  return `<svg class="jaquette__icone" viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges">${pixels}</svg>`;
}

// Même jeu = même couleur, quel que soit le filtre (calculée à partir de l'id)
function numeroStable(texte) {
  let somme = 0;
  for (let i = 0; i < texte.length; i++) {
    somme += texte.charCodeAt(i) * (i + 1);
  }
  return somme;
}

// La pile complète en mémoire : on filtre une copie, jamais l'original
let tousLesJeux = [];

// Protège le HTML : un titre tapé dans le formulaire ne doit pas devenir du code
function echapper(texte) {
  return String(texte)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Dessine une liste de jeux (complète ou filtrée)
function afficherJeux(liste) {
  titreListe.textContent = liste.length + (liste.length > 1 ? " jeux" : " jeu");

  // État « aucun résultat » : un message + une porte de sortie
  if (liste.length === 0) {
    conteneur.innerHTML = `
      <div class="etat-vide">
        <p>Aucun jeu ne correspond à ta recherche et à tes filtres.</p>
        <button type="button" class="bouton-secondaire" id="tout-effacer">Effacer la recherche et les filtres</button>
      </div>
    `;
    document.getElementById("tout-effacer").addEventListener("click", function () {
      champRecherche.value = "";
      formFiltres.reset(); // déclenche l'événement "reset" plus bas
      champRecherche.focus();
    });
    return;
  }

  conteneur.innerHTML = liste.map(function (item, index) {
    const numero = numeroStable(String(item.id));
    const couleur = couleurs[numero % couleurs.length];
    const motif = motifs[numero % motifs.length];
    const titre = echapper(item.titre);
    const statutAffiche = item.statut.charAt(0).toUpperCase() + item.statut.slice(1);

    return `
      <article class="carte" style="--i: ${Math.min(index, 8)}">
        <div class="jaquette jaquette--${couleur} ${motif}" role="img" aria-label="Jaquette de ${titre}">
          ${IMAGES_PRETES && item.jaquette
            ? `<img class="jaquette__image" src="../${encodeURI(item.jaquette)}" alt="" loading="lazy">`
            : iconeGenre(item.genre)}
          <span class="jaquette__plateforme">${echapper(item.plateforme)}</span>
        </div>
        <div class="carte__corps">
          <h3 class="carte__titre"><a class="carte__lien" href="fiche.html?id=${encodeURIComponent(item.id)}">${titre}</a></h3>
          <p class="carte__meta">${echapper(item.plateforme)} · ${echapper(item.genre)} · ${item.dureeEstimee} h</p>
          <div class="carte__pied">
            <span class="badge badge--${classesStatut[item.statut]}">${statutAffiche}</span>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

// ---------- 1. Chargement (s11) ----------
// Skeleton (s13) : 6 cartes grises qui pulsent pendant le chargement.
// Le texte caché reste là pour les lecteurs d'écran.
conteneur.setAttribute("aria-busy", "true");
conteneur.innerHTML = "<p class='sr-only'>Chargement des jeux…</p>" +
  "<div class='squelette' aria-hidden='true'></div>".repeat(6);

fetch("../data.json")
  .then(function (reponse) {
    if (!reponse.ok) {
      throw new Error("Erreur de chargement : " + reponse.status);
    }
    return reponse.json();
  })
  .then(function (donnees) {
    conteneur.removeAttribute("aria-busy");
    if (donnees.length === 0) {
      conteneur.innerHTML = "<p class='etat-vide'>Aucun jeu enregistré pour le moment.</p>";
      return;
    }
    tousLesJeux = donnees;
    rafraichir();
    // Une fois l'entrée du premier affichage finie (≈ 0,6 s),
    // les filtrages suivants utilisent un fondu court (CSS .cartes--filtrage)
    setTimeout(function () {
      conteneur.classList.add("cartes--filtrage");
    }, 600);
  })
  .catch(function (erreur) {
    conteneur.removeAttribute("aria-busy");
    console.error("Détail technique :", erreur);
    conteneur.innerHTML = "<p class='etat-erreur'>Impossible de charger les données. Veuillez réessayer ultérieurement.</p>";
  });

// ---------- 2. Recherche + filtres croisés (input, change, reset) ----------
const champRecherche = document.getElementById("recherche");
const formRecherche = document.querySelector(".recherche");
const formFiltres = document.querySelector(".filtres");
const texteTri = document.getElementById("texte-tri");

// Lit les cases cochées, met à jour l'objet criteres (filtres-croises.js) et redessine
function rafraichir() {
  const choix = new FormData(formFiltres);
  criteres.texte = champRecherche.value.toLowerCase().trim();
  // getAll : toutes les cases cochées (["switch", "ps5"]) ; "tous" = aucune restriction
  criteres.plateformes = choix.getAll("plateforme").filter(function (valeur) {
    return valeur !== "tous";
  });
  criteres.statut = choix.get("statut");
  criteres.duree = choix.get("duree");
  criteres.genre = choix.get("genre");
  criteres.tri = choix.get("tri");

  afficherJeux(appliquerFiltres(tousLesJeux));
  mettreAJourBoutons();
}

// Chaque bouton de panneau affiche la valeur choisie (« À jouer », « <10h »…)
function mettreAJourBoutons() {
  formFiltres.querySelectorAll(".panneau").forEach(function (panneau) {
    const coche = panneau.querySelector("input:checked");
    const libelle = coche.parentElement.textContent.trim();
    const texteMobile = panneau.querySelector(".texte-mobile");
    const texteDesktop = panneau.querySelector(".texte-desktop");
    const estDefaut = coche.defaultChecked;

    if (!texteMobile.dataset.origine) {
      texteMobile.dataset.origine = texteMobile.textContent;
      texteDesktop.dataset.origine = texteDesktop.textContent;
    }
    texteMobile.textContent = estDefaut ? texteMobile.dataset.origine : libelle;
    texteDesktop.textContent = estDefaut ? texteDesktop.dataset.origine : libelle;
    panneau.classList.toggle("panneau--actif", !estDefaut);
  });

  const triCoche = formFiltres.querySelector('input[name="tri"]:checked');
  texteTri.textContent = "Trié par : " + triCoche.parentElement.textContent.trim().toLowerCase();
}

// s12-av1 : on attend 300 ms après la dernière lettre avant de filtrer
champRecherche.addEventListener("input", debounce(rafraichir, 300));

// Plateformes en cases à cocher : « Tous » et les autres s'excluent
const caseTous = document.getElementById("pf-tous");
const casesPlateformes = formFiltres.querySelectorAll('input[name="plateforme"]:not(#pf-tous)');

formFiltres.querySelector(".plateformes").addEventListener("change", function (event) {
  if (event.target === caseTous) {
    // Cocher « Tous » décoche les autres
    casesPlateformes.forEach(function (caseP) { caseP.checked = false; });
    caseTous.checked = true;
  } else {
    // Cocher une plateforme décoche « Tous » ; si plus rien n'est coché, « Tous » revient
    const auMoinsUne = Array.from(casesPlateformes).some(function (caseP) { return caseP.checked; });
    caseTous.checked = !auMoinsUne;
  }
});

// Un clic sur un filtre = mise à jour immédiate
formFiltres.addEventListener("change", rafraichir);

// Le bouton « Effacer les filtres » (type="reset") : on attend que le navigateur
// ait remis les cases à zéro, puis on redessine
formFiltres.addEventListener("reset", function () {
  setTimeout(rafraichir, 0);
});

// Entrée dans un des deux formulaires ne doit pas recharger la page
formRecherche.addEventListener("submit", function (event) {
  event.preventDefault();
});
formFiltres.addEventListener("submit", function (event) {
  event.preventDefault();
});

// ---------- 3. Formulaire « Ajouter un jeu » (événement submit) ----------
const fenetre = document.getElementById("fenetre-ajout");
const boutonOuvrir = document.getElementById("ouvrir-ajout");
const formulaire = document.getElementById("form-ajout");
const zoneErreurs = document.getElementById("erreurs");
const zoneConfirmation = document.getElementById("confirmation");

// Ouvrir / fermer la fenêtre (Échap la ferme aussi, géré par le navigateur)
boutonOuvrir.addEventListener("click", function () {
  zoneErreurs.hidden = true;
  fenetre.showModal();
});
document.getElementById("fermer-ajout").addEventListener("click", function () {
  fenetre.close();
});
// Clic sur le fond sombre autour de la fenêtre = fermer
fenetre.addEventListener("click", function (event) {
  if (event.target === fenetre) {
    fenetre.close();
  }
});

formulaire.addEventListener("submit", function (event) {
  event.preventDefault(); // pas de rechargement

  // FormData ramasse toutes les cases grâce à leur name=""
  const data = new FormData(formulaire);
  const titre = data.get("titre").trim();
  const plateforme = data.get("plateforme");
  const genre = data.get("genre");
  const duree = Number(data.get("duree"));

  // Vérifier avant d'accepter
  const erreurs = [];
  if (titre.length < 2) {
    erreurs.push("Le titre doit faire au moins 2 caractères.");
  }
  if (plateforme === "") {
    erreurs.push("Choisis une plateforme.");
  }
  if (genre === "") {
    erreurs.push("Choisis un genre.");
  }
  if (!Number.isInteger(duree) || duree < 1 || duree > 500) {
    erreurs.push("La durée doit être un nombre entier entre 1 et 500 heures.");
  }

  zoneConfirmation.hidden = true;

  if (erreurs.length > 0) {
    // Zone #erreurs, toujours au même endroit, avec le mot « Erreur » (pas de rouge seul, pas d'alert)
    zoneErreurs.innerHTML = "<p><strong>Erreur :</strong></p><ul>" +
      erreurs.map(function (texte) { return "<li>" + texte + "</li>"; }).join("") +
      "</ul>";
    zoneErreurs.hidden = false;
    return;
  }

  // Tout est bon : le jeu s'ajoute en mémoire (disparaît au rechargement, pas de serveur)
  const nouveauJeu = {
    id: "ajout-" + Date.now(),
    titre: titre,
    plateforme: plateforme,
    genre: genre,
    dureeEstimee: duree,
    statut: "à jouer",
    dateAjout: new Date().toLocaleDateString("fr-CH").replaceAll(".", "-"),
    resume: "Jeu ajouté depuis le formulaire.",
    jaquette: ""
  };
  tousLesJeux.unshift(nouveauJeu);

  // On vide recherche et filtres pour que le nouveau jeu soit bien visible
  champRecherche.value = "";
  formFiltres.reset();

  formulaire.reset();
  zoneErreurs.hidden = true;
  fenetre.close();
  boutonOuvrir.focus();
  zoneConfirmation.textContent = "« " + titre + " » a été ajouté en tête de ta bibliothèque.";
  zoneConfirmation.hidden = false;
});
