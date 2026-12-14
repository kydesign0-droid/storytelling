gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);


/* MENU BURGER*/
const boutonMenu = document.getElementById("menuBouton");
const menu = document.getElementById("menu");
const liensMenu = menu.querySelectorAll("a");

let menuOuvert = false;
const tlMenu = gsap.timeline();

gsap.set(".croix rect", { scale: 0, transformOrigin: "50% 50%" });
gsap.set(".barre", { transformOrigin: "100% 50%" });

function ouvrirMenu() {
  tlMenu
    .set(menu, { visibility: "visible", pointerEvents: "auto" })
    .fromTo(".menu-fond", { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" }, 0)
    // les panneaux glissent depuis la droite, en cascade
    .fromTo(
      ".menu-panneau",
      { x: "101%", y: 0, rotation: 0 },
      { x: "0%", duration: 0.6, ease: "back.out", stagger: 0.2 },
      0
    )
    .fromTo(
      ".menu-item",
      { opacity: 0, x: -20 },
      { opacity: 1, x: 0, duration: 1.2, ease: "expo.out", stagger: 0.03 },
      0.1
    )
    .to(".barre", { scaleX: 0, duration: 0.2, ease: "steps(4)", stagger: 0.05 }, 0.06)
    .to(".croix rect", { scale: 1, duration: 0.25, ease: "steps(3)", stagger: { each: 0.03, from: "center" } }, 0.2)
    .fromTo(".menu-pied", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out" }, 0.4);
}

function fermerMenu() {
  tlMenu
    .to(".croix rect", { scale: 0, duration: 0.15, ease: "steps(3)", stagger: { each: 0.02, from: "edges" } })
    .to(".barre", { scaleX: 1, duration: 0.2, ease: "steps(4)", stagger: 0.05 }, "<0.1")
    .to(
      ".menu-panneau",
      {
        y: "160vh",
        rotation: "random(-15, 15)",
        duration: 1,
        ease: "power3.in",
        stagger: { from: "end", each: 0.02 },
      },
      "<"
    )
    .to(".menu-fond", { opacity: 0, duration: 0.3, ease: "power2.in" }, "<0.1")
    .set(menu, { visibility: "hidden", pointerEvents: "none" });
}

function basculerMenu() {
  menuOuvert = !menuOuvert;
  boutonMenu.setAttribute("aria-expanded", menuOuvert);
  boutonMenu.setAttribute("aria-label", menuOuvert ? "Fermer le menu" : "Ouvrir le menu");
  menu.setAttribute("aria-hidden", !menuOuvert);
  liensMenu.forEach((l) => l.setAttribute("tabindex", menuOuvert ? "0" : "-1"));

  tlMenu.clear();
  if (menuOuvert) ouvrirMenu();
  else fermerMenu();
  tlMenu.restart(); 
}

liensMenu.forEach((l) => l.setAttribute("tabindex", "-1"));
boutonMenu.addEventListener("click", basculerMenu);
document.querySelector(".menu-fond").addEventListener("click", () => {
  if (menuOuvert) basculerMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuOuvert) {
    basculerMenu();
    boutonMenu.focus();
  }
});

menu.querySelectorAll("a[href^='#']").forEach((lien) => {
  lien.addEventListener("click", (e) => {
    e.preventDefault();
    allerA(lien.getAttribute("href"));
    if (menuOuvert) basculerMenu();
  });
});


/* TEXT SCRAMBLE*/
// "1963 · Sketchpad" → "Sketchpad, 1963" (comme dans la maquette)
function nomEtAnnee(dataNom) {
  const [annee, ...reste] = dataNom.split("·");
  return reste.length ? `${reste.join("·").trim()}, ${annee.trim()}` : dataNom;
}

function scramble(el, texte, duree = 1) {
  gsap.to(el, {
    duration: duree,
    ease: "power2.inOut",
    overwrite: "auto",
    scrambleText: {
      text: texte,
      chars: "upperAndLowerCase",
      revealDelay: 0.2,
      tweenLength: true,
    },
  });
}

const titre = document.querySelector(".section-couverture h1");
scramble(titre, titre.textContent, 4.2);

document.querySelectorAll(".section-auteur h2").forEach((el) => {
  ScrollTrigger.create({
    trigger: el,
    start: "top 80%",
    once: true,
    onEnter: () => scramble(el, el.textContent, 1.2),
  });
});


/* APPARITION DES CARDES*/
gsap.utils.toArray(".anim").forEach((el) => {
  gsap.from(el, {
    y: 30,
    autoAlpha: 0,
    duration: 0.8,
    ease: "power2.out",
    scrollTrigger: { trigger: el, start: "top 85%" },
  });
});

const LETTRE = /[\p{L}\p{N}]/u;

function scrambleBloc(el) {
  // tous les morceaux de texte du bloc, avec leur contenu d’origine
  const morceaux = [];
  const parcours = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (parcours.nextNode()) {
    morceaux.push({ noeud: parcours.currentNode, texte: parcours.currentNode.data });
  }

  const lettres = morceaux.flatMap((m) => Array.from(m.texte)).filter((c) => LETTRE.test(c)).join("");
  const modele = document.createElement("span");
  modele.textContent = lettres;

  el.style.height = el.getBoundingClientRect().height + "px";

  gsap.to(modele, {
    duration: 4.2,
    ease: "power2.inOut",
    scrambleText: {
      text: lettres,
      chars: "upperAndLowerCase",
      revealDelay: 0.2,
      tweenLength: true,
    },
    onUpdate: () => {
      const melange = Array.from(modele.textContent);
      let k = 0;
      morceaux.forEach(({ noeud, texte }) => {
        noeud.data = Array.from(texte, (c) => {
          if (!LETTRE.test(c)) return c;
          const m = melange[k++] || c;
          // même casse que l’original : les lignes gardent à peu près leur largeur
          return c === c.toLowerCase() ? m.toLowerCase() : m.toUpperCase();
        }).join("");
      });
    },
    onComplete: () => {
      morceaux.forEach(({ noeud, texte }) => (noeud.data = texte));
      el.style.height = "";
    },
  });
}

document.querySelectorAll(`
  .section-introduction p,
  .section-entree blockquote, .section-entree p, .section-entree li,
  .section-fin h2, .section-fin p, .section-fin .article, .section-fin button, .section-fin .bouton
`).forEach((el) => {
  const bloc = el.closest(".anim");   
  ScrollTrigger.create({
    trigger: bloc || el,
    start: bloc ? "top 85%" : "top bottom-=40",   
    once: true,
    onEnter: () => scrambleBloc(el),
  });
});

const cartes = gsap.utils.toArray(".carte");
const NOMS = ["60-70", "80", "90", "2000", "2010"];
const declencheurs = [];

cartes.forEach((carte, i) => {
  carte.style.zIndex = i + 1;
  const periode = carte.querySelector(".periode");
  const textePeriode = periode.textContent;  

  const st = ScrollTrigger.create({
    trigger: carte,
    // carte plus haute que l’écran : elle défile jusqu’en bas (bouton visible)
    // avant de s’arrêter et d’être recouverte par la suivante
    start: () => (carte.offsetHeight > window.innerHeight ? "bottom bottom" : "top top"),
    invalidateOnRefresh: true,
    pin: i < cartes.length - 1,  
    pinSpacing: false,
    onEnter: () => scramble(periode, textePeriode, 0.8),
  });
  declencheurs.push(st);

  if (i < cartes.length - 1) {
    gsap.to(carte.querySelector(".carte-voile"), {
      opacity: 0.45,
      ease: "none",
      scrollTrigger: {
        trigger: cartes[i + 1],
        start: "top bottom",
        end: "top top",
        scrub: true,
      },
    });
  }

  const nav = carte.querySelector(".onglets");
  NOMS.forEach((nom, k) => {
    const b = document.createElement("button");
    b.className = "onglet";
    b.textContent = nom;
    b.style.left = 14 + k * 56 + "px";
    if (k === i) b.classList.add("active");
    else if (k < i) b.classList.add("vu");
    else b.classList.add("avenir", "avenir-" + Math.min(k - i, 4));
    b.style.zIndex = 5 - Math.abs(k - i);
    b.addEventListener("click", () => allerA("#" + cartes[k].id));
    nav.appendChild(b);
  });

  /*carrousel horizontal*/
  const piste = carte.querySelector(".piste");
  const figures = piste.querySelectorAll("figure");
  const points = carte.querySelector(".points");
  const nom = carte.querySelector(".nom");
  const compteur = carte.querySelector(".compteur");
  const total = String(figures.length).padStart(2, "0");
  let courant = 0;

  figures.forEach((_, k) => {
    const p = document.createElement("span");
    if (k === 0) p.classList.add("actif");
    points.appendChild(p);
  });

  function majCarrousel() {
    const index = Math.round(piste.scrollLeft / piste.clientWidth);
    if (index === courant) return;
    courant = index;
    points.querySelectorAll("span").forEach((p, k) => p.classList.toggle("actif", k === index));
    compteur.textContent = String(index + 1).padStart(2, "0") + " / " + total;
    scramble(nom, nomEtAnnee(figures[index].dataset.nom), 0.6);
  }
  piste.addEventListener("scroll", majCarrousel);

  carte.querySelector(".fleche-gauche").addEventListener("click", () =>
    piste.scrollBy({ left: -piste.clientWidth, behavior: "smooth" }));
  carte.querySelector(".fleche-droite").addEventListener("click", () =>
    piste.scrollBy({ left: piste.clientWidth, behavior: "smooth" }));
});


/* NAVIGATION */
function allerA(selecteur) {
  const cible = document.querySelector(selecteur);
  if (!cible) return;
  const i = cartes.indexOf(cible);
  const y = i >= 0 ? declencheurs[i].start : cible.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: y, behavior: "smooth" });
}

