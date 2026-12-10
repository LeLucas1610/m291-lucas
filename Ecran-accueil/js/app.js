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
        <p>Aucun jeu ne correspond à ta recherche.</p>
        <button type="button" class="bouton-secondaire" id="effacer-recherche">Effacer la recherche</button>
      </div>
    `;
    document.getElementById("effacer-recherche").addEventListener("click", function () {
      champRecherche.value = "";
      afficherJeux(tousLesJeux);
      champRecherche.focus();
    });
    return;
  }

  conteneur.innerHTML = liste.map(function (item, index) {
    const couleur = couleurs[index % couleurs.length];
    const motif = motifs[index % motifs.length];
    const titre = echapper(item.titre);
    const statutAffiche = item.statut.charAt(0).toUpperCase() + item.statut.slice(1);

    return `
      <article class="carte">
        <div class="jaquette jaquette--${couleur} ${motif}" role="img" aria-label="Jaquette de ${titre}">
          <span class="jaquette__plateforme">${echapper(item.plateforme)}</span>
          <span class="jaquette__titre">${titre}</span>
        </div>
        <div class="carte__corps">
          <h3 class="carte__titre"><a class="carte__lien" href="fiche.html?id=${encodeURIComponent(item.id)}">${titre}</a></h3>
          <p class="carte__meta">${echapper(item.plateforme)} · ${echapper(item.genre)} · ${item.dureeEstimee} h</p>
          <div class="carte__pied">
            <span class="badge badge--${classesStatut[item.statut]}">${statutAffiche}</span>
            <span class="carte__voir" aria-hidden="true">Voir →</span>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

// ---------- 1. Chargement (s11) ----------
conteneur.innerHTML = "<p class='etat-chargement'>Chargement des données en cours...</p>";

fetch("../data.json")
  .then(function (reponse) {
    if (!reponse.ok) {
      throw new Error("Erreur de chargement : " + reponse.status);
    }
    return reponse.json();
  })
  .then(function (donnees) {
    if (donnees.length === 0) {
      conteneur.innerHTML = "<p class='etat-vide'>Aucun jeu enregistré pour le moment.</p>";
      return;
    }
    tousLesJeux = donnees;
    afficherJeux(tousLesJeux);
  })
  .catch(function (erreur) {
    console.error("Détail technique :", erreur);
    conteneur.innerHTML = "<p class='etat-erreur'>Impossible de charger les données. Veuillez réessayer ultérieurement.</p>";
  });

// ---------- 2. Recherche en direct (événement input) ----------
const champRecherche = document.getElementById("recherche");
const formRecherche = document.querySelector(".recherche");

// Retourne les jeux dont le titre contient le mot-clé ("" → tous)
function filtrerParTitre() {
  const motCle = champRecherche.value.toLowerCase().trim();
  return tousLesJeux.filter(function (jeu) {
    return jeu.titre.toLowerCase().includes(motCle);
  });
}

champRecherche.addEventListener("input", function () {
  afficherJeux(filtrerParTitre());
});

// Entrée dans le champ ne doit pas recharger la page
formRecherche.addEventListener("submit", function (event) {
  event.preventDefault();
});

// ---------- 3. Formulaire « Ajouter un jeu » (événement submit) ----------
const formulaire = document.getElementById("form-ajout");
const zoneErreurs = document.getElementById("erreurs");
const zoneConfirmation = document.getElementById("confirmation");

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

  champRecherche.value = "";
  afficherJeux(tousLesJeux);

  formulaire.reset();
  zoneErreurs.hidden = true;
  zoneConfirmation.textContent = "« " + titre + " » a été ajouté en tête de ta bibliothèque.";
  zoneConfirmation.hidden = false;
});
