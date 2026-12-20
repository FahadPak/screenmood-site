/* ScreenMood — interactions du site. Sans dépendance, chargé en defer. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const EN = document.documentElement.lang === "en";
  const tr = (fr, en) => (EN ? en : fr);
  const LOC = EN ? "en-GB" : "fr-FR";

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

  /* ---------- Motion : titre lettre par lettre, mots des titres, lumière, cartes 3D ---------- */
  if (!reduce) {
    const first = $(".hero h1 .line:first-child > span");
    if (first) {
      let k = 0;
      first.innerHTML = first.textContent.split(/(\s+)/).map(w => /^\s+$/.test(w) ? w :
        `<span style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="ch" style="--i:${k++}">${c}</span>`).join("")}</span>`).join("");
    }
    const wrapWords = el => {
      let i = 0;
      const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(w); return; }
            const o = document.createElement("span"); o.className = "wm";
            const s2 = document.createElement("span"); s2.textContent = w; s2.style.setProperty("--i", i++);
            o.append(s2); frag.append(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("grad-text")) walk(n);
        else if (n.nodeType === 1) { // garder le dégradé continu : on anime le bloc entier
          const o = document.createElement("span"); o.className = "wm";
          n.replaceWith(o); o.append(n); n.style.setProperty("--i", i++); n.style.display = "inline-block";
          n.style.transform = "translateY(105%)"; n.style.transition = "transform 1s var(--ease-out)"; n.style.transitionDelay = `calc(.1s + ${i} * .055s)`;
          n.classList.add("wm-g");
        }
      });
      walk(el);
    };
    $$(".sec-head h2, .final h2").forEach(wrapWords);
    const st = document.createElement("style"); st.textContent = ".in .wm-g{transform:none!important}"; document.head.append(st);

    if (fine) {
      const spot = $(".spot");
      $$(".card").forEach(c => {
        c.addEventListener("pointermove", e => {
          const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          c.style.setProperty("--ry", x * 7 + "deg"); c.style.setProperty("--rx", -y * 7 + "deg");
        });
        c.addEventListener("pointerleave", () => { c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg"); });
      });
    }

  }

  if (!reduce) {
    const dk = $("#desk");
    if (dk) {
      dk.classList.add("tilted");
      new IntersectionObserver(([e], o) => { if (e.intersectionRatio > .35) { dk.classList.remove("tilted"); o.disconnect(); } }, { threshold: [0, .35] }).observe(dk);
    }
    const mq = $(".mq-wall");
    if (mq) new IntersectionObserver(([e]) => mq.classList.toggle("paused", !e.isIntersecting)).observe(mq);
  }

  /* ---------- Thèmes : voir les 9 ---------- */
  $("#tmore")?.addEventListener("click", () => $(".gallery")?.classList.add("all"));

  /* ---------- Avant / après ---------- */
  const ba = $("#ba");
  if (ba) {
    const range = ba.querySelector(".ba-range");
    const set = v => { ba.style.setProperty("--bap", v + "%"); ba.classList.toggle("hide-l", v < 18); ba.classList.toggle("hide-r", v > 82); };
    const vid = ba.querySelector(".cy-bg");
    if (vid && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      new IntersectionObserver(es => { es[0].isIntersecting ? vid.play().catch(() => {}) : vid.pause(); }, { threshold: .2 }).observe(ba);
    range.addEventListener("input", () => { ba.classList.remove("sweep"); set(range.value); });
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        ba.classList.add("sweep");
        const steps = [[200, 88], [1500, 14], [2800, 50]];
        steps.forEach(([t, v]) => setTimeout(() => { if (ba.classList.contains("sweep")) { set(v); range.value = v; } }, t));
        setTimeout(() => ba.classList.remove("sweep"), 4000);
      }, { threshold: .5 });
      io.observe(ba);
    }
  }

  /* ---------- Pas une maquette : on travaille sur le vrai bureau ---------- */
  const rs = $("#rs");
  if (rs) {
    if (reduce) rs.classList.add("live", "tags", "win");
    else {
      const ly = $(".rs-ly", rs), isl = $(".rs-isl", rs), itag = $(".rs-itag", rs);
      const tm = $(".rs-tm", rs), rc = $(".rs-rc", rs), ring = $(".rs-ring .p", rs);
      const words = EN ? ["Hold the light a little longer", "Evening falls over the city", "And everything gets softer"] : ["On garde la lumière encore un peu", "Le soir tombe sur la ville", "Et tout devient plus doux"];
      const tags = EN ? { music: "The island: your music and its lyrics", clip: "The island: what you copy stays here", timer: "The island: a focus timer", rec: "The island: record your screen" } : { music: "L'île : ta musique et ses paroles", clip: "L'île : ce que tu copies reste là", timer: "L'île : un minuteur pour te concentrer", rec: "L'île : enregistre ton écran" };
      let w = 0, timers = [], lyT, tick;
      const at = (ms, f) => timers.push(setTimeout(f, ms));
      const mode = m => {
        isl.dataset.m = m; clearInterval(tick);
        itag.textContent = tags[m]; itag.classList.remove("swap"); void itag.offsetWidth; itag.classList.add("swap");
        if (m === "timer") { let left = 1092; const f = () => { tm.textContent = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0"); ring.style.strokeDashoffset = 94.2 * (1 - left / 1500); left--; }; f(); tick = setInterval(f, 1000); }
        if (m === "rec") { let n = 0; const f = () => { rc.textContent = "00:" + String(n++).padStart(2, "0"); }; f(); tick = setInterval(f, 1000); }
      };
      const loop = () => {
        timers = [];
        rs.classList.remove("win", "isl", "sel");
        mode("music");
        at(500, () => rs.classList.add("tags"));
        at(2200, () => rs.classList.add("win"));
        at(4200, () => { rs.classList.add("isl"); lyT = setInterval(() => { w = (w + 1) % words.length; ly.textContent = words[w]; ly.classList.remove("swap"); void ly.offsetWidth; ly.classList.add("swap"); }, 2200); });
        at(7600, () => rs.classList.add("sel"));
        at(8200, () => { clearInterval(lyT); mode("clip"); });
        at(10200, () => rs.classList.remove("sel"));
        at(11400, () => mode("timer"));
        at(14600, () => mode("rec"));
        at(17800, () => { mode("music"); });
        at(19400, () => { rs.classList.remove("isl"); clearInterval(tick); });
        at(21200, () => rs.classList.remove("win"));
        at(22600, loop);
      };
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !timers.length) { rs.classList.add("live"); loop(); }
        else if (!e.isIntersecting && timers.length) { timers.forEach(clearTimeout); timers = []; clearInterval(lyT); clearInterval(tick); rs.classList.remove("win", "isl", "tags", "sel"); }
      }, { threshold: .35 }).observe(rs);
    }
  }

  /* ---------- Vidéothèque : filtres, lecture à l'écran seulement ---------- */
  const vgrid = $("#vgrid");
  if (vgrid) {
    const tiles = $$(".vt", vgrid), more = $("#vmore"), FIRST = 8;
    let cat = "all", expanded = false, firstShow = true;
    const vio = new IntersectionObserver(es => es.forEach(e => {
      const v = $("video", e.target);
      if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!reduce) v.play().catch(() => {}); }
      else v.pause();
    }), { rootMargin: "120px" });
    const show = () => {
      let n = 0, k = 0;
      tiles.forEach(t => {
        const match = cat === "all" || t.dataset.cat === cat;
        const vis = match && (cat !== "all" || expanded || n < FIRST);
        if (match) n++;
        const was = !t.classList.contains("hidden");
        t.classList.toggle("hidden", !vis);
        if (vis) { vio.observe(t); if (!reduce && !firstShow) { t.classList.remove("pop"); void t.offsetWidth; t.style.setProperty("--k", was ? 0 : k++); t.classList.add("pop"); } }
        else { vio.unobserve(t); $("video", t).pause(); }
      });
      if (more) more.parentElement.hidden = cat !== "all" || expanded;
      firstShow = false;
    };
    $$(".vchip").forEach(b => b.addEventListener("click", () => {
      $$(".vchip").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      cat = b.dataset.cat; show();
    }));
    more?.addEventListener("click", () => { expanded = true; show(); });
    show();
  }

  /* ---------- Apparition au défilement ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -10% 0px", threshold: .08 });
  // Les éléments d'un même groupe arrivent l'un après l'autre, en basculant légèrement vers l'avant.
  $$(".reveal").forEach(el => {
    const sib = [...el.parentElement.children].filter(x => x.classList.contains("reveal"));
    if (sib.length > 2 && !el.style.getPropertyValue("--d")) el.style.setProperty("--d", (sib.indexOf(el) % 6) * .08 + "s");
    if (sib.length > 2) el.classList.add("tilt-in");
  });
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
    // Fond par thème : une vidéo assortie, sinon le dégradé animé du thème (comme dans l'appli).
    const WALL = { "cyberpunk": "150883", "gaming": "67358", "deep-focus": "382582", "tokyo-night": "204926" };
    const vids = $$(".wv", desk);
    let vOn = 0;
    const swapWall = i => {
      if (!vids.length) return;
      const id = WALL[THEMES[i].id], cur = vids[vOn];
      if (!id) { vids.forEach(v => { v.classList.toggle("on", false); setTimeout(() => { if (!v.classList.contains("on")) v.pause(); }, 1100); }); return; }
      if (cur.src.endsWith("hero-" + id + ".mp4")) { cur.classList.add("on"); if (!reduce) cur.play().catch(() => {}); return; }
      const nxt = vids[1 - vOn];
      nxt.poster = "/assets/media/hero-" + id + ".webp";
      nxt.src = "/assets/media/hero-" + id + ".mp4";
      if (!reduce) nxt.play().catch(() => {});
      nxt.classList.add("on"); cur.classList.toggle("on", false);
      vOn = 1 - vOn;
      setTimeout(() => { if (!cur.classList.contains("on")) cur.pause(); }, 1100);
    };
    // Les widgets surgissent un par un à l'arrivée.
    $$(".widget", desk).forEach((w, k) => w.style.setProperty("--k", k));
    if (!reduce) { desk.classList.add("intro"); setTimeout(() => desk.classList.remove("intro"), 3500); }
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
      swapWall(i);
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
    const startAuto = () => { clearInterval(timer); if (auto) timer = setInterval(next, 6500); };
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

    // L'île joue toute seule : elle s'ouvre sur la musique et les paroles, les réglages rapides, le presse-papiers,
    // et entre deux affiche ses alertes compactes (charge, minuteur, enregistrement).
    if (!reduce) {
      const mb = $(".meta b", island), ms = $(".meta span", island);
      const music = [mb.textContent, ms.textContent];
      const toggles = $$(".tg", island), vol = $(".vol", island), lum = $(".lum", island);
      let secs = 24 * 60 + 59, tt, k = 0, seqT, visible = false, hovering = false;
      const compact = (mode, a, b) => {
        island.dataset.panel = "music"; open(false);
        if (mode) island.dataset.mode = mode; else delete island.dataset.mode;
        mb.textContent = a; ms.textContent = b;
        island.classList.remove("alert"); void island.offsetWidth; island.classList.add("alert");
      };
      const panel = name => { delete island.dataset.mode; mb.textContent = music[0]; ms.textContent = music[1]; island.dataset.panel = name; open(true); };
      const timerText = () => tr("Concentration ", "Focus ") + Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0");
      const SEQ = [
        [() => panel("music"), 5200],
        [() => compact(null, music[0], music[1]), 2000],
        [() => compact("charge", tr("En charge · 87 %", "Charging · 87%"), tr("Il reste 25 min", "25 min left")), 2600],
        [() => { panel("qs"); setTimeout(() => { toggles[2]?.classList.add("on"); const t = toggles[2] && $("small", toggles[2]); if (t) t.textContent = tr("Activé", "On"); vol?.style.setProperty("--v", "82%"); }, 900);
                 setTimeout(() => { toggles[3]?.classList.add("on"); const t = toggles[3] && $("small", toggles[3]); if (t) t.textContent = tr("Activé", "On"); lum?.style.setProperty("--v", "40%"); }, 1900); }, 4200],
        [() => { compact("timer", timerText(), tr("Minuteur", "Timer"));
                 clearInterval(tt); tt = setInterval(() => { secs = secs > 0 ? secs - 1 : 1499; if (island.dataset.mode === "timer") mb.textContent = timerText(); island.style.setProperty("--tp", (secs / 1500 * 100) + "%"); }, 1000); }, 2800],
        [() => { toggles[2]?.classList.remove("on"); toggles[3]?.classList.remove("on"); if (toggles[2]) $("small", toggles[2]).textContent = tr("Coupé", "Muted"); if (toggles[3]) $("small", toggles[3]).textContent = tr("Désactivé", "Off"); vol?.style.setProperty("--v", "55%"); lum?.style.setProperty("--v", "70%"); panel("clip"); }, 3800],
        [() => compact("rec", tr("Enregistrement 00:12", "Recording 00:12"), tr("Écran entier", "Full screen")), 2600],
      ];
      const run = () => {
        clearTimeout(seqT);
        if (!visible || hovering) return;
        const [fn, d] = SEQ[k % SEQ.length]; k++;
        fn(); seqT = setTimeout(run, d);
      };
      island.addEventListener("mouseenter", () => { hovering = true; clearTimeout(seqT); delete island.dataset.mode; island.dataset.panel = "music"; mb.textContent = music[0]; ms.textContent = music[1]; });
      island.addEventListener("mouseleave", () => { hovering = false; seqT = setTimeout(run, 1500); });
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) seqT = setTimeout(run, k ? 600 : 1400); else clearTimeout(seqT); }).observe(desk);
    }

    // Paroles fictives qui défilent dans l'île ouverte.
    const lyric = $(".lyric", desk);
    const lines = EN ? ["Neon lights wake up the city", "We drive without knowing where", "The night still belongs to us", "And the screen changes colour"] : ["Les néons s'allument sur la ville", "On roule sans savoir où l'on va", "La nuit nous appartient encore", "Et l'écran change de couleur"];
    let li = 0;
    const lyric2 = $(".lyric2", desk);
    if (lyric) setInterval(() => { li++; lyric.innerHTML = `<span>${lines[li % lines.length]}</span>`; if (lyric2) lyric2.textContent = lines[(li + 1) % lines.length]; }, 2600);

    // Horloge, date et calendrier réels.
    const clock = $(".time", desk), date = $(".date", desk), tray = $(".tray", desk);
    const fmtT = new Intl.DateTimeFormat(LOC, { hour: "2-digit", minute: "2-digit" });
    const fmtD = new Intl.DateTimeFormat(LOC, { weekday: "long", day: "numeric", month: "long" });
    const fmtS = new Intl.DateTimeFormat(LOC, { day: "2-digit", month: "2-digit", year: "numeric" });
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
      let html = `<div class="m">${new Intl.DateTimeFormat(LOC, { month: "long", year: "numeric" }).format(d)}</div><div class="g">`;
      html += (EN ? ["M", "T", "W", "T", "F", "S", "S"] : ["L", "M", "M", "J", "V", "S", "D"]).map(x => `<span class="h">${x}</span>`).join("");
      html += "<span></span>".repeat(first);
      for (let i = 1; i <= days; i++) html += `<span${i === d.getDate() ? ' class="today"' : ""}>${i}</span>`;
      cal.innerHTML = html + "</div>";
    }
    // Statistiques qui bougent : anneaux, courbe du processeur, GPU et réseau.
    const rings = $$(".w-sys .ring", desk), line = $(".w-sys .spark polyline", desk), area = $(".w-sys .spark .area", desk);
    const gpu = $(".w-sys .gpu", desk), net = $(".w-sys .net", desk);
    const hist = Array.from({ length: 24 }, () => 30 + Math.random() * 30);
    const wobble = () => {
      rings.forEach((r, i) => {
        const base = [34, 58, 71][i], v = Math.max(4, Math.min(99, Math.round(base + (Math.random() - .5) * (i === 2 ? 4 : 30))));
        r.style.setProperty("--p", v); $(".v", r).textContent = v;
        if (i === 0) { hist.shift(); hist.push(v); }
      });
      const pts = hist.map((v, k) => `${(k / (hist.length - 1) * 100).toFixed(1)},${(22 - v / 100 * 20).toFixed(1)}`);
      if (line) line.setAttribute("points", pts.join(" "));
      if (area) area.setAttribute("d", `M0,22 L${pts.join(" L")} L100,22 Z`);
      if (gpu) gpu.textContent = Math.round(38 + Math.random() * 9) + "°C";
      if (net) net.textContent = (4 + Math.random() * 20).toFixed(1).replace(".", EN ? "." : ",") + tr(" Mo/s", " MB/s");
    };
    wobble(); setInterval(wobble, 1400);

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
    apply(0); toast.classList.toggle("show", false); ripple.classList.toggle("go", false);

  }

  /* ---------- Vitrine collante : l'île change avec le texte ---------- */
  const steps = $$(".step");
  const panes = $$(".pane");
  const tabs = $$(".sticky .tabs span");
  if (steps.length && panes.length) {
    const isl = $(".sticky-isl"), tabRow = $(".sticky .tabs");
    let cur = -1;
    const show = i => {
      if (i === cur || i < 0) return;
      steps.forEach((s, j) => s.classList.toggle("active", j === i));
      panes.forEach((p, j) => { p.classList.toggle("out", j < i); p.classList.toggle("on", j === i); });
      tabs.forEach((t, j) => t.classList.toggle("on", j === i));
      tabRow?.style.setProperty("--ti", i);
      if (cur >= 0 && isl && !reduce) { isl.classList.remove("bump"); void isl.offsetWidth; isl.classList.add("bump"); }
      cur = i;
    };
    const so = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) show(steps.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach(s => so.observe(s));
    show(0);
    // Paroles synchronisées.
    const ly = $$(".pane .ly span");
    let k = 0;
    const lyIn = $(".pane .ly-in");
    const sing = () => { const n = k % ly.length; ly.forEach((s, j) => s.classList.toggle("cur", j === n)); lyIn?.style.setProperty("--ln", n); k++; };
    let demo = null;
    const startDemo = () => { if (!reduce && !demo) demo = setInterval(sing, 1900); };
    if (ly.length) { sing(); startDemo(); }
    // Le vrai morceau : on l'écoute en cliquant, les paroles suivent la musique.
    const song = $(".sticky .song"), lp = $(".sticky .lplay"), stk = $(".sticky"), cv = $(".pane .cv"), pb = $(".pane .pbar");
    if (song && lp) {
      const T = ly.map(s => parseFloat(s.dataset.t));
      let ctx, an, buf, raf, last = -2;
      const show = n => { ly.forEach((s, j) => s.classList.toggle("cur", j === n)); lyIn?.style.setProperty("--ln", Math.max(n, 0)); };
      const tick = () => {
        const t = song.currentTime, d = song.duration || 57;
        pb?.style.setProperty("--pp", (t / d * 100).toFixed(1) + "%");
        let n = -1; T.forEach((x, j) => { if (t >= x - .05) n = j; });
        if (n !== last) { last = n; const nx = T[n + 1] ?? d; stk.style.setProperty("--sd", Math.max(nx - (T[n] ?? 0), 1).toFixed(2) + "s"); show(n); }
        if (an) {
          an.getByteFrequencyData(buf);
          let e = 0; for (let i = 1; i < 6; i++) e += buf[i];
          const v = Math.max(0, e / (5 * 255) - .45) / .55;
          cv?.style.setProperty("--beat", (1 + v * .07).toFixed(3)); cv?.style.setProperty("--glow", v.toFixed(2));
        }
        raf = requestAnimationFrame(tick);
      };
      const setOn = on => {
        lp.setAttribute("aria-pressed", String(on)); $("span", lp).textContent = on ? "Pause" : tr("Écouter", "Listen");
        lp.setAttribute("aria-label", on ? tr("Mettre en pause", "Pause") : tr("Écouter le morceau", "Play the song"));
        stk.classList.toggle("playing", on);
        if (on) { clearInterval(demo); demo = null; last = -2; cancelAnimationFrame(raf); tick(); }
        else { cancelAnimationFrame(raf); cv?.style.setProperty("--beat", 1); cv?.style.setProperty("--glow", 0); startDemo(); }
      };
      lp.addEventListener("click", async () => {
        if (!song.paused) { song.pause(); return; }
        try {
          if (!ctx) {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
            an = ctx.createAnalyser(); an.fftSize = 256; buf = new Uint8Array(an.frequencyBinCount);
            ctx.createMediaElementSource(song).connect(an); an.connect(ctx.destination);
          }
          if (ctx.state === "suspended") await ctx.resume();
        } catch { an = null; }
        song.volume = .8; song.play();
      });
      song.addEventListener("play", () => setOn(true));
      song.addEventListener("pause", () => setOn(false));
      // On coupe le son quand on quitte la section.
      new IntersectionObserver(([e]) => { if (!e.isIntersecting && !song.paused) song.pause(); }).observe($("#fonctionnalites") || $("#features") || stk);
    }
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
    const modes = [["dock", "Dock"], ["full", tr("Verre", "Glass")], ["clear", tr("Transparente", "Clear")]];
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