document.querySelectorAll(".section-fin a[href^='#']").forEach((lien) => {
  lien.addEventListener("click", (e) => {
    e.preventDefault();
    allerA(lien.getAttribute("href"));
  });
});

/* =========================================================
   ÉCRANS AJOUTÉS (maquette Figma)
   1. Zoom : photo originale (bouton ⤢ de chaque carte)
   2. Liste des souvenirs (« Tout lire → », menu « Tous les souvenirs »)
   3. Saisie d’un souvenir (« + Ajouter mon souvenir »)
   Fichier séparé, chargé après script.js : script.js n’est pas modifié.
   ========================================================= */
(() => {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const D = (s) => (reduit ? 0 : s);   // durée d’animation (0 si mouvement réduit)

  /* ---------- Descriptions des interfaces (mêmes textes que dans Figma) ---------- */
  const DESCRIPTIONS = {
    "Sketchpad": "Ivan Sutherland, MIT : le premier logiciel de dessin interactif, au crayon optique sur l’écran.",
    "Teletext": "BBC : des pages d’infos textuelles diffusées avec le signal TV, consultées à la télécommande.",
    "Xerox Alto": "Xerox PARC : premier ordinateur pensé pour l’interface graphique, avec souris et fenêtres.",
    "Xerox Star": "Xerox : première machine commerciale avec bureau virtuel, icônes et dossiers.",
    "Grid Compass": "GRiD Systems : l’un des premiers portables à clapet, embarqué jusque dans la navette spatiale.",
    "Apple Lisa": "Apple : ordinateur à interface graphique et souris, ancêtre direct du Macintosh.",
    "Apple «Classic» Mac OS": "Le système d’Apple : barre de menus, corbeille et fenêtres pilotées à la souris.",
    "Apple Macintosh": "Apple : l’ordinateur grand public qui popularise la souris et l’interface graphique.",
    "NoteCards": "Xerox PARC : un système d’hypertexte fait de fiches reliées entre elles.",
    "Microsoft Windows": "Microsoft : Windows 1.0, des fenêtres juxtaposées posées sur MS-DOS.",
    "Amiga Workbench": "Commodore : le bureau de l’Amiga, multitâche et en couleurs.",
    "Canon Cat": "Jef Raskin : une machine dédiée au texte, sans souris, pilotée au clavier.",
    "HyperCard": "Apple, Bill Atkinson : des piles de cartes interactives à programmer soi-même.",
    "NeXTstep": "NeXT : le système de Steve Jobs, sur lequel naîtra le premier navigateur web.",
    "Photoshop 1.0": "Adobe : le logiciel de retouche d’image, d’abord sur Macintosh.",
    "WorldWideWeb": "Tim Berners-Lee, CERN : le premier navigateur web, qui sert aussi à éditer les pages.",
    "Mac OS (System 7)": "Apple : couleurs, multitâche et alias pour le système du Macintosh.",
    "Mosaic": "NCSA : le navigateur qui affiche images et texte sur la même page.",
    "Newton": "Apple : un assistant personnel à stylet, avec reconnaissance d’écriture.",
    "Magic Link PDA": "Sony : un assistant personnel sous Magic Cap, le système de General Magic.",
    "Forget-me-not": "Rank Xerox EuroPARC : un appareil portable qui enregistre le quotidien pour aider la mémoire.",
    "La presse investit le web": "Les journaux ouvrent leurs premiers sites et mettent l’actualité en ligne.",
    "Windows 95": "Microsoft : arrivée du menu Démarrer et de la barre des tâches.",
    "Yahoo!": "Un annuaire du web classé par thèmes, avant l’ère des moteurs de recherche.",
    "Palm OS": "Palm : un agenda de poche, avec l’écriture Graffiti au stylet.",
    "Le Monde": "Le quotidien français arrive sur le web avec lemonde.fr.",
    "Macromedia Flash 1.0 (FutureSplash)": "Macromedia rachète FutureSplash : des animations vectorielles pour le web.",
    "Mac OS X": "Apple : l’interface Aqua, ses boutons translucides et le Dock.",
    "iTunes": "Apple : un logiciel pour ranger et écouter sa musique numérique.",
    "Second Life": "Linden Lab : un monde virtuel en 3D peuplé d’avatars.",
    "YouTube": "Une plateforme où chacun peut publier et partager ses vidéos.",
    "Netvibes": "Une page d’accueil personnalisable, créée en France par Tariq Krim.",
    "OLPC, Pentagram": "One Laptop per Child : un portable pour les enfants, à l’interface conçue avec Pentagram.",
    "Amazon Kindle": "Amazon : une liseuse à encre électronique.",
    "Apple iPhone": "Apple : un smartphone à écran multitouch, sans clavier physique.",
    "Android 1.0": "Google : le système mobile ouvert, lancé sur le T-Mobile G1.",
    "Microsoft Surface": "Microsoft : une table tactile qui réagit aux doigts et aux objets posés dessus.",
    "Apple iPad": "Apple : une tablette tactile, entre smartphone et ordinateur.",
    "Microsoft Kinect": "Microsoft : une caméra pour Xbox 360 qui se pilote avec les gestes du corps.",
    "Google TV": "Google : le web et les applis sur l’écran de télévision.",
    "Windows Phone 7": "Microsoft : l’interface Metro, faite de tuiles et de typographie.",
    "Windows 8": "Microsoft : l’écran d’accueil à tuiles arrive sur l’ordinateur.",
    "Google Glass": "Google : des lunettes avec un petit écran devant l’œil.",
    "Apple Watch": "Apple : une montre connectée pilotée par la couronne digitale.",
  };

  /* Souvenirs d’exemple (comme dans la maquette) */
  const SOUVENIRS_EXEMPLE = [
    { qui: "Léa M.", role: "Étudiante en design", date: "il y a 2 j", avatar: "", texte: "« J’ai découvert Sketchpad en cours : un crayon optique dès 1963 ! »" },
    { qui: "Bernard K.", role: "Ingénieur retraité", date: "il y a 1 sem.", avatar: "orange", texte: "« Mon père a vu une démo de Sketchpad au MIT. Voici une photo de l’époque. »", photo: "images/couleur/1963-sketchpad.png" },
    { qui: "Inès T.", role: "UX designer", date: "il y a 3 sem.", avatar: "rouge", texte: "« Le crayon lumineux est l’ancêtre direct du stylet. »" },
  ];

  const CROIX = '<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="2" width="4" height="4"/><rect x="6" y="6" width="4" height="4"/><rect x="10" y="10" width="4" height="4"/><rect x="14" y="14" width="4" height="4"/><rect x="18" y="18" width="4" height="4"/><rect x="18" y="2" width="4" height="4"/><rect x="14" y="6" width="4" height="4"/><rect x="6" y="14" width="4" height="4"/><rect x="2" y="18" width="4" height="4"/></svg>';

  /* ---------- Outils ---------- */
  const decouper = (dataNom) => {              // "1963 · Sketchpad" → { annee, nom }
    const [annee, ...reste] = dataNom.split("·");
    return { annee: annee.trim(), nom: reste.join("·").trim() };
  };
  const titreDe = (dataNom) => { const { annee, nom } = decouper(dataNom); return `${nom}, ${annee}`; };
  const pad = (n) => String(n).padStart(2, "0");

  let ouverts = 0;                              // bloque le défilement de la page sous les écrans
  function verrouiller(oui) {
    ouverts = Math.max(0, ouverts + (oui ? 1 : -1));
    document.documentElement.style.overflow = ouverts ? "hidden" : "";
  }
  function brouiller(el, texte, duree = 0.6) {  // même effet que script.js
    if (reduit || !window.ScrambleTextPlugin) { el.textContent = texte; return; }
    gsap.to(el, { duration: duree, ease: "power2.inOut", overwrite: "auto",
      scrambleText: { text: texte, chars: "upperAndLowerCase", revealDelay: 0.1, tweenLength: true } });
  }

  /* ---------- Création des écrans dans la page ---------- */
  document.body.insertAdjacentHTML("beforeend", `
    <div class="ecran-sup photo-zoom" id="photoZoom" role="dialog" aria-modal="true" aria-label="Photo originale" aria-hidden="true">
      <div class="ecran-sup-voile"></div>
      <div class="pz-contenu">
        <div class="pz-tete">
          <div><p class="pz-titre"></p><p class="pz-sous-titre">Photo originale</p></div>
          <button class="pz-fermer" aria-label="Fermer">${CROIX}</button>
        </div>
        <div class="pz-photo"><img alt=""></div>
        <div class="pz-nav">
          <button class="pz-fleche pz-prec" aria-label="Photo précédente">‹</button>
          <p class="pz-compteur"></p>
          <button class="pz-fleche pz-suiv" aria-label="Photo suivante">›</button>
        </div>
        <p class="pz-description"></p>
        <button class="bouton pz-ajouter">+ Ajouter mon souvenir</button>
      </div>
    </div>

    <div class="ecran-sup feuille" id="feuilleSouvenirs" role="dialog" aria-modal="true" aria-label="Souvenirs" aria-hidden="true">
      <div class="ecran-sup-voile"></div>
      <div class="fs-panneau">
        <div class="fs-poignee"></div>
        <div class="fs-tete">
          <div><p class="fs-titre">Souvenirs</p><p class="fs-sous-titre"></p></div>
          <button class="fs-fermer" aria-label="Fermer">${CROIX}</button>
        </div>
        <div class="fs-filtres">
          <button class="fs-filtre actif" data-filtre="tous">Tous</button>
          <button class="fs-filtre" data-filtre="photo">Avec photo</button>
        </div>
        <div class="fs-liste"></div>
        <div class="fs-barre"><button class="bouton fs-partager">+ Partager un souvenir</button></div>
      </div>
    </div>

    <div class="ecran-sup feuille" id="feuilleSaisie" role="dialog" aria-modal="true" aria-label="Votre souvenir" aria-hidden="true">
      <div class="ecran-sup-voile"></div>
      <div class="fs-panneau">
        <div class="fs-poignee"></div>
        <div class="fs-tete">
          <div><p class="fs-titre">Votre souvenir</p><p class="fs-sous-titre"></p></div>
          <button class="fs-fermer" aria-label="Fermer">${CROIX}</button>
        </div>
        <form class="fs-saisie" novalidate>
          <p class="fs-label">Vous êtes :</p>
          <div class="fs-roles" role="group" aria-label="Vous êtes">
            <button type="button" class="fs-role" aria-pressed="true">Étudiant·e</button>
            <button type="button" class="fs-role" aria-pressed="false">Designer</button>
            <button type="button" class="fs-role" aria-pressed="false">Autre</button>
          </div>
          <div class="fs-champ">
            <textarea maxlength="500" placeholder="Écrivez votre souvenir…" aria-label="Votre souvenir"></textarea>
            <span class="fs-compteur">0 / 500</span>
          </div>
          <div class="fs-photos">
            <label class="fs-photo-ajout"><b>+</b>photo<input type="file" accept="image/jpeg,image/png" hidden multiple></label>
            <span class="fs-photo-info">jpg, png · 3 max</span>
          </div>
          <button type="submit" class="fs-envoyer">Envoyer</button>
        </form>
      </div>
    </div>

    <div class="toast" role="status" aria-live="polite"></div>
  `);

  /* =========================================================
     Contexte : la carte / l’interface d’où l’on vient
     ========================================================= */
  let contexte = { carte: null, index: 0 };
  function contexteDe(el) {
    const carte = el.closest(".carte") || contexte.carte || document.querySelector(".carte");
    const piste = carte.querySelector(".piste");
    const index = Math.round(piste.scrollLeft / Math.max(1, piste.clientWidth));
    return { carte, index };
  }
  const figuresDe = (carte) => [...carte.querySelectorAll(".piste figure")];

  /* =========================================================
     1. ZOOM : photo originale
     ========================================================= */
  const pz = document.getElementById("photoZoom");
  const pzVoile = pz.querySelector(".ecran-sup-voile");
  const pzContenu = pz.querySelector(".pz-contenu");
  const pzPhoto = pz.querySelector(".pz-photo");
  const pzImg = pzPhoto.querySelector("img");
  const pzTitre = pz.querySelector(".pz-titre");
  const pzCompteur = pz.querySelector(".pz-compteur");
  const pzDescription = pz.querySelector(".pz-description");
  let pzIndex = 0, pzCarte = null, pzBouton = null;

  function remplirZoom(i, sens = 0) {
    const figures = figuresDe(pzCarte);
    pzIndex = (i + figures.length) % figures.length;
    const fig = figures[pzIndex];
    const { nom } = decouper(fig.dataset.nom);
    const src = fig.querySelector("img").getAttribute("src").replace("/pixel/", "/couleur/");
    pzCompteur.textContent = `${pad(pzIndex + 1)} / ${pad(figures.length)}`;
    brouiller(pzTitre, titreDe(fig.dataset.nom), sens ? 0.6 : 0.8);

    if (!sens) {
      pzImg.src = src; pzImg.alt = titreDe(fig.dataset.nom);
      pzDescription.textContent = DESCRIPTIONS[nom] || "";
      return;
    }
    // la photo sort d’un côté et la suivante entre de l’autre
    gsap.timeline()
      .to([pzImg, pzDescription], { x: -40 * sens, autoAlpha: 0, duration: D(0.18), ease: "power2.in" })
      .add(() => { pzImg.src = src; pzImg.alt = titreDe(fig.dataset.nom); pzDescription.textContent = DESCRIPTIONS[nom] || ""; })
      .fromTo([pzImg, pzDescription], { x: 40 * sens, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: D(0.3), ease: "power3.out", stagger: 0.05 });
  }

  function ouvrirZoom(bouton) {
    const c = contexteDe(bouton);
    pzCarte = c.carte; pzBouton = bouton;
    remplirZoom(c.index);
    pz.classList.add("ouvert"); pz.setAttribute("aria-hidden", "false"); verrouiller(true);

    // la photo s’agrandit depuis le bouton ⤢
    const r = bouton.getBoundingClientRect(), p = pzPhoto.getBoundingClientRect();
    gsap.timeline()
      .fromTo(pzVoile, { opacity: 0 }, { opacity: 1, duration: D(0.3), ease: "power2.out" }, 0)
      .fromTo(pzPhoto,
        { x: r.left + r.width / 2 - (p.left + p.width / 2), y: r.top + r.height / 2 - (p.top + p.height / 2), scale: 0.12, autoAlpha: 0 },
        { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: D(0.5), ease: "expo.out" }, 0)
      .fromTo(pzContenu.querySelectorAll(".pz-tete, .pz-nav, .pz-description, .pz-ajouter"),
        { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: D(0.4), ease: "power3.out", stagger: 0.05 }, 0.15);
    pz.querySelector(".pz-fermer").focus({ preventScroll: true });
  }

  function fermerZoom() {
    if (!pz.classList.contains("ouvert")) return;
    // la carte reste synchronisée avec la dernière photo regardée
    const piste = pzCarte.querySelector(".piste");
    piste.scrollTo({ left: pzIndex * piste.clientWidth, behavior: "auto" });
    const r = pzBouton.getBoundingClientRect(), p = pzPhoto.getBoundingClientRect();
    gsap.timeline({ onComplete: () => { pz.classList.remove("ouvert"); pz.setAttribute("aria-hidden", "true"); verrouiller(false); pzBouton.focus({ preventScroll: true }); } })
      .to(pzContenu.querySelectorAll(".pz-tete, .pz-nav, .pz-description, .pz-ajouter"), { autoAlpha: 0, duration: D(0.15) }, 0)
      .to(pzPhoto, { x: r.left + r.width / 2 - (p.left + p.width / 2), y: r.top + r.height / 2 - (p.top + p.height / 2), scale: 0.12, autoAlpha: 0, duration: D(0.35), ease: "power3.in" }, 0)
      .to(pzVoile, { opacity: 0, duration: D(0.25) }, 0.1);
  }

  document.querySelectorAll(".carte .zoom").forEach((b) => b.addEventListener("click", () => ouvrirZoom(b)));
  pz.querySelector(".pz-fermer").addEventListener("click", fermerZoom);
  pz.querySelector(".pz-prec").addEventListener("click", () => remplirZoom(pzIndex - 1, -1));
  pz.querySelector(".pz-suiv").addEventListener("click", () => remplirZoom(pzIndex + 1, 1));
  pz.querySelector(".pz-ajouter").addEventListener("click", () => ouvrirSaisie(pzCarte, pzIndex));

  // glisser la photo à gauche / à droite
  let departX = null;
  pzPhoto.addEventListener("pointerdown", (e) => { departX = e.clientX; });
  pzPhoto.addEventListener("pointerup", (e) => {
    if (departX === null) return;
    const dx = e.clientX - departX; departX = null;
    if (Math.abs(dx) > 40) remplirZoom(pzIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  pzPhoto.addEventListener("pointercancel", () => { departX = null; });

  /* =========================================================
     2 & 3. Feuilles qui montent du bas
     ========================================================= */
  function ouvrirFeuille(f) {
    f.classList.add("ouvert"); f.setAttribute("aria-hidden", "false"); verrouiller(true);
    gsap.timeline()
      .fromTo(f.querySelector(".ecran-sup-voile"), { opacity: 0 }, { opacity: 1, duration: D(0.3) }, 0)
      .fromTo(f.querySelector(".fs-panneau"), { yPercent: 100 }, { yPercent: 0, duration: D(0.45), ease: "power3.out" }, 0)
      .fromTo(f.querySelectorAll(".fs-tete, .fs-filtres, .fs-souvenir, .fs-saisie > *"),
        { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: D(0.35), ease: "power2.out", stagger: 0.03 }, 0.15);
  }
  function fermerFeuille(f, ensuite) {
    if (!f.classList.contains("ouvert")) { ensuite && ensuite(); return; }
    gsap.timeline({ onComplete: () => { f.classList.remove("ouvert"); f.setAttribute("aria-hidden", "true"); verrouiller(false); ensuite && ensuite(); } })
      .to(f.querySelector(".fs-panneau"), { yPercent: 100, duration: D(0.35), ease: "power3.in" }, 0)
      .to(f.querySelector(".ecran-sup-voile"), { opacity: 0, duration: D(0.25) }, 0.1);
  }
  gsap.set(".fs-panneau", { yPercent: 100 });
  document.querySelectorAll(".feuille").forEach((f) => {
    f.querySelector(".fs-fermer").addEventListener("click", () => fermerFeuille(f));
    f.querySelector(".ecran-sup-voile").addEventListener("click", () => fermerFeuille(f));
  });

  /* ---------- 2. Liste des souvenirs ---------- */
  const fsSouv = document.getElementById("feuilleSouvenirs");
  const fsListe = fsSouv.querySelector(".fs-liste");
  const ajoutes = [];                            // souvenirs ajoutés pendant la visite
  let filtre = "tous";

  function carteSouvenir(s) {
    return `<article class="fs-souvenir">
      <div class="fs-avatar ${s.avatar || ""}"></div>
      <div><p class="fs-qui">${s.qui}</p><p class="fs-role-date">${s.role} · ${s.date}</p></div>
      <p class="fs-texte">${s.texte}</p>
      ${s.photo ? `<img src="${s.photo}" alt="Photo jointe au souvenir">` : ""}
    </article>`;
  }
  function remplirSouvenirs() {
    let liste = [...ajoutes];
    // le souvenir affiché sur la carte d’origine passe en premier
    if (contexte.carte) {
      const cit = contexte.carte.querySelector(".souvenirs-citation")?.textContent.trim();
      const aut = contexte.carte.querySelector(".souvenirs-auteur")?.textContent.trim();
      if (cit && aut) {
        const [qui, ...role] = aut.split(",");
        liste.push({ qui: qui.trim(), role: (role.join(",").trim() || "Visiteur"), date: "récemment", texte: cit });
      }
    }
    // les souvenirs d’exemple de la maquette parlent de Sketchpad : seulement pour les années 60-70
    if (!contexte.carte || contexte.carte.id === "dec-6070")
      liste = liste.concat(SOUVENIRS_EXEMPLE.filter((s) => !liste.some((l) => l.texte === s.texte)));
    if (filtre === "photo") liste = liste.filter((s) => s.photo);
    fsListe.innerHTML = liste.length ? liste.map(carteSouvenir).join("") : `<p class="fs-vide">${filtre === "photo" ? "Aucun souvenir avec photo pour l’instant." : "Soyez le premier à partager un souvenir."}</p>`;
  }
  function ouvrirSouvenirs(depuis) {
    if (depuis) contexte = contexteDe(depuis);
    const carte = contexte.carte || document.querySelector(".carte");
    const fig = figuresDe(carte)[contexte.index] || figuresDe(carte)[0];
    const nb = (carte.querySelector(".souvenirs-titre")?.textContent.match(/\((\d+)\)/) || [])[1];
    fsSouv.querySelector(".fs-sous-titre").textContent =
      `${titreDe(fig.dataset.nom)}${nb ? " — " + (Number(nb) + ajoutes.length) + ((Number(nb) + ajoutes.length) > 1 ? " témoignages" : " témoignage") : ""}`;
    remplirSouvenirs();
    ouvrirFeuille(fsSouv);
  }
  fsSouv.querySelectorAll(".fs-filtre").forEach((b) => b.addEventListener("click", () => {
    filtre = b.dataset.filtre;
    fsSouv.querySelectorAll(".fs-filtre").forEach((x) => x.classList.toggle("actif", x === b));
    remplirSouvenirs();
    gsap.fromTo(fsListe.children, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: D(0.3), stagger: 0.03 });
  }));
  fsSouv.querySelector(".fs-partager").addEventListener("click", () =>
    fermerFeuille(fsSouv, () => ouvrirSaisie(contexte.carte, contexte.index)));

  document.querySelectorAll(".souvenirs-titre a").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault(); ouvrirSouvenirs(a);
  }));

  /* ---------- 3. Saisie d’un souvenir ---------- */
  const fsSaisie = document.getElementById("feuilleSaisie");
  const form = fsSaisie.querySelector("form");
  const champ = fsSaisie.querySelector(".fs-champ");
  const zone = champ.querySelector("textarea");
  const compteur = fsSaisie.querySelector(".fs-compteur");
  const envoyer = fsSaisie.querySelector(".fs-envoyer");
  const photos = fsSaisie.querySelector(".fs-photos");
  const ajoutPhoto = photos.querySelector(".fs-photo-ajout");
  const input = photos.querySelector("input");
  let fichiers = [];

  function ouvrirSaisie(carte, index) {
    if (carte) contexte = { carte, index: index ?? 0 };
    const c = contexte.carte || document.querySelector(".carte");
    const fig = figuresDe(c)[contexte.index] || figuresDe(c)[0];
    fsSaisie.querySelector(".fs-sous-titre").textContent = `Sur ${titreDe(fig.dataset.nom)}`;
    // si le zoom est ouvert, on le ferme d’abord
    if (pz.classList.contains("ouvert")) { fermerZoom(); setTimeout(() => ouvrirFeuille(fsSaisie), reduit ? 0 : 380); }
    else ouvrirFeuille(fsSaisie);
  }

  // choix du rôle : un seul à la fois, petit rebond
  fsSaisie.querySelectorAll(".fs-role").forEach((b) => b.addEventListener("click", () => {
    fsSaisie.querySelectorAll(".fs-role").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    gsap.fromTo(b, { scale: 0.94 }, { scale: 1, duration: D(0.25), ease: "back.out(3)" });
  }));

  // champ : vide → actif (contour orange) → rempli (compteur)
  const majChamp = () => {
    const n = zone.value.length;
    compteur.textContent = `${n} / 500`;
  };
  zone.addEventListener("focus", () => champ.classList.add("actif"));
  zone.addEventListener("blur", () => champ.classList.remove("actif"));
  zone.addEventListener("input", majChamp);

  // photos jointes (aperçu local, 3 max)
  function dessinerPhotos() {
    photos.querySelectorAll(".fs-vignette").forEach((v) => v.remove());
    fichiers.forEach((f, i) => {
      const v = document.createElement("div"); v.className = "fs-vignette";
      v.innerHTML = `<img src="${f.url}" alt="Photo jointe ${i + 1}"><button type="button" aria-label="Supprimer la photo">×</button>`;
      v.querySelector("button").addEventListener("click", () => { URL.revokeObjectURL(f.url); fichiers.splice(i, 1); dessinerPhotos(); });
      photos.insertBefore(v, ajoutPhoto);
    });
    ajoutPhoto.style.display = fichiers.length >= 3 ? "none" : "";
  }
  input.addEventListener("change", () => {
    [...input.files].slice(0, 3 - fichiers.length).forEach((f) => fichiers.push({ url: URL.createObjectURL(f) }));
    input.value = ""; dessinerPhotos();
    gsap.fromTo(photos.querySelectorAll(".fs-vignette"), { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: D(0.3), ease: "back.out(2)", stagger: 0.05 });
  });

  // envoi : le souvenir s’ajoute à la liste (pendant la visite)
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    // bouton toujours actif : si le texte est vide, on le signale au lieu d’envoyer
    if (zone.value.trim().length === 0) {
      champ.classList.add("actif"); zone.focus();
      gsap.fromTo(champ, { x: -6 }, { x: 0, duration: D(0.4), ease: "elastic.out(1, 0.3)" });
      afficherToast("Écrivez d’abord votre souvenir.");
      return;
    }
    const role = fsSaisie.querySelector('.fs-role[aria-pressed="true"]').textContent;
    ajoutes.unshift({ qui: "Vous", role, date: "à l’instant", avatar: "orange", texte: `« ${zone.value.trim()} »`, photo: fichiers[0]?.url });
    zone.value = ""; fichiers = []; dessinerPhotos(); majChamp();
    fermerFeuille(fsSaisie, () => afficherToast("Merci ! Votre souvenir a été ajouté."));
  });

  // tous les boutons « + Ajouter mon souvenir » des cartes
  document.querySelectorAll(".carte .souvenirs .bouton").forEach((b) => b.addEventListener("click", () => {
    const c = contexteDe(b); ouvrirSaisie(c.carte, c.index);
  }));

  /* ---------- Message de confirmation ---------- */
  const toast = document.querySelector(".toast");
  function afficherToast(texte) {
    toast.textContent = texte;
    gsap.timeline()
      .to(toast, { y: 0, duration: D(0.4), ease: "back.out(1.6)" })
      .to(toast, { y: 140, duration: D(0.3), ease: "power2.in" }, "+=2.2");
  }
  gsap.set(toast, { xPercent: -50, y: 140 });

  /* ---------- Menu « Tous les souvenirs » ---------- */
  // script.js appelle allerA("#souvenirs") : on ouvre la liste au lieu de défiler
  if (typeof allerA === "function") {
    const allerAOrigine = allerA;
    // eslint-disable-next-line no-global-assign
    allerA = function (selecteur) {
      if (selecteur === "#souvenirs") { setTimeout(() => ouvrirSouvenirs(), reduit ? 0 : 450); return; }
      allerAOrigine(selecteur);
    };
  }


  /* ---------- Échap ferme l’écran du dessus ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (fsSaisie.classList.contains("ouvert")) fermerFeuille(fsSaisie);
    else if (fsSouv.classList.contains("ouvert")) fermerFeuille(fsSouv);
    else if (pz.classList.contains("ouvert")) fermerZoom();
  });
})();


/* =========================================================
   ENTRÉE : au scroll, on « plonge » dans les dossiers.
   Pendant le plongeon, la première carte remonte derrière (cachée) ;
   à la fin, l’écran des dossiers s’efface et la carte 60-70 est déjà là,
   puis le défilement des cartes continue normalement.
   ========================================================= */
