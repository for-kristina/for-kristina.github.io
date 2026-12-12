(() => {
  "use strict";

  const C = window.CONTENT || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const el = {
    bg: $("#bg"),
    progress: $("#progressBar"),
    stage: $("#stage"),
    heroTitle: $("#heroTitle"),
    letterSlide: $("#letterSlide"),
    envelope: $("#envelope"),
    envelopeName: $("#envelopeName"),
    letterWrap: $("#letterWrap"),
    paperHost: $("#paperHost"),
    petals: $("#petals"),
    notes: $("#notes"),
    reasonsList: $("#reasonsList"),
    promisesList: $("#promisesList"),
    finalAsk: $("#finalAsk"),
    noLink: $("#noLink"),
    noOutcome: $("#noOutcome"),
    noKicker: $("#noKicker"),
    noTitle: $("#noTitle"),
    noText: $("#noText"),
    noBack: $("#noBack"),
    finalSlide: $("#finalSlide"),
    finalQuestion: $("#finalQuestion"),
    finalNote: $("#finalNote"),
    choices: $("#choices"),
    yesBtn: $("#yesBtn"),
    noBtn: $("#noBtn"),
    hearts: $("#hearts"),
    nav: $("#nav"),
    nextBtn: $("#nextBtn"),
    tg: $("#tg"),
    tgText: $("#tgText"),
    tgLink: $("#tgLink"),
    tgSmall: $("#tgSmall"),
    tgClose: $("#tgClose"),
    tgAgain: $("#tgAgain"),
    music: $("#music"),
    musicBtn: $("#musicBtn"),
    soundHint: $("#soundHint"),
  };

  const deck = {
    slides: [],
    current: 0,
    letterIndex: -1,
    finalIndex: -1,
  };

  /* ==========================================================
     фон: сердце из частиц
     ========================================================== */

  function initHeartCanvas() {
    const canvas = el.bg;
    if (!canvas || reduceMotion) return null;

    const ctx = canvas.getContext("2d");
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const COUNT = window.innerWidth < 640 ? 420 : 760;

    let w = 0;
    let h = 0;
    let particles = [];
    let start = performance.now();
    let raf = 0;
    let visible = true;

    const insideHeart = (x, y) => {
      const a = x * x + y * y - 1;
      return a * a * a - x * x * y * y * y <= 0;
    };

    function makeParticle() {
      let hx = 0;
      let hy = 0;
      let guard = 0;
      do {
        hx = Math.random() * 2.6 - 1.3;
        hy = Math.random() * 2.7 - 1.35;
        guard++;
      } while (!insideHeart(hx, hy) && guard < 200);

      return {
        hx,
        hy,
        sx: Math.random(),
        sy: Math.random(),
        delay: Math.random() * 1.1,
        alpha: 0.35 + Math.random() * 0.65,
        size: 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 1.1,
        amp: 1.5 + Math.random() * 4,
        hue: Math.random(),
      };
    }

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * DPR);
      canvas.height = Math.floor(h * DPR);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      particles = Array.from({ length: COUNT }, makeParticle);
      start = performance.now();
    }

    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    function draw(now) {
      const t = (now - start) / 1000;

      if (now - start < 9000) {
        canvas.style.opacity = String(clamp((now - start) / 900, 0, 1));
      }

      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h * 0.46;
      const R = Math.min(w, h) * (w < 640 ? 0.34 : 0.3);
      const breathe = 1 + Math.sin(t * 0.85) * 0.012;

      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.1);
      glow.addColorStop(0, "rgba(201, 85, 106, 0.15)");
      glow.addColorStop(0.45, "rgba(140, 50, 80, 0.06)");
      glow.addColorStop(1, "rgba(11, 9, 16, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const k = clamp((t - p.delay) / 1.7, 0, 1);
        const e = easeOut(k);

        const startX = p.sx * w;
        const startY = p.sy * h;
        const targetX = cx + p.hx * R * breathe;
        const targetY = cy - p.hy * R * breathe;

        const x = startX + (targetX - startX) * e + Math.sin(t * p.speed + p.phase) * p.amp * e;
        const y = startY + (targetY - startY) * e + Math.cos(t * p.speed * 0.8 + p.phase) * p.amp * e;

        const alpha = p.alpha * e;
        if (alpha <= 0.01) continue;

        const warm = p.hue > 0.72;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = warm
          ? `rgba(244, 199, 207, ${alpha * 0.9})`
          : `rgba(224, 112, 132, ${alpha})`;
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    raf = requestAnimationFrame(draw);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else if (visible) {
        start = performance.now() - 5000;
        raf = requestAnimationFrame(draw);
      }
    });

    return {
      setVisible(value) {
        if (value === visible) return;
        visible = value;
        canvas.style.opacity = value ? "1" : "0";
        cancelAnimationFrame(raf);
        if (value) {
          start = performance.now() - 5000;
          raf = requestAnimationFrame(draw);
        }
      },
    };
  }

  /* ==========================================================
     лепестки
     ========================================================== */

  function initPetals() {
    const host = el.petals;
    if (!host || reduceMotion) return;

    const count = window.innerWidth < 640 ? 13 : 22;
    for (let i = 0; i < count; i++) {
      const petal = document.createElement("span");
      petal.className = "petal";
      petal.style.left = `${(Math.random() * 100).toFixed(2)}%`;
      petal.style.setProperty("--size", `${(9 + Math.random() * 12).toFixed(1)}px`);
      petal.style.setProperty("--sway", `${Math.round(20 + Math.random() * 80)}px`);
      petal.style.setProperty("--rot", `${Math.round(Math.random() * 360)}deg`);
      petal.style.animationDuration = `${(24 + Math.random() * 18).toFixed(1)}s`;
      petal.style.animationDelay = `${(-Math.random() * 42).toFixed(1)}s`;
      host.appendChild(petal);
    }
  }

  /* ==========================================================
     тексты и карточки
     ========================================================== */

  function initHero() {
    const hero = C.hero || {};
    if (C.pageTitle) document.title = C.pageTitle;
    if (hero.title && el.heroTitle) el.heroTitle.innerHTML = hero.title;
  }

  function buildLineSlides() {
    const lines = Array.isArray(C.lines) ? C.lines : [];
    lines.forEach((text) => {
      const slide = document.createElement("section");
      slide.className = "slide slide--line";
      const p = document.createElement("p");
      p.className = "lineText";
      p.textContent = text;
      slide.appendChild(p);
      el.stage.insertBefore(slide, el.letterSlide);
    });
  }

  const ICONS = {
    heart:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9a3.8 3.8 0 0 1 7-2 3.8 3.8 0 0 1 7 2c0 4.6-7 9-7 9Z"/></svg>',
    chat:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a7 7 0 0 1-10.3 6.2L5 20l1.8-4.4A7 7 0 1 1 20 12Z"/></svg>',
    ear:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10a4 4 0 1 1 8 0c0 3-2 4-3 5.5S12 19 10 19"/><path d="M12 13.5a2 2 0 0 0 2-2"/></svg>',
    clock:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/></svg>',
    star:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4 2.2 5 5.3.5-4 3.6 1.2 5.2L12 15.6 7.3 18.3l1.2-5.2-4-3.6 5.3-.5L12 4Z"/></svg>',
  };

  function buildNotes() {
    if (!el.notes || !Array.isArray(C.memories)) return;

    C.memories.forEach((m, i) => {
      const card = document.createElement("article");
      card.className = "note";
      card.style.setProperty("--i", String(i));

      const date = document.createElement("p");
      date.className = "note__date";
      date.textContent = m.date || "";

      const title = document.createElement("h3");
      title.className = "note__title";
      title.textContent = m.title || "";

      const text = document.createElement("p");
      text.className = "note__text";
      text.textContent = m.text || "";

      card.append(date, title, text);
      el.notes.appendChild(card);
    });
  }

  function buildReasons() {
    if (!el.reasonsList || !Array.isArray(C.reasons)) return;

    C.reasons.forEach((text, i) => {
      const li = document.createElement("li");
      li.dataset.n = String(i + 1);
      if (C.highlightReason && i + 1 === Number(C.highlightReason)) {
        li.classList.add("is-highlight");
      }
      li.textContent = text;
      el.reasonsList.appendChild(li);
    });
  }

  function buildPromises() {
    if (!el.promisesList || !Array.isArray(C.promises)) return;

    C.promises.forEach((p, i) => {
      const li = document.createElement("li");
      li.className = "promise";
      li.style.setProperty("--i", String(i));

      const icon = document.createElement("span");
      icon.className = "promise__icon";
      icon.innerHTML = ICONS[p.icon] || ICONS.heart;

      const body = document.createElement("div");
      const title = document.createElement("h3");
      title.className = "promise__title";
      title.textContent = p.title || "";
      const text = document.createElement("p");
      text.className = "promise__text";
      text.textContent = p.text || "";
      body.append(title, text);

      li.append(icon, body);
      el.promisesList.appendChild(li);
    });
  }

  /* ==========================================================
     живой фон: мягкие пятна света и звёздная пыль
     ========================================================== */

  const ORB_SPOTS = [
    [4, 6, 52],
    [74, 2, 44],
    [6, 74, 56],
    [72, 70, 46],
    [38, -12, 40],
  ];

  function buildBackgroundFX() {
    $$(".slide", el.stage).forEach((slide) => {
      if (slide.classList.contains("slide--hero")) return;

      const night = slide.classList.contains("slide--line") || slide.classList.contains("slide--final");
      const fx = document.createElement("div");
      fx.className = `fx ${night ? "fx--night" : "fx--day"}`;
      fx.setAttribute("aria-hidden", "true");

      const orbs = night ? 2 : 3;
      for (let i = 0; i < orbs; i++) {
        const spot = ORB_SPOTS[i % ORB_SPOTS.length];
        const orb = document.createElement("i");
        orb.className = "orb";
        orb.style.left = `calc(${spot[0]}% + ${Math.round(Math.random() * 6 - 3)}%)`;
        orb.style.top = `calc(${spot[1]}% + ${Math.round(Math.random() * 6 - 3)}%)`;
        orb.style.width = `${spot[2]}vw`;
        orb.style.setProperty("--dx", `${Math.round(24 + Math.random() * 50)}px`);
        orb.style.setProperty("--dy", `${Math.round(-30 - Math.random() * 40)}px`);
        orb.style.animationDuration = `${(38 + Math.random() * 26).toFixed(0)}s`;
        orb.style.animationDelay = `${(-Math.random() * 30).toFixed(0)}s`;
        orb.style.opacity = String(0.24 + Math.random() * 0.16);
        fx.appendChild(orb);
      }

      if (night) {
        const stars = window.innerWidth < 640 ? 18 : 30;
        for (let i = 0; i < stars; i++) {
          const star = document.createElement("i");
          star.className = "star";
          star.style.left = `${(Math.random() * 100).toFixed(2)}%`;
          star.style.top = `${(Math.random() * 100).toFixed(2)}%`;
          const size = 1 + Math.random() * 1.8;
          star.style.width = `${size.toFixed(1)}px`;
          star.style.height = `${size.toFixed(1)}px`;
          star.style.animationDuration = `${(4 + Math.random() * 6).toFixed(1)}s`;
          star.style.animationDelay = `${(-Math.random() * 8).toFixed(1)}s`;
          star.style.opacity = String(0.12 + Math.random() * 0.3);
          fx.appendChild(star);
        }
      }

      if (slide.classList.contains("slide--line")) {
        const echo = document.createElement("div");
        echo.className = "heartEcho";
        echo.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path d="M12 21s-7.5-4.7-7.5-9.6A4.2 4.2 0 0 1 12 8a4.2 4.2 0 0 1 7.5 3.4C19.5 16.3 12 21 12 21z" ' +
          'fill="none" stroke="currentColor" stroke-width="0.14" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        fx.appendChild(echo);
      }

      const dustCount = night ? 9 : 18;
      for (let i = 0; i < dustCount; i++) {
        const dust = document.createElement("i");
        dust.className = "dust";
        dust.style.left = `${(Math.random() * 100).toFixed(2)}%`;
        dust.style.top = `${(Math.random() * 100).toFixed(2)}%`;
        const size = 1.6 + Math.random() * 2.6;
        dust.style.width = `${size.toFixed(1)}px`;
        dust.style.height = `${size.toFixed(1)}px`;
        dust.style.setProperty("--dx", `${Math.round(Math.random() * 36 - 18)}px`);
        dust.style.setProperty("--dy", `${Math.round(-20 - Math.random() * 34)}px`);
        dust.style.animationDuration = `${(18 + Math.random() * 16).toFixed(0)}s`;
        dust.style.animationDelay = `${(-Math.random() * 30).toFixed(0)}s`;
        dust.style.opacity = String(night ? 0.16 + Math.random() * 0.2 : 0.2 + Math.random() * 0.25);
        fx.appendChild(dust);
      }

      if (!night) {
        const motes = window.innerWidth < 640 ? 5 : 8;
        for (let i = 0; i < motes; i++) {
          const mote = document.createElement("span");
          mote.className = "heartMote";
          mote.textContent = Math.random() > 0.4 ? "♥" : "♡";
          mote.style.left = `${(Math.random() * 100).toFixed(2)}%`;
          mote.style.top = `${(Math.random() * 100).toFixed(2)}%`;
          mote.style.fontSize = `${(10 + Math.random() * 12).toFixed(0)}px`;
          mote.style.opacity = String(0.1 + Math.random() * 0.12);
          mote.style.setProperty("--dx", `${Math.round(Math.random() * 44 - 22)}px`);
          mote.style.setProperty("--dy", `${Math.round(-30 - Math.random() * 40)}px`);
          mote.style.animationDuration = `${(22 + Math.random() * 16).toFixed(0)}s`;
          mote.style.animationDelay = `${(-Math.random() * 30).toFixed(0)}s`;
          fx.appendChild(mote);
        }
      }

      slide.prepend(fx);
    });
  }

  /* ==========================================================
     письмо: 3 страницы на бумаге
     ========================================================== */

  function initLetter(onOpen) {
    const letter = C.letter || {};
    if (el.envelopeName) el.envelopeName.textContent = letter.envelopeName || "";

    const paras = Array.isArray(letter.paragraphs) ? letter.paragraphs.slice() : [];
    const chunks = [];
    for (let i = 0; i < paras.length; i += 2) chunks.push(paras.slice(i, i + 2));
    if (!chunks.length) chunks.push([]);

    chunks.forEach((chunk, pageIndex) => {
      const page = document.createElement("article");
      page.className = "paper";
      if (pageIndex === 0) page.classList.add("paper--first");

      if (pageIndex === 0) {
        const date = document.createElement("p");
        date.className = "paper__date";
        date.textContent = C.letterDate || "";

        const to = document.createElement("p");
        to.className = "paper__to";
        to.textContent = letter.to || "";

        page.append(date, to);
      }

      const body = document.createElement("div");
      body.className = "paper__body";
      chunk.forEach((text) => {
        const p = document.createElement("p");
        p.textContent = text;
        body.appendChild(p);
      });
      page.appendChild(body);

      if (pageIndex === chunks.length - 1) {
        const sign = document.createElement("p");
        sign.className = "paper__sign";
        sign.textContent = letter.signature || "";
        page.appendChild(sign);
      }

      const num = document.createElement("p");
      num.className = "paper__num";
      num.textContent = `${pageIndex + 1} / ${chunks.length}`;
      page.appendChild(num);

      el.paperHost.appendChild(page);
    });

    const pages = $$(".paper", el.paperHost);
    let opened = false;
    let busy = false;
    let pageIndex = 0;

    function show(index) {
      pageIndex = index;
      pages.forEach((page, i) => page.classList.toggle("is-visible", i === index));
    }

    function open() {
      if (opened || busy) return;
      busy = true;
      el.letterWrap.classList.add("is-opening");

      window.setTimeout(() => {
        el.letterWrap.classList.add("is-open");
        show(0);
        opened = true;
        busy = false;
        if (typeof onOpen === "function") onOpen();
      }, 560);
    }

    el.envelope.addEventListener("click", open);

    return {
      get opened() {
        return opened;
      },
      get pageIndex() {
        return pageIndex;
      },
      get pages() {
        return pages;
      },
      order: null,
      open,
      show,
      next() {
        if (pageIndex >= pages.length - 1) return false;
        show(pageIndex + 1);
        return true;
      },
    };
  }

  /* ==========================================================
     финал: да / нет
     ========================================================== */

  function initFinal() {
    const {
      yesBtn, noBtn, choices, finalQuestion, finalNote, hearts, tgAgain,
      finalAsk, noLink, noOutcome, noKicker, noTitle, noText, noBack: noBackBtn,
    } = el;
    if (!yesBtn || !noBtn || !choices) return null;

    const data = C.final || {};
    const MAGIC = 7;
    let dodges = 0;
    let loose = false;
    let gone = false;
    let armed = false;
    let armedTimer = 0;
    let scrollTimer = 0;
    let lastFlee = 0;

    yesBtn.textContent = (data.yes || "Да").trim();
    noBtn.textContent = (data.no || "Нет").trim();
    if (finalQuestion) finalQuestion.textContent = data.question || "Ты ко мне вернёшься?";

    function arm() {
      if (armed) return;
      window.clearTimeout(armedTimer);
      armedTimer = window.setTimeout(() => {
        armed = true;
      }, 700);
    }

    function makeLoose() {
      if (loose) return;
      const rect = noBtn.getBoundingClientRect();
      noBtn.style.left = `${rect.left}px`;
      noBtn.style.top = `${rect.top}px`;
      noBtn.classList.add("is-loose");
      loose = true;
    }

    function resetNo() {
      if (!loose || gone) return;
      noBtn.classList.remove("is-loose");
      noBtn.style.left = "";
      noBtn.style.top = "";
      noBtn.style.transform = "";
      loose = false;
    }

    function safeSpot(width, height) {
      const pad = 14;
      const yesRect = yesBtn.getBoundingClientRect();
      const avoid = [yesBtn, finalQuestion, el.musicBtn, el.soundHint, tgAgain]
        .filter((node) => node && !node.hidden)
        .map((node) => node.getBoundingClientRect());

      let best = { x: pad, y: pad, score: -1 };

      for (let attempt = 0; attempt < 40; attempt++) {
        const x = pad + Math.random() * Math.max(1, window.innerWidth - width - pad * 2);
        const y = pad + Math.random() * Math.max(1, window.innerHeight - height - pad * 2);

        const dx = x + width / 2 - (yesRect.left + yesRect.width / 2);
        const dy = y + height / 2 - (yesRect.top + yesRect.height / 2);
        const distance = Math.hypot(dx, dy);

        const hits = avoid.some(
          (r) =>
            !(
              x + width < r.left - 16 ||
              x > r.right + 16 ||
              y + height < r.top - 16 ||
              y > r.bottom + 16
            )
        );

        if (!hits && distance > best.score) {
          best = { x, y, score: distance };
        }
        if (best.score > Math.min(window.innerWidth, window.innerHeight) * 0.45) break;
      }

      return best;
    }

    function vanish() {
      gone = true;
      noBtn.classList.add("is-gone");
      window.setTimeout(() => {
        noBtn.hidden = true;
      }, 550);
      if (finalNote) {
        finalNote.textContent = data.vanishNote || "";
        finalNote.hidden = false;
      }
      if (noLink) noLink.hidden = false;
      yesBtn.classList.add("is-grown");
    }

    function showNoOutcome() {
      if (!noOutcome) return;
      if (noKicker) noKicker.textContent = data.noKicker || "";
      if (noTitle) noTitle.textContent = data.noTitle || "";
      if (noText) noText.textContent = data.noText || "";
      if (noBackBtn) noBackBtn.textContent = data.noBack || "я передумала";
      if (finalAsk) finalAsk.hidden = true;
      noOutcome.hidden = false;
      if (noBackBtn) noBackBtn.focus({ preventScroll: true });
    }

    function resetAsk() {
      if (noOutcome) noOutcome.hidden = true;
      if (finalAsk) finalAsk.hidden = false;
      if (noLink) noLink.hidden = true;
      if (tgAgain) tgAgain.hidden = true;

      choices.classList.remove("is-done");
      noBtn.hidden = true;
      noBtn.classList.remove("is-loose", "is-gone");
      noBtn.style.cssText = "";

      yesBtn.style.transform = "";
      yesBtn.classList.remove("is-grown");

      if (finalQuestion) {
        finalQuestion.textContent = data.question || "Ты ко мне вернёшься?";
        finalQuestion.style.opacity = "1";
        finalQuestion.style.transform = "none";
      }
      if (finalNote) {
        finalNote.textContent = data.backNote || "";
        finalNote.hidden = !data.backNote;
      }

      dodges = 0;
      gone = false;
      loose = false;
      armed = true;
      lastFlee = 0;
    }

    function flee(event) {
      const now = Date.now();
      if (now - lastFlee < 280) {
        if (event) event.preventDefault();
        return;
      }
      lastFlee = now;

      if (event) {
        if (event.type === "pointerdown") event.preventDefault();
        if (event.type === "click") event.preventDefault();
      }
      if (!armed || gone) return;

      if (dodges >= MAGIC) {
        resetNo();
        vanish();
        return;
      }

      makeLoose();

      dodges += 1;

      const phrases = Array.isArray(data.dodge) && data.dodge.length ? data.dodge : ["Подумай ещё"];
      noBtn.textContent = phrases[Math.min(dodges - 1, phrases.length - 1)];

      const shrink = Math.max(0.55, 1 - dodges * 0.07);
      const width = noBtn.offsetWidth;
      const height = noBtn.offsetHeight;
      const spot = safeSpot(width, height);

      noBtn.style.left = `${Math.round(spot.x)}px`;
      noBtn.style.top = `${Math.round(spot.y)}px`;
      noBtn.style.transform = `rotate(${(Math.random() * 18 - 9).toFixed(1)}deg) scale(${shrink.toFixed(2)})`;

      if (navigator.vibrate) navigator.vibrate(14);

      yesBtn.classList.remove("is-grown");
      void yesBtn.offsetWidth;
      yesBtn.classList.add("is-grown");
      yesBtn.style.transform = `scale(${(1 + dodges * 0.012).toFixed(3)})`;
    }

    noBtn.addEventListener("pointerdown", flee);
    noBtn.addEventListener("click", flee);
    if (window.matchMedia("(hover: hover)").matches) {
      noBtn.addEventListener("pointerenter", flee);
    }

    if (noLink) noLink.addEventListener("click", showNoOutcome);
    if (noBackBtn) noBackBtn.addEventListener("click", resetAsk);

    window.addEventListener(
      "resize",
      () => {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(resetNo, 200);
      },
      { passive: true }
    );

    function burst() {
      if (!hearts) return;
      const glyphs = ["♥", "❤", "♡", "❥"];
      const colors = ["#e07084", "#f0a6b3", "#c9556a", "#f6d3d9", "#d98d9c"];
      const amount = window.innerWidth < 640 ? 34 : 56;

      for (let i = 0; i < amount; i++) {
        const span = document.createElement("span");
        span.textContent = glyphs[Math.floor(Math.random() * glyphs.length)];
        span.style.left = `${Math.random() * 100}%`;
        span.style.fontSize = `${12 + Math.random() * 26}px`;
        span.style.color = colors[Math.floor(Math.random() * colors.length)];
        span.style.setProperty("--dx", `${(Math.random() * 22 - 11).toFixed(1)}vw`);
        span.style.setProperty("--rot", `${Math.round(Math.random() * 200 - 100)}deg`);
        span.style.setProperty("--s", `${(0.8 + Math.random() * 0.8).toFixed(2)}`);
        span.style.setProperty("--o", `${(0.55 + Math.random() * 0.45).toFixed(2)}`);
        span.style.animationDuration = `${(3.4 + Math.random() * 3).toFixed(2)}s`;
        span.style.animationDelay = `${(Math.random() * 1.2).toFixed(2)}s`;
        hearts.appendChild(span);
        window.setTimeout(() => span.remove(), 8000);
      }
    }

    function setInert(on) {
      [el.stage, el.nav, el.musicBtn, el.soundHint].forEach((node) => {
        if (node) node.inert = on;
      });
    }

    function openTelegram() {
      if (window.__pauseMusic) window.__pauseMusic();

      const tg = C.tg || {};
      if (el.tgText) el.tgText.textContent = tg.text || "";

      const link = (tg.link || "#").trim();
      const ready = link && link !== "#";

      if (el.tgLink) {
        el.tgLink.textContent = tg.button || "Открыть Telegram";
        el.tgLink.href = ready ? link : "#";
        el.tgLink.setAttribute("aria-disabled", ready ? "false" : "true");
        el.tgLink.addEventListener("click", (e) => {
          if (!ready) e.preventDefault();
        });
      }

      if (el.tgSmall) {
        el.tgSmall.textContent = ready ? "" : tg.small || "";
        el.tgSmall.hidden = ready;
      }

      if (el.tg) {
        setInert(true);
        el.tg.classList.add("is-open");
        el.tg.setAttribute("aria-hidden", "false");
        window.setTimeout(() => {
          if (el.tgClose) el.tgClose.focus({ preventScroll: true });
        }, 80);
      }
    }

    function closeTelegram() {
      if (!el.tg) return;
      el.tg.classList.remove("is-open");
      el.tg.setAttribute("aria-hidden", "true");

      if (el.stage) el.stage.inert = false;
      if (el.musicBtn) el.musicBtn.inert = false;
      if (el.soundHint) el.soundHint.inert = true;
      if (el.nav) el.nav.inert = el.nav.classList.contains("is-hidden");
      if (tgAgain) tgAgain.inert = false;

      window.setTimeout(() => {
        if (tgAgain && !tgAgain.hidden) {
          tgAgain.focus({ preventScroll: true });
        } else if (document.activeElement && document.activeElement.blur) {
          document.activeElement.blur();
        }
      }, 60);
    }

    if (el.tgClose) el.tgClose.addEventListener("click", closeTelegram);
    if (el.tg) {
      el.tg.addEventListener("click", (e) => {
        if (e.target === el.tg) closeTelegram();
      });
    }
    if (tgAgain) tgAgain.addEventListener("click", openTelegram);

    document.addEventListener("keydown", (e) => {
      if (!el.tg || !el.tg.classList.contains("is-open")) return;

      if (e.key === "Escape") {
        e.preventDefault();
        closeTelegram();
        return;
      }

      if (e.key !== "Tab") return;

      const items = [el.tgLink, el.tgClose].filter((n) => n && !n.hidden);
      if (!items.length) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !el.tg.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !el.tg.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    });

    yesBtn.addEventListener("click", () => {
      choices.classList.add("is-done");
      if (noBtn) noBtn.hidden = true;
      if (tgAgain) tgAgain.hidden = false;
      if (noLink) noLink.hidden = true;
      armed = true;

      if (data.yesTitle && finalQuestion) {
        finalQuestion.style.transition = "opacity .35s ease, transform .35s ease";
        finalQuestion.style.opacity = "0";
        finalQuestion.style.transform = "translateY(-8px)";
        window.setTimeout(() => {
          finalQuestion.textContent = data.yesTitle;
          finalQuestion.style.opacity = "1";
          finalQuestion.style.transform = "none";
        }, 360);
      }

      if (finalNote) {
        finalNote.textContent = data.yesNote || "";
        finalNote.hidden = !data.yesNote;
      }

      burst();
      if (navigator.vibrate) navigator.vibrate([12, 40, 90]);
      window.setTimeout(openTelegram, 2400);
    });

    return { arm };
  }

  /* ==========================================================
     музыка: зацикленный трек с 35-й секунды
     ========================================================== */

  function initMusic() {
    const audio = el.music;
    const btn = el.musicBtn;
    const hint = el.soundHint;
    if (!audio || !btn) return;
    if (hint) hint.inert = true;

    const TARGET = 0.38;
    let playing = false;
    let starting = false;
    let session = 0;
    let fadeRaf = 0;

    audio.volume = 0;
    audio.loop = true;

    const seekToBody = () => {
      if (audio.readyState >= 1 && audio.currentTime < 0.05) {
        audio.currentTime = 3.16;
      }
    };

    audio.addEventListener("loadedmetadata", seekToBody, { once: true });
    if (audio.readyState >= 1) seekToBody();

    function fadeTo(value, duration) {
      cancelAnimationFrame(fadeRaf);
      const from = audio.volume;
      const t0 = performance.now();

      const step = (now) => {
        const p = clamp((now - t0) / duration, 0, 1);
        audio.volume = from + (value - from) * p;
        if (p < 1) fadeRaf = requestAnimationFrame(step);
      };
      fadeRaf = requestAnimationFrame(step);
    }

    function setPlaying(value) {
      playing = value;
      btn.classList.toggle("is-on", value);
      btn.setAttribute("aria-pressed", String(value));
      btn.setAttribute("aria-label", value ? "Выключить музыку" : "Включить музыку");
      if (value && hint) {
        hint.classList.add("is-hidden");
        hint.inert = true;
      }
    }

    function play() {
      if (playing || starting) return;
      starting = true;
      const id = ++session;

      // файл начинается со стыка (кроссфейд), поэтому первый запуск — сразу с тела лупа
      if (audio.readyState >= 1 && audio.currentTime < 0.05) {
        audio.currentTime = 3.16;
      }

      const promise = audio.play();
      const ready = promise && promise.then ? promise : Promise.resolve();

      ready
        .then(() => {
          if (id !== session) return;
          starting = false;
          setPlaying(true);
          fadeTo(TARGET, 1600);
        })
        .catch(() => {
          if (id !== session) return;
          starting = false;
          setPlaying(false);
          if (hint) {
            hint.classList.remove("is-hidden");
            hint.inert = false;
          }
        });
    }

    function pause() {
      if (!playing && !starting) return;
      session += 1;
      starting = false;
      setPlaying(false);
      fadeTo(0, 400);
      window.setTimeout(() => {
        if (!playing) audio.pause();
      }, 450);
    }

    btn.addEventListener("click", () => (playing ? pause() : play()));
    if (hint) hint.addEventListener("click", () => play());

    const kick = (event) => {
      if (event && event.target && event.target.closest && event.target.closest("#musicBtn")) return;
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
      play();
    };

    window.addEventListener("pointerdown", kick, { passive: true });
    window.addEventListener("keydown", kick);

    // пробуем включить сразу, без нажатия; если браузер запретит — покажем подсказку
    const autoStart = () => play();
    if (audio.readyState >= 1) {
      autoStart();
    } else {
      audio.addEventListener("loadedmetadata", autoStart, { once: true });
    }

    // уходя в другое приложение (Telegram), музыка глохнет
    window.__pauseMusic = pause;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });

    audio.addEventListener("error", () => {
      btn.hidden = true;
      if (hint) hint.hidden = true;
    });
  }

  /* ==========================================================
     пошаговая навигация
     ========================================================== */

  function initDeck(letter, heart, finalCtl) {
    deck.slides = $$(".slide", el.stage);
    deck.letterIndex = deck.slides.indexOf(el.letterSlide);
    deck.finalIndex = deck.slides.indexOf(el.finalSlide);

    let lastAdvance = 0;

    function updateNav() {
      const onLetter = deck.current === deck.letterIndex;
      const onFinal = deck.current === deck.finalIndex;

      el.nav.classList.toggle("is-hidden", onFinal);
      el.nav.inert = onFinal;
      el.nav.setAttribute("aria-hidden", String(onFinal));
      el.nextBtn.textContent = onLetter && !letter.opened ? "Открыть письмо" : "Дальше";
    }

    function update() {
      const total = deck.slides.length;
      if (el.progress) {
        el.progress.style.transform = `scaleX(${((deck.current + 1) / total).toFixed(4)})`;
      }
      updateNav();
      if (heart) heart.setVisible(deck.current === 0);
      if (el.soundHint && deck.current !== 0) {
        el.soundHint.classList.add("is-hidden");
        el.soundHint.inert = true;
      }
      if (deck.current === deck.finalIndex && finalCtl) finalCtl.arm();
    }

    function go(index) {
      const next = clamp(index, 0, deck.slides.length - 1);
      if (next === deck.current) return;
      deck.slides[deck.current].classList.remove("is-active");
      deck.current = next;
      deck.slides[deck.current].classList.add("is-active");
      deck.slides[deck.current].scrollTop = 0;
      update();
    }

    function advance() {
      if (el.tg && el.tg.classList.contains("is-open")) return;
      if (deck.current === deck.finalIndex) return;

      const now = Date.now();
      if (now - lastAdvance < 320) return;
      lastAdvance = now;

      if (deck.current === deck.letterIndex) {
        if (!letter.opened) {
          letter.open();
          return;
        }
        if (letter.next()) return;
      }

      if (deck.current < deck.slides.length - 1) go(deck.current + 1);
    }

    el.nextBtn.addEventListener("click", advance);

    document.addEventListener("keydown", (e) => {
      if (el.tg && el.tg.classList.contains("is-open")) return;
      if (!["ArrowRight", "ArrowDown", " ", "Enter"].includes(e.key)) return;

      const isActivation = e.key === "Enter" || e.key === " ";
      if (isActivation && e.target.closest("button, a")) return;

      e.preventDefault();
      advance();
    });

    // если письмо открыли нажатием на конверт — обновить подпись кнопки
    el.envelope.addEventListener("click", () => {
      window.setTimeout(updateNav, 620);
    });

    update();
  }

  /* ==========================================================
     запуск
     ========================================================== */

  initHero();
  buildLineSlides();
  buildNotes();
  buildReasons();
  buildPromises();
  buildBackgroundFX();
  initPetals();
  initMusic();

  const heart = initHeartCanvas();
  const letter = initLetter(() => {
    if (el.nextBtn) el.nextBtn.textContent = "Дальше";
  });
  const finalCtl = initFinal();

  initDeck(letter, heart, finalCtl);
})();
