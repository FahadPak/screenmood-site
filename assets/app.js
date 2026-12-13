/* ScreenMood — interactions du site. Sans dépendance, chargé en defer. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;

  /* ---------- Navigation ---------- */
  const nav = $(".nav");
  if (nav) {
    let last = scrollY;
    const onScroll = () => {
      const y = scrollY;
      nav.classList.toggle("scrolled", y > 20);
      nav.classList.toggle("hide", y > 400 && y > last && !nav.classList.contains("open"));
      last = y;
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    const burger = $(".burger", nav);
    burger?.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
    });
    $$(".nav-links a", nav).forEach(a => a.addEventListener("click", () => { nav.classList.remove("open"); burger?.setAttribute("aria-expanded", "false"); }));
  }

  /* ---------- Boutons : halo qui suit la souris + léger effet aimant ---------- */
  if (fine && !reduce) {
    $$(".btn").forEach(b => {
      b.addEventListener("pointermove", e => {
        const r = b.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        b.style.setProperty("--bx", x + "px");
        b.style.setProperty("--by", y + "px");
        b.style.transform = `translate(${(x - r.width / 2) * .12}px, ${(y - r.height / 2) * .2}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
    $$(".card").forEach(c => c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px");
      c.style.setProperty("--my", e.clientY - r.top + "px");
    }));
  }

  /* ---------- Apparition au défilement ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -10% 0px", threshold: .08 });
  $$(".reveal").forEach(el => io.observe(el));

  const oneclick = $(".oneclick");
  if (oneclick) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { oneclick.classList.add("play"); o.disconnect(); } }, { threshold: .4 }).observe(oneclick);

  /* Texte qui s'allume mot par mot au défilement */
  $$(".split-words").forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w">${w}</span> `).join("");
    const spans = $$(".w", el);
    const update = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .35)));
      const n = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle("lit", i < n));
    };
    if (reduce) spans.forEach(s => s.classList.add("lit"));
    else { addEventListener("scroll", update, { passive: true }); update(); }
  });

  /* ---------- Bureau de démonstration ---------- */
  const desk = $("#desk");
  const THEMES = window.SM_THEMES || [];
  if (desk && THEMES.length) {
    const root = desk.closest(".stage");
    const island = $(".island", desk);
    const toast = $(".toast", desk);
    const ripple = $(".ripple", desk);
    const chips = $$(".chip[data-theme]");
    const set = (k, v) => root.style.setProperty(k, v);
    let current = 0, auto = !reduce, timer;

    const apply = (i, fromUser) => {
      const t = THEMES[i];
      current = i;
      set("--c0", t.c[0]); set("--c1", t.c[1]); set("--c2", t.c[2]); set("--c3", t.c[3]);
      set("--accent", t.accent); set("--island-bg", t.island); set("--island-fg", t.fg);
      set("--island-border", t.border); set("--bar-bg", t.bar);
      desk.toggleAttribute("data-light", !!t.light);
      desk.toggleAttribute("data-notch", t.shape === "notch");
      desk.dataset.bar = t.dock ? "dock" : "full";
      desk.dataset.align = t.align;
      $(".w-cal", desk).classList.toggle("off", !t.widgets.includes("calendar"));
      $(".w-sys", desk).classList.toggle("off", !t.widgets.includes("system"));
      chips.forEach((c, j) => c.setAttribute("aria-pressed", String(j === i)));
      if (fromUser || !reduce) {
        toast.textContent = t.name;
        toast.classList.add("show");
        clearTimeout(toast._t); toast._t = setTimeout(() => toast.classList.remove("show"), 1300);
        ripple.classList.remove("go"); void ripple.offsetWidth; ripple.classList.add("go");
      }
    };
    const next = () => apply((current + 1) % THEMES.length);
    const startAuto = () => { clearInterval(timer); if (auto) timer = setInterval(next, 4200); };
    chips.forEach((c, i) => c.addEventListener("click", () => { auto = false; clearInterval(timer); apply(i, true); }));
    $$("[data-apply-theme]").forEach(b => b.addEventListener("click", () => {
      const i = THEMES.findIndex(t => t.id === b.dataset.applyTheme);
      if (i < 0) return;
      auto = false; clearInterval(timer);
      root.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      setTimeout(() => apply(i, true), reduce ? 0 : 450);
    }));

    // L'île s'ouvre au survol ou au toucher, comme dans l'appli.
    const open = v => island.classList.toggle("open", v);
    island.addEventListener("mouseenter", () => open(true));
    island.addEventListener("mouseleave", () => open(false));
    island.addEventListener("click", () => open(!island.classList.contains("open")));
    island.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(!island.classList.contains("open")); } });

    // Une présentation automatique tant que le visiteur ne touche à rien.
    if (!reduce) setTimeout(() => { if (!island.matches(":hover")) { open(true); setTimeout(() => { if (!island.matches(":hover")) open(false); }, 3200); } }, 2200);

    // Paroles fictives qui défilent dans l'île ouverte.
    const lyric = $(".lyric", desk);
    const lines = ["Les néons s'allument sur la ville", "On roule sans savoir où l'on va", "La nuit nous appartient encore", "Et l'écran change de couleur"];
    let li = 0;
    if (lyric) setInterval(() => { lyric.textContent = lines[li++ % lines.length]; }, 2600);

    // Horloge, date et calendrier réels.
    const clock = $(".time", desk), date = $(".date", desk), tray = $(".tray", desk);
    const fmtT = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
    const fmtD = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const fmtS = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
    const tick = () => {
      const d = new Date();
      clock.textContent = fmtT.format(d);
      date.textContent = fmtD.format(d);
      tray.innerHTML = fmtT.format(d) + "<br>" + fmtS.format(d);
    };
    tick(); setInterval(tick, 10000);
    const cal = $(".w-cal", desk);
    if (cal) {
      const d = new Date(), y = d.getFullYear(), m = d.getMonth();
      const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
      let html = `<div class="m">${new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(d)}</div><div class="g">`;
      html += ["L", "M", "M", "J", "V", "S", "D"].map(x => `<span class="h">${x}</span>`).join("");
      html += "<span></span>".repeat(first);
      for (let i = 1; i <= days; i++) html += `<span${i === d.getDate() ? ' class="today"' : ""}>${i}</span>`;
      cal.innerHTML = html + "</div>";
    }
    // Statistiques qui bougent un peu.
    const meters = $$(".w-sys .meter i", desk), vals = $$(".w-sys .v", desk);
    const wobble = () => meters.forEach((m, i) => {
      const base = [34, 58, 71][i], v = Math.round(base + (Math.random() - .5) * 18);
      m.style.width = v + "%"; vals[i].textContent = v + " %";
    });
    wobble(); setInterval(wobble, 2200);

    // Une appli qui s'ouvre puis se ferme : la barre « Dock » s'adapte.
    const bar = $(".bar", desk);
    setInterval(() => {
      const extra = $(".ico.tmp", bar);
      if (extra) { extra.remove(); return; }
      const ico = document.createElement("i");
      ico.className = "ico i3 on new tmp";
      bar.appendChild(ico);
    }, 5200);

    // Inclinaison 3D légère au survol.
    if (fine && !reduce) {
      root.addEventListener("pointermove", e => {
        const r = desk.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        desk.style.setProperty("--tilt-y", x * 5 + "deg");
        desk.style.setProperty("--tilt-x", -y * 4 + "deg");
      });
      root.addEventListener("pointerleave", () => { desk.style.setProperty("--tilt-y", "0deg"); desk.style.setProperty("--tilt-x", "0deg"); });
    }

    // Pas d'animation automatique quand le bureau n'est pas visible (économie de batterie).
    new IntersectionObserver(([e]) => { if (e.isIntersecting) startAuto(); else clearInterval(timer); }).observe(desk);
    apply(0);
  }

  /* ---------- Vitrine collante : l'île change avec le texte ---------- */
  const steps = $$(".step");
  const panes = $$(".pane");
  const tabs = $$(".sticky .tabs span");
  if (steps.length && panes.length) {
    const show = i => {
      steps.forEach((s, j) => s.classList.toggle("active", j === i));
      panes.forEach((p, j) => p.classList.toggle("on", j === i));
      tabs.forEach((t, j) => t.classList.toggle("on", j === i));
    };
    const so = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) show(steps.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(s => so.observe(s));
    show(0);
    // Paroles synchronisées.
    const ly = $$(".pane .ly span");
    let k = 0;
    if (ly.length) setInterval(() => { ly.forEach((s, j) => s.classList.toggle("cur", j === k % ly.length)); k++; }, 1800);
    // Minuteur.
    const fg = $(".timer .fg"), tb = $(".timer .ring b");
    if (fg && tb) {
      let s = 25 * 60;
      setInterval(() => {
        s = s <= 0 ? 25 * 60 : s - 7;
        tb.textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
        fg.style.strokeDashoffset = String(283 * (s / 1500));
      }, 1000);
    }
  }

  /* ---------- Démo barre des tâches dans la grille ---------- */
  const vbar = $(".v-bar");
  if (vbar) {
    const modes = [["dock", "Dock"], ["full", "Verre"], ["clear", "Transparente"]];
    let m = 0;
    const icons = $$(".tb i", vbar), labels = $$(".mode span", vbar);
    setInterval(() => {
      m = (m + 1) % modes.length;
      vbar.dataset.m = modes[m][0];
      labels.forEach((l, j) => l.classList.toggle("on", j === m));
      icons.forEach((ic, j) => ic.classList.toggle("hidden", j >= 4 && m === 0 && Math.random() > .5));
    }, 2600);
  }
  const ring = $(".ring2");
  if (ring) setInterval(() => ring.style.setProperty("--p", 55 + Math.round(Math.random() * 40) + "%"), 2400);

  /* ---------- QR code décoratif (motif fixe, ce n'est pas un vrai lien) ---------- */
  const qr = $("#qr");
  if (qr) {
    let seed = 7, cells = "";
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const finder = (x, y) => [[0, 0], [6, 0], [0, 6]].some(([fx, fy]) => x >= fx && x < fx + 3 && y >= fy && y < fy + 3);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) cells += `<i${finder(x, y) || rnd() > .48 ? "" : ' class="o"'}></i>`;
    qr.innerHTML = cells;
  }

  /* ---------- Année du pied de page ---------- */
  $$("[data-year]").forEach(e => { e.textContent = new Date().getFullYear(); });
})();