(function () {
  const section = document.querySelector(".section-entree");
  const img = section && section.querySelector(".dossier img");
  if (!img || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const textes = section.querySelectorAll(":scope > p, :scope > blockquote, :scope > ul");

  gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: () => "+=" + section.offsetHeight,   // = le temps que la 1re carte arrive en haut
      pin: true,
      pinSpacing: false,                          // la frise remonte sous les dossiers
      scrub: 0.6,
      refreshPriority: 1,
      invalidateOnRefresh: true,
    },
  })
    .fromTo(textes, { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: 0.3, ease: "none", immediateRender: false }, 0)
    .to(img, { scale: 9, transformOrigin: "50% 39%", duration: 0.9, ease: "power2.in" }, 0)
    // l’écran des dossiers s’efface quand la carte 60-70 est presque en place
    .to(section, { autoAlpha: 0, duration: 0.18, ease: "power1.in" }, 0.82);
})();


/* état « appuyé » aussi au doigt sur iPhone (Safari n’applique :active qu’avec un écouteur tactile) */
document.addEventListener("touchstart", () => {}, { passive: true });


/* =========================================================
   COUVERTURE → AUTEUR : « la caméra recule »
   La couverture montre la silhouette en pied zoomée sur le visage ;
   au scroll elle dézoome jusqu’au corps entier, exactement à la place
   de la silhouette de l’écran auteur, puis la couverture s’efface.
   ========================================================= */
