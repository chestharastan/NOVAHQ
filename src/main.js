/* ════════════════════════════════════════════════
   NOVA HQ — interactions
   ════════════════════════════════════════════════ */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $  = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  /* ── Preloader ── */
  window.addEventListener("load", () => {
    const pre = $("#preloader");
    if (!pre) return;
    setTimeout(() => pre.classList.add("is-done"), 1500);
  });

  /* ── Year ── */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ── Sticky nav + scroll progress ── */
  const nav = $("#nav");
  const progress = $("#scrollProgress");
  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle("is-stuck", y > 40);
    if (progress) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ── Mobile menu ── */
  const burger = $("#burger");
  if (burger && nav) {
    burger.addEventListener("click", () => nav.classList.toggle("is-open"));
    $$("#navLinks a").forEach(a =>
      a.addEventListener("click", () => nav.classList.remove("is-open"))
    );
  }

  /* ── Smooth scroll for in-page anchors ── */
  $$('[data-scroll]').forEach(link => {
    link.addEventListener("click", e => {
      const id = link.getAttribute("href");
      if (!id || !id.startsWith("#")) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 10;
      window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
    });
  });

  /* ── Reveal on scroll ── */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !prefersReduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const delay = el.dataset.delay || (i % 4) * 70;
          setTimeout(() => el.classList.add("is-in"), delay);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add("is-in"));
  }

  /* ── Animated counters ── */
  const counters = $$("[data-count]");
  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const dur = 1600;
    const start = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3);
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const val = Math.round(ease(p) * target);
      el.textContent = val + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target + suffix;
    };
    requestAnimationFrame(tick);
  };
  if ("IntersectionObserver" in window && !prefersReduced) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { runCounter(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(el => cio.observe(el));
  } else {
    counters.forEach(el => { el.textContent = el.dataset.count + (el.dataset.suffix || ""); });
  }

  /* ── Parallax engine (multi-layer depth) ──
     Three kinds of layers, all driven by one rAF loop:
       1. Inside-frame images — drift vertically WITHIN their cropped
          frame via the `translate` property (clamped so no gaps show).
       2. Block layers ([data-parallax]) — the hero backdrop, shifted as
          a whole behind the content for depth.
       3. The hero content — drifts up and fades as you scroll past it. */
  if (!prefersReduced) {
    const layers = [];

    // 1. inside-frame images
    $$(".arch__cell img, .location__media img, .slide img").forEach(img => {
      layers.push({ node: img, box: img.parentElement, speed: 0.20, clamp: 0.13, frame: true });
    });

    // 2. block layers (hero backdrop, etc.)
    $$("[data-parallax]").forEach(el => {
      layers.push({ node: el, box: el, speed: parseFloat(el.dataset.parallax) || 0.2, block: true });
    });

    const hero = $("#hero");
    const heroContent = $(".hero__content");

    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;

      for (const L of layers) {
        const r = L.box.getBoundingClientRect();
        if (r.bottom < -320 || r.top > vh + 320) continue;

        // -1 (just below viewport) → 0 (centered) → 1 (just above)
        const dist = ((r.top + r.height / 2) - vh / 2) / vh;
        let move = dist * L.speed * (L.block ? vh : r.height);

        if (L.frame) {
          const max = r.height * L.clamp;
          if (move > max) move = max; else if (move < -max) move = -max;
          L.node.style.translate = `0 ${move.toFixed(1)}px`;
        } else {
          L.node.style.transform = `translate3d(0, ${move.toFixed(1)}px, 0)`;
        }
      }

      // 3. hero content drift + fade
      if (hero && heroContent) {
        const hr = hero.getBoundingClientRect();
        if (hr.bottom > 0 && hr.top < vh) {
          const p = Math.min(Math.max(-hr.top / vh, 0), 1);
          heroContent.style.translate = `0 ${(p * 130).toFixed(1)}px`;
          heroContent.style.opacity = Math.max(0, 1 - p * 1.15).toFixed(3);
        }
      }

      ticking = false;
    };

    const requestUpdate = () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    };
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }

  /* ── Filter chips ── */
  $$(".chips").forEach(group => {
    group.addEventListener("click", e => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      $$(".chip", group).forEach(c => c.classList.remove("is-active"));
      chip.classList.add("is-active");
    });
  });

  /* ── Gallery carousel ── */
  const track = $("#carouselTrack");
  const carousel = $("#carousel");
  if (track && carousel) {
    let index = 0;
    const slides = $$(".slide", track);
    const step = () => {
      const slide = slides[0];
      const gap = parseFloat(getComputedStyle(track).gap) || 18;
      return slide.getBoundingClientRect().width + gap;
    };
    const maxIndex = () => {
      const visible = Math.max(1, Math.floor(carousel.clientWidth / step()));
      return Math.max(0, slides.length - visible);
    };
    const go = (i) => {
      index = Math.max(0, Math.min(i, maxIndex()));
      track.style.transform = `translate3d(-${index * step()}px, 0, 0)`;
    };
    $("#galNext").addEventListener("click", () => go(index + 1));
    $("#galPrev").addEventListener("click", () => go(index - 1));
    window.addEventListener("resize", () => go(index));

    /* drag / swipe */
    let down = false, startX = 0, startIdx = 0;
    const pointerDown = (x) => { down = true; startX = x; startIdx = index; track.style.transition = "none"; };
    const pointerMove = (x) => {
      if (!down) return;
      const dx = x - startX;
      track.style.transform = `translate3d(${-startIdx * step() + dx}px, 0, 0)`;
    };
    const pointerUp = (x) => {
      if (!down) return;
      down = false;
      track.style.transition = "";
      const dx = x - startX;
      if (Math.abs(dx) > step() * 0.18) go(startIdx + (dx < 0 ? 1 : -1));
      else go(startIdx);
    };
    carousel.addEventListener("mousedown", e => pointerDown(e.clientX));
    window.addEventListener("mousemove", e => pointerMove(e.clientX));
    window.addEventListener("mouseup", e => pointerUp(e.clientX));
    carousel.addEventListener("touchstart", e => pointerDown(e.touches[0].clientX), { passive: true });
    carousel.addEventListener("touchmove", e => pointerMove(e.touches[0].clientX), { passive: true });
    carousel.addEventListener("touchend", e => pointerUp(e.changedTouches[0].clientX));
  }

  /* ── Contact form ── */
  const form = $("#callForm");
  if (form) {
    const note = $("#formNote");
    form.addEventListener("submit", e => {
      e.preventDefault();
      let valid = true;
      $$(".field", form).forEach(f => f.classList.remove("is-invalid"));

      const name = $("#name");
      const phone = $("#phone");
      if (!name.value.trim()) { name.closest(".field").classList.add("is-invalid"); valid = false; }
      if (!phone.value.trim()) { phone.closest(".field").classList.add("is-invalid"); valid = false; }

      if (!valid) {
        note.textContent = "Please add your name and a phone number so we can reach you.";
        note.style.color = "#d6a3a3";
        return;
      }
      note.style.color = "";
      note.textContent = "Thank you — a NOVA leasing director will call you within one business day.";
      form.reset();
    });
  }
})();
