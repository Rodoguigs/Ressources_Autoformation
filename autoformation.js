/* ═══════════════════════════════════════════════════════════════
   SYSTÈME UNIFIÉ DE PROGRESSION - autoformation.js
   À inclure sur toutes les pages
   Stocke : modules complétés, dernière page, % global
   ═══════════════════════════════════════════════════════════════ */

(function() {
  'use strict';
  
  // Clé localStorage unique
  const STORAGE_KEY = 'aut_progress';
  
  // Liste ordonnée des 9 modules
  const MODULES = [
    { num: 1, file: 'module1.html', titre: 'Bien-être professionnel' },
    { num: 2, file: 'module2.html', titre: 'Prévention du burnout' },
    { num: 3, file: 'module3.html', titre: 'Profil des besoins de formation' },
    { num: 4, file: 'module4.html', titre: 'Vulnérabilité au stress' },
    { num: 5, file: 'module5.html', titre: 'Posture professionnelle et PRÉSENCE' },
    { num: 6, file: 'module6.html', titre: 'Cartographie des ressources' },
    { num: 7, file: 'module7.html', titre: 'Mentorat entre pairs' },
    { num: 8, file: 'module8.html', titre: 'TDAH, classes difficiles et autodétermination' },
    { num: 9, file: 'module9.html', titre: 'Prendre soin de soi' },
  ];
  
  // Récupérer l'état actuel
  function getProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { modules: {}, lastPage: null, lastModule: null, diagnosticDone: false };
      return JSON.parse(raw);
    } catch (e) {
      return { modules: {}, lastPage: null, lastModule: null, diagnosticDone: false };
    }
  }
  
  // Sauvegarder l'état
  function saveProgress(p) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch (e) {
      console.warn('Impossible de sauvegarder la progression:', e);
    }
  }
  
  // Tracker la page actuelle (appelé automatiquement)
  function trackCurrentPage() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    const p = getProgress();
    p.lastPage = path;
    p.lastVisit = new Date().toISOString();
    
    // Si c'est un module, tracker
    const modMatch = path.match(/^module(\d)\.html$/);
    if (modMatch) {
      const num = parseInt(modMatch[1]);
      p.lastModule = num;
      if (!p.modules[num]) p.modules[num] = { started: true, sections: {}, completed: false };
      p.modules[num].started = true;
      p.modules[num].lastVisit = p.lastVisit;
    }
    
    // Dépistage terminé : profil enregistré, ou toutes les réponses du Temps 1 données
    p.diagnosticDone = depistageFait();
    
    saveProgress(p);
  }
  
  function depistageFait() {
    try {
      if (localStorage.getItem('aut_diagnostic_v1')) return true;
      const v3 = JSON.parse(localStorage.getItem('aut_diagnostic_v3'));
      return !!(v3 && v3.responses && v3.responses._t1_completed_at);
    } catch (e) { return false; }
  }
  
  // Marquer un module comme complété
  function markModuleComplete(num) {
    const p = getProgress();
    if (!p.modules[num]) p.modules[num] = { started: true, sections: {}, completed: false };
    p.modules[num].completed = true;
    p.modules[num].completedAt = new Date().toISOString();
    saveProgress(p);
    if (window.AutParcours) AutParcours.afficher();
  }
  
  // Marquer une section comme vue
  function markSectionVisited(modNum, secNum) {
    const p = getProgress();
    if (!p.modules[modNum]) p.modules[modNum] = { started: true, sections: {}, completed: false };
    p.modules[modNum].sections[secNum] = true;
    saveProgress(p);
  }
  
  // Un module est validé si la page du module ou le suivi global le dit
  function moduleComplete(num, p) {
    p = p || getProgress();
    if (p.modules && p.modules[num] && p.modules[num].completed) return true;
    try { return !!(JSON.parse(localStorage.getItem('autoformation_mod' + num + '_v5')) || {}).completed; }
    catch (e) { return false; }
  }
  
  // Calculer le % global
  function getGlobalProgress() {
    const p = getProgress();
    const total = MODULES.length;
    const completed = MODULES.filter(m => moduleComplete(m.num, p)).length;
    const percent = Math.round((completed / total) * 100);
    return { completed, total, percent };
  }
  
  // Récupérer la dernière activité formatée
  function getResumeInfo() {
    const p = getProgress();
    if (!p.lastModule) return null;
    
    const mod = MODULES.find(m => m.num === p.lastModule);
    if (!mod) return null;
    
    return {
      moduleNum: p.lastModule,
      moduleTitre: mod.titre,
      moduleFile: mod.file,
      lastVisit: p.lastVisit
    };
  }
  
  // Exposer l'API
  window.AutProgress = {
    getProgress: getProgress,
    saveProgress: saveProgress,
    markModuleComplete: markModuleComplete,
    markSectionVisited: markSectionVisited,
    getGlobalProgress: getGlobalProgress,
    getResumeInfo: getResumeInfo,
    MODULES: MODULES
  };
  
  /* ═══════════════════════════════════════════════════════════════
     PARCOURS : une seule logique de passage pour toutes les pages
     1 Dépistage → 2 Cadres de référence → 3 Modules → 4 Suivi et bilan
     Pour changer l'ordre conseillé des modules, modifier ORDRE.
     ═══════════════════════════════════════════════════════════════ */
  const ORDRE = [1, 2, 4, 3, 6, 5, 7, 8, 9]; // ordre de la démarche en 7 étapes
  const VOLETS = [
    { n: 1, href: 'diagnostic.html#resultat', titre: 'Dépistage / Autoévaluation' },
    { n: 2, href: 'fondements.html', titre: 'Cadres de référence' },
    { n: 3, href: 'modules.html', titre: 'Modules' },
    { n: 4, href: 'mon-suivi.html', titre: 'Suivi et bilan' }
  ];
  // Partie des cadres de référence la plus utile à chaque module (la partie 3 est conseillée à tous)
  const PARTIE = { 1: 2, 2: 3, 3: 5, 4: 3, 5: 6, 6: 2, 7: 6, 8: 4, 9: 7 };
  
  const moduleInfo = num => MODULES.find(m => m.num === num);
  
  // Modules prioritaires issus du dépistage
  function recommandations() {
    try {
      const d = JSON.parse(localStorage.getItem('aut_diagnostic_v1'));
      return ((d && d.recommendedModules) || []).map(Number).filter(moduleInfo);
    } catch (e) { return []; }
  }
  
  function modeSelectif() {
    try { return localStorage.getItem('aut_reading_mode') === 'selective'; } catch (e) { return false; }
  }
  
  // Prochain module : les priorités d'abord, puis l'ordre conseillé. null = passer au bilan
  function prochainModule(actuel) {
    const aFaire = n => n !== actuel && !moduleComplete(n);
    const recos = recommandations();
    const prio = recos.find(aFaire);
    if (prio) return { num: prio, prioritaire: true };
    if (modeSelectif() && recos.length) return null;
    const suite = ORDRE.find(aFaire);
    return suite ? { num: suite, prioritaire: false } : null;
  }
  
  // Module vraiment entamé : au-delà de la première section, pas encore validé
  function entame(num) {
    if (!num || moduleComplete(num)) return false;
    try { const s = JSON.parse(localStorage.getItem('autoformation_mod' + num + '_v5')).lastSection; return !!s && s !== 's1'; }
    catch (e) { return false; }
  }
  
  // La prochaine chose à faire, où que l'on soit
  function prochaineEtape() {
    const p = getProgress();
    const enCours = entame(p.lastModule) ? moduleInfo(p.lastModule) : null;
    if (enCours) return { eyebrow: 'Bon retour', titre: 'Reprenez le Module ' + enCours.num, desc: enCours.titre, href: enCours.file, cta: 'Reprendre' };
    const commence = MODULES.some(m => moduleComplete(m.num, p));
    if (!depistageFait() && !commence) return { eyebrow: 'Volet 1 sur 4', titre: 'Commencez par le dépistage', desc: 'En 5 minutes, il désigne les modules à travailler en priorité.', href: 'diagnostic.html', cta: 'Faire le dépistage' };
    if (!p.cadresVus && !commence) return { eyebrow: 'Volet 2 sur 4', titre: 'Découvrez les cadres de référence', desc: 'Lisez au moins le modèle PRÉSENCE, fil conducteur des modules.', href: 'fondements.html', cta: 'Lire les cadres' };
    const s = prochainModule(null);
    if (s) {
      const m = moduleInfo(s.num);
      return { eyebrow: s.prioritaire ? 'Volet 3 sur 4 · Prioritaire selon votre dépistage' : 'Volet 3 sur 4', titre: 'Module ' + m.num + ' — ' + m.titre, desc: s.prioritaire ? 'Un des modules que votre dépistage place en priorité.' : 'Le module suivant dans l\'ordre conseillé.', href: m.file, cta: 'Ouvrir le module' };
    }
    return { eyebrow: 'Volet 4 sur 4', titre: 'Faites le point', desc: 'Vos modules sont faits. Mesurez votre évolution et terminez le parcours.', href: 'mon-suivi.html#bilan', cta: 'Ouvrir mon bilan' };
  }
  
  function voletFait(n) {
    if (n === 1) return depistageFait();
    if (n === 2) return !!getProgress().cadresVus;
    if (n === 3) return prochainModule(null) === null;
    return false;
  }
  
  const AFFICHAGE = {
    // Repère en haut des modules, qui n'ont pas la navigation principale
    repere(el) {
      const ici = Number(el.dataset.volet);
      el.innerHTML = '<ol>' + VOLETS.map(v => {
        const fait = voletFait(v.n);
        const href = v.n === 1 && !fait ? 'diagnostic.html' : v.href;
        return '<li><a href="' + href + '"' + (v.n === ici ? ' aria-current="step"' : '') + '><span class="pr-num" aria-hidden="true">' + (fait ? '✓' : v.n) + '</span>' + v.titre + (fait ? '<span class="pr-sr"> (fait)</span>' : '') + '</a></li>';
      }).join('') + '</ol>';
    },
    // Encart « lien avec votre dépistage » d'un module
    'lien-depistage'(el) {
      const num = Number(el.dataset.mod);
      const eyebrow = el.querySelector('.diag-result-eyebrow');
      const lien = el.querySelector('.diag-result-link');
      const fait = depistageFait();
      const rang = recommandations().indexOf(num);
      eyebrow.textContent = !fait ? 'Dépistage pas encore fait' : rang >= 0 ? 'Recommandé en priorité par votre dépistage' : 'Hors de vos priorités, utile en complément';
      lien.textContent = fait ? 'Voir mes recommandations →' : 'Faire le dépistage →';
      lien.href = fait ? 'diagnostic.html#resultat' : 'diagnostic.html';
    },
    // Suite à la fin d'un module
    suite(el) {
      const s = prochainModule(Number(el.dataset.mod));
      const m = s && moduleInfo(s.num);
      el.querySelector('.next-mod-icon').textContent = m ? m.num : '✓';
      el.querySelector('.next-mod-eyebrow').textContent = !m ? 'Volet 4 sur 4' : s.prioritaire ? 'Suite · prioritaire selon votre dépistage' : 'Suite du parcours';
      el.querySelector('.next-mod-titre').textContent = m ? 'Module ' + m.num + ' — ' + m.titre : 'Faire le point : suivi et bilan';
      el.querySelector('.next-mod-btn').href = m ? m.file : 'mon-suivi.html#bilan';
    },
    // Carte « votre prochaine étape »
    prochaine(el) {
      const s = prochaineEtape();
      if (s.href.split('#')[0] === page()) { el.innerHTML = ''; return; }
      el.innerHTML = '<a class="parcours-suite" href="' + s.href + '"><span><span class="ps-eyebrow">' + s.eyebrow + '</span><strong>' + s.titre + '</strong><span class="ps-desc">' + s.desc + '</span></span><span class="ps-cta">' + s.cta + ' →</span></a>';
    },
    // Cadres : renvoie aux parties liées aux modules prioritaires
    lecture(el) {
      const parties = [...new Set(recommandations().map(n => PARTIE[n]))].filter(n => n !== 3).sort();
      el.querySelector('[data-lecture-priorites]').innerHTML = parties.length
        ? 'D\'après votre dépistage, regardez aussi ' + parties.map(n => '<a href="#part-' + n + '">la partie ' + n + '</a>').join(', ').replace(/, ([^,]*)$/, ' et $1') + '.' : '';
    },
    bilan(el) {
      const g = getGlobalProgress();
      let t2 = false, avis = false;
      try { t2 = !!JSON.parse(localStorage.getItem('aut_diagnostic_v3')).responses._t2_completed_at; } catch (e) {}
      try { avis = !!localStorage.getItem('aut_satisfaction_v1'); } catch (e) {}
      const etats = [
        [g.completed === g.total, g.completed + ' sur ' + g.total + ' validés'],
        [t2, t2 ? 'fait' : 'conseillé 3 à 6 mois après le premier'],
        [avis, avis ? 'envoyé' : '5 minutes'],
        [false, g.completed === g.total ? 'disponible' : 'disponible une fois les 9 modules validés']
      ];
      [...el.children].forEach((li, i) => {
        li.classList.toggle('fait', etats[i][0]);
        let e = li.querySelector('.bl-etat');
        if (!e) { e = document.createElement('span'); e.className = 'bl-etat'; li.querySelector('strong').after(e); }
        e.textContent = etats[i][1];
      });
      el.children[3].querySelector('a').hidden = g.completed !== g.total;
    }
  };
  
  function page() { return window.location.pathname.split('/').pop() || 'index.html'; }
  
  function afficher() {
    document.querySelectorAll('[data-parcours]').forEach(el => AFFICHAGE[el.dataset.parcours](el));
    // Volets terminés : cochés dans la navigation et sur l'accueil
    document.querySelectorAll('.nav-step-num, .porte-num').forEach(el => {
      const carte = el.closest('[data-volet-carte]');
      const n = Number(el.dataset.n || carte.dataset.voletCarte);
      const fait = voletFait(n);
      (carte || el).classList.toggle('fait', fait);
      el.textContent = fait ? '✓' : n;
      if (fait) el.title = 'Volet fait';
    });
    // Catalogue : signaler les priorités
    const recos = recommandations();
    document.querySelectorAll('.mod-card[data-mod]').forEach(c => {
      const prio = recos.includes(Number(c.dataset.mod));
      let tag = c.querySelector('.mod-prio');
      if (prio && !tag) { tag = document.createElement('span'); tag.className = 'mod-prio'; tag.textContent = 'Prioritaire pour vous'; c.querySelector('.mod-card-meta').prepend(tag); }
      if (!prio && tag) tag.remove();
    });
  }
  
  const css = document.createElement('style');
  css.textContent = `
.parcours-repere{background:var(--surface,#fff);border-bottom:1px solid var(--border-soft,#ddd);min-height:41px}
.parcours-repere ol{list-style:none;display:flex;flex-wrap:wrap;gap:4px 22px;max-width:1400px;margin:0 auto;padding:8px 28px;font-size:.82rem}
.parcours-repere a{display:inline-flex;align-items:center;gap:7px;color:var(--text-muted,#555);text-decoration:none;padding:3px 0}
.parcours-repere a:hover{text-decoration:underline}
.parcours-repere a[aria-current]{color:var(--text-strong,#1a1a2e);font-weight:700}
.pr-num{display:inline-flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius:50%;border:1px solid currentColor;font-size:.68rem;font-weight:700}
.parcours-repere a[aria-current] .pr-num{background:#4a7c59;border-color:#4a7c59;color:#fff}
.pr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.parcours-suite{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;background:var(--surface,#fff);border:1px solid var(--accent3,#533483);border-radius:14px;padding:18px 22px;margin:0 0 28px;color:var(--text-body,#333);text-decoration:none}
.parcours-suite:hover{text-decoration:none;box-shadow:0 6px 20px rgba(22,33,62,.1)}
[data-theme="dark"] .parcours-suite{color:var(--text-body)}
.parcours-suite strong{display:block;font-size:1.08rem;color:var(--text-strong,#1a1a2e)}
.ps-eyebrow{display:block;font-size:.8rem;font-weight:600;color:var(--text-muted,#555)}
.ps-desc{display:block;font-size:.88rem;color:var(--text-muted,#555)}
.ps-cta{background:var(--accent3,#533483);color:#fff;font-weight:700;font-size:.9rem;padding:10px 18px;border-radius:10px;white-space:nowrap}
.mod-prio{display:inline-block;background:var(--action,#533483);color:#fff;font-size:.72rem;font-weight:700;padding:2px 9px;border-radius:10px;margin-bottom:5px}
.parcours-lecture{background:var(--surface,#fff);border:1px solid var(--border-soft,#ddd);border-radius:14px;padding:18px 22px;margin:0 0 18px;font-size:.95rem;line-height:1.65}
.parcours-lecture a{font-weight:700;text-decoration:underline;text-underline-offset:3px}
.bilan-liste{margin:0;padding:0 0 0 22px;line-height:1.6}
.bilan-liste li{padding:9px 0 9px 6px;border-bottom:1px solid var(--border-soft,#ddd)}
.bilan-liste li:last-child{border-bottom:0}
.bilan-liste a{font-weight:700;margin-left:8px}
.bl-etat{color:var(--text-muted,#555);font-size:.88rem;margin-left:8px}
.bilan-liste .fait .bl-etat{color:var(--sage,#4a7c59);font-weight:700}
.bilan-liste .fait .bl-etat::before{content:"✓ "}
@media print{.parcours-repere,.parcours-suite{display:none}}`;
  document.head.appendChild(css);
  
  window.AutParcours = { prochaineEtape, prochainModule, recommandations, depistageFait, afficher, ORDRE };
  
  /* ═══ Clavier : Échap ferme, Tab reste dans la fenêtre ouverte, le focus revient au bouton d'origine ═══ */
  let origine = null;
  function fenetre() {
    const visible = el => el && getComputedStyle(el).display !== 'none';
    const mode = document.getElementById('mode-modal'), rech = document.getElementById('aut-search-modal'), accueil = document.getElementById('onboard-overlay');
    if (visible(mode)) return { el: mode, fermer: () => window.closeModeModal() };
    if (visible(rech)) return { el: rech, fermer: () => window.closeAutSearch() };
    if (visible(accueil)) return { el: accueil, fermer: () => window.closeOnboard() };
    return null;
  }
  function accessibilite() {
    const nommer = (el, nom) => { if (el) { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', nom); } };
    nommer(document.getElementById('aut-search-modal'), 'Recherche');
    nommer(document.getElementById('onboard-overlay'), 'Par où commencer ?');
    if (window.openModeModal) {
      const ouvrir = window.openModeModal, fermer = window.closeModeModal;
      window.openModeModal = function () {
        if (!fenetre()) origine = document.activeElement;
        ouvrir();
        const m = document.getElementById('mode-modal');
        nommer(m, 'Mode de parcours');
        setTimeout(() => { if (!m.contains(document.activeElement)) m.querySelector('.mode-modal-close').focus(); }, 60);
      };
      window.closeModeModal = function () { fermer(); if (origine) origine.focus(); origine = null; };
    }
    if (window.openAutSearch) {
      const ouvrir = window.openAutSearch, fermer = window.closeAutSearch;
      window.openAutSearch = function () { origine = document.activeElement; ouvrir(); };
      window.closeAutSearch = function () { fermer(); if (origine) origine.focus(); origine = null; };
    }
    document.addEventListener('keydown', e => {
      const f = fenetre();
      if (e.key === 'Escape') {
        if (f) { f.fermer(); return; }
        const plus = document.getElementById('nav-plus-dropdown'), btn = document.querySelector('.nav-plus-btn');
        if (plus && plus.style.display === 'flex') { plus.style.display = 'none'; btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
        const menu = document.getElementById('header-menu');
        if (menu && menu.classList.contains('open')) { window.closeHeaderMenu(); document.querySelector('.header-menu-btn').focus(); }
      } else if (e.key === 'Tab' && f) {
        const c = [...f.el.querySelectorAll('button, a[href], input, select, textarea')].filter(x => x.offsetParent && !x.disabled);
        if (!c.length) return;
        const premier = c[0], dernier = c[c.length - 1];
        if (!f.el.contains(document.activeElement)) { e.preventDefault(); premier.focus(); }
        else if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
        else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
      }
    });
  }
  
  /* ═══ Bandeau sur une seule ligne, quels que soient l'écran, le zoom et la taille du texte ═══ */
  function ajusterBandeau() {
    const h = document.querySelector('.app-header'), n = h && h.querySelector('.nav-links');
    if (!n) return;
    const paliers = ['b1', 'b2', 'b3', 'b4', 'b4c', 'b5', 'b6', 'b7'];
    h.classList.remove(...paliers);
    const deborde = () => n.scrollWidth > n.clientWidth + 1 || h.scrollWidth > h.clientWidth + 1;
    for (const p of paliers) { if (!deborde()) break; h.classList.add(p); }
  }
  function suivreBandeau() {
    ajusterBandeau();
    window.addEventListener('resize', ajusterBandeau);
    window.addEventListener('load', ajusterBandeau);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajusterBandeau);
    if (window.ResizeObserver) {
      const o = new ResizeObserver(ajusterBandeau);
      document.querySelectorAll('.app-header, .app-logo, .nav-links > *, .mode-badge, .aut-search-btn').forEach(e => o.observe(e));
    }
  }
  
  /* ═══ Pied de page : date de la dernière mise en ligne, fournie par le serveur.
     Sans cette information, la date écrite dans la page reste affichée. ═══ */
  function dateMiseAJour() {
    const d = new Date(document.lastModified);
    if (isNaN(d) || Math.abs(Date.now() - d) < 60000) return;
    const texte = d.toLocaleDateString('fr-CH', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ');
    document.querySelectorAll('[data-maj]').forEach(e => { e.textContent = texte; });
  }

  function demarrer() {
    // Quitter les cadres vers la suite vaut lecture faite
    if (page() === 'fondements.html') {
      document.querySelectorAll('a[href^="module"]').forEach(a => a.addEventListener('click', () => {
        const p = getProgress(); p.cadresVus = true; saveProgress(p);
      }));
    }
    afficher();
    accessibilite();
    suivreBandeau();
    dateMiseAJour();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();

  // Tracker automatiquement au chargement
  trackCurrentPage();
  
})();