(function () {
  const couv = document.querySelector(".section-couverture");
  const auteur = document.querySelector(".section-auteur");
  const image = couv && couv.querySelector(".bloc-5");
  if (!image || !auteur || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const textes = couv.querySelectorAll(".bloc-2, .bloc-3, .bloc-4, .bloc-6");
  const video = couv.querySelector(".couverture-video");

  gsap.timeline({
    scrollTrigger: {
      trigger: couv,
      start: "top top",
      end: () => "+=" + couv.offsetHeight,
      pin: true,
      pinSpacing: false,
      scrub: 0.6,
      refreshPriority: 2,
      invalidateOnRefresh: true,
      onRefreshInit: () => auteur.style.setProperty("--decal", "0px"),   // mesures sans décalage
      // l’écran auteur reste immobile en haut, derrière la couverture
      onUpdate: (st) => auteur.style.setProperty("--decal", -(1 - st.progress) * couv.offsetHeight + "px"),
      onLeave: () => auteur.style.setProperty("--decal", "0px"),
      onLeaveBack: () => auteur.style.setProperty("--decal", "0px"),
    },
  })
    .to(textes, { autoAlpha: 0, y: -30, duration: 0.25, ease: "none" }, 0)
    .fromTo(image,
      { x: 0, y: 0, xPercent: -0.51, yPercent: 19.4, scale: 2.7, transformOrigin: "49.24% 5.70%" },
      { x: 0, y: 0, xPercent: 0, yPercent: 0, scale: 1, duration: 0.85, ease: "power1.inOut" }, 0)
    .to(video, { autoAlpha: 0, duration: 0.3, ease: "none" }, 0.55)
    .to(couv, { autoAlpha: 0, duration: 0.15, ease: "none" }, 0.85);
})();


/* =========================================================
   AUTEUR → INTRODUCTION : rotation image par image au scroll.
   L’écran auteur reste fixe, ses textes s’effacent, Geoffrey fait un tour
   complet (8 vues), s’atténue à 15 %, puis l’introduction apparaît
   avec la même silhouette atténuée derrière son texte (comme la maquette).
   ========================================================= */
(function () {
  const auteur = document.querySelector(".section-auteur");
  const intro = document.querySelector(".section-introduction");
  const cadre = auteur && auteur.querySelector(".bloc-5");
  if (!cadre || !intro) return;

  const VUES = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `images/rotation-${n}.webp`);

  // silhouette atténuée derrière le texte de l’introduction (dernière vue = face)
  const figureIntro = document.createElement("div");
  figureIntro.className = "intro-figure";
  figureIntro.setAttribute("aria-hidden", "true");
  figureIntro.innerHTML = `<img src="${VUES[7]}" alt="">`;
  intro.prepend(figureIntro);
  function placerFigure() {           // même place que la silhouette de l’écran auteur
    figureIntro.style.top = cadre.offsetTop + "px";
  }
  placerFigure();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // les 8 vues, empilées dans le cadre de la silhouette
  const rotation = document.createElement("div");
  rotation.className = "rotation";
  rotation.innerHTML = VUES.map((src) => `<img src="${src}" alt="" decoding="async">`).join("");
  cadre.appendChild(rotation);
  const vues = rotation.querySelectorAll("img");
  const photo = cadre.querySelector("img");
  // fondu entre deux vues voisines → rotation plus douce
  const calques = [photo, ...vues];
  function montrerVue(v) {            // 0 = photo d’origine, 1…8 = vues tournées (valeur décimale)
    const i = Math.floor(v), f = v - i;
    calques.forEach((c, k) => {
      const o = k === i ? 1 - f : k === i + 1 ? f : 0;
      c.style.opacity = o;
      c.style.visibility = o > 0.001 ? "visible" : "hidden";
    });
  }
  montrerVue(0);

  const textes = auteur.querySelectorAll(".bloc-1, .bloc-2, .bloc-3, .bloc-4, .bloc-6");
  const etat = { vue: 0 };

  gsap.timeline({
    scrollTrigger: {
      trigger: auteur,
      // début calculé depuis la couverture (l’écran auteur est décalé pendant l’animation précédente)
      start: () => {
        const couv = document.querySelector(".section-couverture");
        const bloc = couv.parentElement.classList.contains("pin-spacer") ? couv.parentElement : couv;
        return bloc.getBoundingClientRect().top + window.scrollY + couv.offsetHeight;
      },
      end: () => "+=" + auteur.offsetHeight,
      pin: true,
      pinSpacing: false,
      scrub: 0.8,
      refreshPriority: 2,
      invalidateOnRefresh: true,
      onRefreshInit: () => intro.style.setProperty("--decal", "0px"),
      onRefresh: placerFigure,
      // l’introduction attend en haut, derrière l’écran auteur
      onUpdate: (st) => {
        intro.style.setProperty("--decal", -(1 - st.progress) * auteur.offsetHeight + "px");
        auteur.classList.toggle("sans-deco", st.progress > 0.1);
      },
      onLeave: () => intro.style.setProperty("--decal", "0px"),
      onLeaveBack: () => { intro.style.setProperty("--decal", "0px"); auteur.classList.remove("sans-deco"); },
    },
  })
    .fromTo(textes, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.15, ease: "none", immediateRender: false }, 0)
    // tour complet plus rapide (≈ 40 % du défilement), avec une accélération douce
    .to(etat, { vue: 8, duration: 0.42, ease: "power1.inOut", onUpdate: () => montrerVue(etat.vue) }, 0.08)
    .to(cadre, { opacity: 0.15, duration: 0.15, ease: "none" }, 0.55)
    .to(auteur, { autoAlpha: 0, duration: 0.12, ease: "none" }, 0.78);
})();


