// ===== Éléments de la page =====
const formulaire = document.getElementById("formulaire");
const champ = document.getElementById("champ");
const erreur = document.getElementById("erreur");
const liste = document.getElementById("liste");
const messageVide = document.getElementById("vide");
const compteur = document.getElementById("compteur");
const boutonsFiltres = document.querySelectorAll("[data-filtre]");

// ===== Données =====
const CLE_STOCKAGE = "mes-taches";
let taches = chargerTaches();   // tableau d'objets { id, texte, terminee }
let filtreActuel = "toutes";
let idEnEdition = null;         // tâche en cours de modification
let brouillon = "";             // texte en cours de modification

// ===== Sauvegarde (localStorage) =====
function chargerTaches() {
  try {
    const donnees = JSON.parse(localStorage.getItem(CLE_STOCKAGE));
    return Array.isArray(donnees) ? donnees : [];
  } catch {
    return []; // données illisibles ou stockage bloqué
  }
}

function sauvegarderTaches() {
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(taches));
  } catch {
    erreur.textContent = "Impossible de sauvegarder dans ce navigateur.";
  }
}

// ===== Actions =====
function ajouterTache(texte) {
  const tache = { id: Date.now(), texte: texte, terminee: false };
  taches.push(tache);
  // Si on regarde les terminées, on revient à « Toutes » pour voir l'ajout
  if (filtreActuel === "terminees") filtreActuel = "toutes";
  sauvegarderTaches();
  afficher(tache.id);
}

function supprimerTache(id, element) {
  element.classList.add("sortie");
  // On attend la fin de l'animation avant de retirer la tâche
  setTimeout(() => {
    taches = taches.filter((tache) => tache.id !== id);
    sauvegarderTaches();
    afficher();
  }, 250);
}

function enregistrerModification(tache) {
  const texte = brouillon.trim();
  if (texte === "") {
    erreur.textContent = "Une tâche ne peut pas être vide.";
    return;
  }
  tache.texte = texte;
  sauvegarderTaches();
  terminerEdition();
}

function commencerEdition(tache) {
  idEnEdition = tache.id;
  brouillon = tache.texte;
  erreur.textContent = "";
  afficher();
  liste.querySelector(".edition input").focus();
}

function terminerEdition() {
  idEnEdition = null;
  erreur.textContent = "";
  afficher();
}

// ===== Affichage =====
function creerBouton(texte, classe, action, description) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = texte;
  bouton.className = classe;
  if (description) {
    bouton.setAttribute("aria-label", description);
    bouton.title = description;
  }
  bouton.addEventListener("click", action);
  return bouton;
}

function creerElementTache(tache) {
  const element = document.createElement("li");
  element.className = tache.terminee ? "tache terminee" : "tache";

  // Mode modification : champ + Enregistrer / Annuler
  if (tache.id === idEnEdition) {
    element.classList.add("edition");
    const saisie = document.createElement("input");
    saisie.type = "text";
    saisie.value = brouillon;
    saisie.setAttribute("aria-label", "Modifier la tâche");
    saisie.addEventListener("input", () => (brouillon = saisie.value));
    saisie.addEventListener("keydown", (e) => {
      if (e.key === "Enter") enregistrerModification(tache);
      if (e.key === "Escape") terminerEdition();
    });
    element.append(
      saisie,
      creerBouton("Enregistrer", "principal", () => enregistrerModification(tache)),
      creerBouton("Annuler", "", terminerEdition)
    );
    return element;
  }

  // Mode normal
  const caseACocher = document.createElement("input");
  caseACocher.type = "checkbox";
  caseACocher.checked = tache.terminee;
  caseACocher.setAttribute("aria-label", "Terminée : " + tache.texte);
  caseACocher.addEventListener("change", () => {
    tache.terminee = caseACocher.checked;
    sauvegarderTaches();
    afficher();
  });

  const texte = document.createElement("span");
  texte.className = "texte";
  texte.textContent = tache.texte; // textContent évite l'injection de HTML

  element.append(
    caseACocher,
    texte,
    creerBouton("✎", "modifier", () => commencerEdition(tache), "Modifier"),
    creerBouton("✕", "supprimer", () => supprimerTache(tache.id, element), "Supprimer")
  );
  return element;
}

// Redessine la liste, le compteur et les filtres
function afficher(idNouveau) {
  const visibles = taches.filter((tache) => {
    if (filtreActuel === "actives") return !tache.terminee;
    if (filtreActuel === "terminees") return tache.terminee;
    return true;
  });

  liste.innerHTML = "";
  visibles.forEach((tache) => {
    const element = creerElementTache(tache);
    if (tache.id === idNouveau) element.classList.add("entree");
    liste.append(element);
  });

  const restantes = taches.filter((tache) => !tache.terminee).length;
  compteur.textContent = restantes + (restantes > 1 ? " tâches restantes" : " tâche restante");

  const messages = {
    toutes: "Votre liste est libre. Ajoutez votre première tâche ! 🌿",
    actives: "Rien en attente, bravo ! 🎉",
    terminees: "Aucune tâche terminée pour le moment."
  };
  messageVide.textContent = visibles.length === 0 ? messages[filtreActuel] : "";

  boutonsFiltres.forEach((bouton) => {
    const actif = bouton.dataset.filtre === filtreActuel;
    bouton.classList.toggle("actif", actif);
    bouton.setAttribute("aria-pressed", actif);
  });
}

// ===== Événements =====
formulaire.addEventListener("submit", (e) => {
  e.preventDefault(); // empêche le rechargement de la page
  const texte = champ.value.trim();
  if (texte === "") {
    erreur.textContent = "Écrivez une tâche avant de l'ajouter.";
    return;
  }
  erreur.textContent = "";
  ajouterTache(texte);
  champ.value = "";
  champ.focus();
});

champ.addEventListener("input", () => (erreur.textContent = ""));

boutonsFiltres.forEach((bouton) => {
  bouton.addEventListener("click", () => {
    filtreActuel = bouton.dataset.filtre;
    afficher();
  });
});

afficher(); // premier affichage au chargement