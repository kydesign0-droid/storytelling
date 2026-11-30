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
    start: "top top",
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
    scramble(nom, figures[index].dataset.nom, 0.6);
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