/* =========================================================
   ANIMATIONS DE TEXTE DE L’AUTEUR ET DE L’INTRODUCTION
   Ces écrans sont cachés derrière l’écran précédent pendant les transitions :
   leurs animations d’apparition se jouaient sans qu’on les voie.
   On les relance au moment exact où chaque écran se dévoile.
   ========================================================= */
(function () {
  const couv = document.querySelector(".section-couverture");
  const auteur = document.querySelector(".section-auteur");
  const intro = document.querySelector(".section-introduction");
  if (!couv || !auteur || !intro || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // on retire les déclencheurs d’origine de ces deux écrans (ils partaient trop tôt)
  ScrollTrigger.getAll().forEach((st) => {
    const t = st.trigger;
    if (!t || !(auteur.contains(t) || intro.contains(t)) || st.pin) return;
    if (t === auteur || t === intro) return;
    if (st.animation) { st.animation.progress(1); st.animation.kill(); }
    st.kill();
  });

  const debutCouv = () => {
    const bloc = couv.parentElement.classList.contains("pin-spacer") ? couv.parentElement : couv;
    return bloc.getBoundingClientRect().top + window.scrollY;
  };

  function apparition(section, avecScramble) {
    const blocs = section.querySelectorAll(".anim");
    return {
      cacher() { gsap.set(blocs, { autoAlpha: 0, y: 30 }); },
      jouer() {
        gsap.fromTo(blocs, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out", stagger: 0.08, overwrite: "auto" });
        avecScramble();
      },
    };
  }

  const entreeAuteur = apparition(auteur, () => {
    auteur.querySelectorAll("h2").forEach((el) => scramble(el, el.textContent, 1.2));
  });


  // l’auteur se dévoile vers 85 % de la transition couverture → auteur
  ScrollTrigger.create({
    start: () => debutCouv() + couv.offsetHeight * 0.85,
    end: () => debutCouv() + couv.offsetHeight * 2,
    onEnter: entreeAuteur.jouer,
    onLeaveBack: entreeAuteur.cacher,
  });
})();


/* =========================================================
   INTRODUCTION → DOSSIERS : « glisser-déposer »
   1. les paragraphes apparaissent un par un (temps de lecture)
   2. un curseur pixel arrive, les dossiers montent lentement du bas, en entier
   3. le curseur dépose chaque bloc dans les dossiers
   4. le fond et la phrase « Bref… » de l’écran suivant apparaissent → on passe
      sans coupure à l’écran des dossiers, puis au plongeon
   ========================================================= */
(function () {
  const intro = document.querySelector(".section-introduction");
  const entree = document.querySelector(".section-entree");
  const dossierEntree = entree && entree.querySelector(".dossier");
  const texteEntree = entree && entree.querySelector(":scope > p");
  if (!intro || !dossierEntree || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const blocs = [...intro.querySelectorAll(".anim")];
  const figure = intro.querySelector(".intro-figure");
  if (texteEntree) ScrollTrigger.getAll().forEach((st) => { if (st.trigger === texteEntree && !st.pin) st.kill(); });

  // copies de l’écran suivant, posées dans l’intro (même place que dans l’écran des dossiers)
  const degrade = document.createElement("div"); degrade.className = "intro-degrade";
  const dossier = dossierEntree.cloneNode(true); dossier.classList.add("dossier-clone"); dossier.setAttribute("aria-hidden", "true");
  const bref = texteEntree.cloneNode(true); bref.classList.add("bref-clone"); bref.setAttribute("aria-hidden", "true");
  intro.prepend(degrade);
  intro.append(dossier, bref);
  const imgDossier = dossier.querySelector("img");

  const curseur = document.createElement("div");
  curseur.className = "curseur-pixel";
  curseur.innerHTML = `<svg viewBox="0 0 13 18" aria-hidden="true">
    <path fill="#002075" d="M0 0h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2H8v1h1v2h1v2H8v1H6v-2H5v-2H4v1H3v1H2v1H0z"/>
    <path fill="#F3F3F3" d="M1 2h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H7v1h1v2h1v2H7v-2H6v-2H5v1H4v1H3v1H2v1H1z"/>
  </svg>`;
  document.body.appendChild(curseur);

  const EXTRA = 1.6;                    // durée en plus (× hauteur d’écran) : on a le temps de lire
  let H = 1, base = [], cible = { x: 0, y: 0 };
  function preparer() {                 // l’écran des dossiers arrive pile à la fin de cette scène
    H = intro.offsetHeight;
    intro.style.marginBottom = H * EXTRA + "px";
  }
  function mesurer() {
    const gauche = intro.getBoundingClientRect().left;
    base = blocs.map((b) => ({ x: gauche + b.offsetLeft + b.offsetWidth / 2, y: b.offsetTop + b.offsetHeight / 2, w: b.offsetWidth }));
    cible = {
      x: gauche + dossier.offsetLeft + imgDossier.offsetLeft + imgDossier.offsetWidth * 0.5,
      y: dossier.offsetTop + imgDossier.offsetTop + imgDossier.offsetHeight * 0.39,   // onglet du milieu
    };
  }
  preparer();

  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const sortie = (t) => 1 - Math.pow(1 - t, 3);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let deposes = 0;

  function rendre(p) {
    const N = blocs.length;
    // 1. apparition douce, paragraphe par paragraphe (0 → 0.3)
    // 2. lecture (0.3 → 0.42)
    // 3. curseur + dossiers qui montent (0.42 → 0.62)
    const montee = sortie(clamp((p - 0.42) / 0.2));
    const decalDossier = (1 - montee) * (H - cible.y + 120);   // part de sous le bas de l’écran
    // discret pendant la lecture (20 %), puis de plus en plus visible au fil des dépôts
    const opaciteDossier = p <= 0.42 ? 0 : p < 0.6 ? 0.2 * clamp((p - 0.42) / 0.06) : lerp(0.2, 1, clamp((p - 0.6) / 0.3));
    gsap.set(dossier, { y: decalDossier, autoAlpha: opaciteDossier });
    const tx = cible.x, ty = cible.y + decalDossier;
    // 4. dépôts (0.6 → 0.9)
    const debut = 0.6, pas = 0.3 / N;
    let cx = window.innerWidth + 30, cy = H * 0.45, appuye = false, nDeposes = 0;
    if (p > 0.42 && p < 0.6) { const u = ease(clamp((p - 0.42) / 0.18)); cx = lerp(window.innerWidth + 30, window.innerWidth * 0.72, u); cy = lerp(H * 0.6, H * 0.45, u); }

    blocs.forEach((b, k) => {
      const lecture = clamp((p - (0.02 + k * 0.055)) / 0.08);
      const t = clamp((p - (debut + k * pas)) / pas);
      const o = base[k];
      if (t <= 0) { gsap.set(b, { x: 0, y: (1 - lecture) * 24, scale: 1, rotation: 0, autoAlpha: lecture }); return; }
      if (t >= 1) { nDeposes++; gsap.set(b, { x: tx - o.x, y: ty - o.y, scale: 0.08, rotation: 0, autoAlpha: 0 }); return; }
      const px = k === 0 ? window.innerWidth * 0.72 : tx, py = k === 0 ? H * 0.45 : ty;
      const prise = { x: o.x + Math.min(o.w * 0.3, 60), y: o.y };
      if (t < 0.3) {                                   // le curseur va chercher le bloc
        const u = ease(t / 0.3);
        cx = lerp(px, prise.x, u); cy = lerp(py, prise.y, u);
        gsap.set(b, { x: 0, y: 0, scale: 1, rotation: 0, autoAlpha: 1 });
      } else {                                         // il le traîne jusqu’au dossier
        const u = ease(clamp((t - 0.3) / 0.6));
        const bx = lerp(0, tx - o.x, u), by = lerp(0, ty - o.y, u) - Math.sin(u * Math.PI) * 40;
        const s = lerp(1.04, 0.08, u);
        gsap.set(b, { x: bx, y: by, scale: s, rotation: Math.sin(u * Math.PI) * -4, autoAlpha: t > 0.9 ? 1 - (t - 0.9) / 0.1 : 1, transformOrigin: "50% 50%" });
        cx = o.x + bx + (prise.x - o.x) * s; cy = o.y + by; appuye = true;
      }
    });
    if (nDeposes > deposes) { dossier.classList.remove("avale"); void dossier.offsetWidth; dossier.classList.add("avale"); }
    deposes = nDeposes;
    if (p > 0.9) { cx = tx + 30; cy = ty + 10; }

    // 5. l’écran des dossiers se met en place (0.9 → 1)
    if (figure) gsap.set(figure, { opacity: 0.15 * (1 - clamp((p - 0.42) / 0.2)) });
    gsap.set(degrade, { opacity: clamp((p - 0.88) / 0.1) });
    gsap.set(bref, { autoAlpha: clamp((p - 0.9) / 0.08), y: (1 - clamp((p - 0.9) / 0.08)) * 16 });
    const visible = p > 0.42 && p < 0.97;
    gsap.set(curseur, { x: cx - 4, y: cy - 2, scale: appuye ? 0.88 : 1, autoAlpha: visible ? clamp((p - 0.42) / 0.03) * (1 - clamp((p - 0.93) / 0.04)) : 0 });
  }

  ScrollTrigger.create({
    trigger: intro,
    start: "top top",
    end: () => "+=" + intro.offsetHeight * (1 + EXTRA),
    pin: true,
    pinSpacing: false,                  // la marge basse ajoutée fait arriver les dossiers juste à la fin
    refreshPriority: 1,
    invalidateOnRefresh: true,
    onRefreshInit: preparer,
    onRefresh: mesurer,
    onToggle: (st) => intro.classList.toggle("au-dessus", st.isActive),
    onUpdate: (st) => rendre(st.progress),
    onLeave: () => { rendre(1); gsap.set(intro, { autoAlpha: 0 }); curseur.style.visibility = "hidden"; },
    onEnterBack: () => gsap.set(intro, { autoAlpha: 1 }),
    onLeaveBack: () => { rendre(0); curseur.style.visibility = "hidden"; },
  });
  mesurer();
  rendre(0);
})();
