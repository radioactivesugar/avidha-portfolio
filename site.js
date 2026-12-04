/* Avidha Raha — interactions (GSAP 3 + ScrollTrigger)
   Motion language: slow, soft ease-outs, small distances. Nothing bouncy. */

(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof window.gsap !== "undefined";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  if (!hasGsap) {
    document.body.style.opacity = 1;
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: 1 });

  const isHome = document.body.classList.contains("page-home");
  const isWork = document.body.classList.contains("page-work");

  /* ------------------------------------------------------------------
     Page fade in / out
     ------------------------------------------------------------------ */
  if (reduce) gsap.set("body", { opacity: 1 });
  else gsap.to("body", { opacity: 1, duration: 0.7, ease: "power2.out" });

  $$(".transition-trigger").forEach((link) => {
    link.addEventListener("click", (e) => {
      const url = link.getAttribute("href");
      if (!url || url.startsWith("#") || e.metaKey || e.ctrlKey) return;
      // same-page hash link (e.g. index.html#about while on index)
      const target = new URL(url, location.href);
      if (target.pathname === location.pathname && target.hash) return;
      e.preventDefault();
      gsap.to("body", {
        opacity: 0,
        duration: 0.45,
        ease: "power2.inOut",
        onComplete: () => (location.href = url),
      });
    });
  });

  // Header frost only appears once the page has moved
  const headerEl = $(".site-header");
  if (headerEl) {
    let ticking = false;
    const sheet = $(".sheet");
    const syncHeader = () => {
      headerEl.classList.toggle("is-scrolled", window.scrollY > 12);
      // home: header appears once the body sheet has slid over the hero
      if (sheet)
        headerEl.classList.toggle(
          "is-solid",
          sheet.getBoundingClientRect().top <= 64,
        );
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(syncHeader);
        }
      },
      { passive: true },
    );
    syncHeader();
  }

  // Mobile menu (work page)
  const menu = $(".mobile-menu");
  const menuBtn = $(".menu-toggle");
  if (menu && menuBtn) {
    const setMenu = (open) => {
      menu.classList.toggle("open", open);
      menu.setAttribute("aria-hidden", String(!open));
      menuBtn.setAttribute("aria-expanded", String(open));
      document.documentElement.style.overflow = open ? "hidden" : "";
      if (open) $(".menu-close", menu).focus({ preventScroll: true });
      else menuBtn.focus({ preventScroll: true });
    };
    menuBtn.addEventListener("click", () => setMenu(true));
    $(".menu-close", menu).addEventListener("click", () => setMenu(false));
    $$("a", menu).forEach((a) =>
      a.addEventListener("click", () => setMenu(false)),
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("open")) setMenu(false);
    });
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) gsap.set("body", { opacity: 1 });
  });

  /* ------------------------------------------------------------------
     Research: collapsed list behind a toggle row
     ------------------------------------------------------------------ */
  function initResearch() {
    const btn = $(".research-toggle");
    const box = $(".research-collapse");
    if (!btn || !box) return;
    const set = (open) => {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      box.classList.toggle("is-open", open);
    };
    btn.addEventListener("click", () =>
      set(btn.getAttribute("aria-expanded") !== "true"),
    );
    // page height changed — keep scroll-driven bits in sync
    box.addEventListener("transitionend", (e) => {
      if (e.target === box && window.ScrollTrigger) ScrollTrigger.refresh();
    });
    // arriving at / jumping to #research opens it
    const fromHash = () => location.hash === "#research" && set(true);
    fromHash();
    window.addEventListener("hashchange", fromHash);
    $$('a[href$="#research"]').forEach((a) =>
      a.addEventListener("click", () => set(true)),
    );
  }
  initResearch();

  if (reduce) {
    $$(".hero-text mark").forEach((m) => m.classList.add("is-drawn"));
    $$(".work-index a")[0]?.classList.add("is-active");
    initCarousel();
    initLightbox();
    initWorkIndex(true);
    return;
  }

  /* ------------------------------------------------------------------
     Reveals — only the first image in the body animates; everything
     else is text that fades in softly out of a blur.
     ------------------------------------------------------------------ */
  const blurIn = (targets, opts) =>
    gsap.fromTo(
      targets,
      { autoAlpha: 0, y: 14, filter: "blur(8px)" },
      Object.assign(
        {
          autoAlpha: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 1.2,
          ease: "power2.out",
          stagger: 0.08,
          clearProps: "filter,transform",
        },
        opts,
      ),
    );

  // Only section headings blur in; everything else is simply there.
  const textSel = "h2[data-fade], #reporting > h2, .research-full > h2";
  gsap.set(textSel, { autoAlpha: 0 });
  ScrollTrigger.batch(textSel, {
    start: "top 92%",
    once: true,
    onEnter: (els) => blurIn(els),
  });

  // Logos: each wall blurs in, one logo after another, as it comes into view
  $$(".logo-wall").forEach((wall) => {
    const items = $$("li", wall);
    gsap.set(items, { autoAlpha: 0 });
    ScrollTrigger.create({
      trigger: wall,
      start: "top 90%",
      once: true,
      onEnter: () => blurIn(items, { stagger: 0.05, duration: 0.9 }),
    });
  });

  // Only the opening image animates: a quick blur-in on load.
  // (home: the landing photo; work: the first photo)
  const openingImg = isHome ? $(".hero-media img") : $(".photo--lead img");
  if (openingImg) {
    gsap.fromTo(
      openingImg,
      { autoAlpha: 0, filter: "blur(14px)" },
      {
        autoAlpha: 1,
        filter: "blur(0px)",
        duration: 0.8,
        ease: "power2.out",
        delay: 0.05,
        clearProps: "filter",
      },
    );
  }



  /* ------------------------------------------------------------------
     HOME
     ------------------------------------------------------------------ */
  if (isHome) {
    const heroImg = $(".hero-media img");
    const lines = $$("[data-hero-line]");
    const mark = $(".hero-text mark");

    const intro = gsap.timeline({ delay: 0.1 });
    intro
      .from(
        lines,
        { autoAlpha: 0, y: 22, duration: 1.2, stagger: 0.18 },
        0.6,
      );
    if (mark) {
      intro.to(
        mark,
        { "--mark-w": "100%", duration: 1.1, ease: "power2.inOut" },
        1.5,
      );
    }

    gsap.to(".hero-text", {
      autoAlpha: 0,
      y: -30,
      ease: "none",
      scrollTrigger: {
        trigger: ".sheet",
        start: "top 85%",
        end: "top 35%",
        scrub: true,
      },
    });

    // (header visibility is handled by the scroll handler at the top)
  }

  initCarousel();
  initLightbox();
  initWorkIndex(false);

  /* ------------------------------------------------------------------
     Carousel: drag (mouse), native swipe (touch), slow auto-advance
     ------------------------------------------------------------------ */
  function initCarousel() {
    const wrap = $(".carousel");
    if (!wrap) return;
    const track = $(".carousel-track", wrap);
    const slides = $$(".slide", track);
    let hovering = false;
    let inView = false;

    const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
    const maxScroll = () => track.scrollWidth - track.clientWidth;

    const go = (left) => {
      if (reduce) {
        track.scrollLeft = left;
        return;
      }
      track.style.scrollSnapType = "none";
      gsap.to(track, {
        scrollLeft: left,
        duration: 2.4,
        ease: "power2.inOut",
        onComplete: () => (track.style.scrollSnapType = ""),
      });
    };

    // advance one slide; ease back to the start after the last one
    const next = () => {
      if (track.scrollLeft >= maxScroll() - 4) return go(0);
      go(Math.min(track.scrollLeft + step(), maxScroll()));
    };

    wrap.addEventListener("mouseenter", () => (hovering = true));
    wrap.addEventListener("mouseleave", () => (hovering = false));

    new IntersectionObserver(([e]) => (inView = e.isIntersecting), {
      threshold: 0.4,
    }).observe(wrap);

    // Mouse drag to scroll
    let down = false;
    let startX = 0;
    let startLeft = 0;
    let moved = false;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = track.scrollLeft;
      gsap.killTweensOf(track);
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) {
        moved = true;
        wrap.classList.add("is-dragging");
      }
      track.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      wrap.classList.remove("is-dragging");
      // a drag shouldn't count as a click on a slide
      track.dataset.dragged = moved ? "1" : "";
      setTimeout(() => (track.dataset.dragged = ""), 0);
      if (moved) {
        // settle on nearest slide
        const s = step();
        go(Math.min(Math.round(track.scrollLeft / s) * s, maxScroll()));
      }
    });

    // a slide click (not a drag) goes to the full photography page
    slides.forEach((slide) => {
      slide.setAttribute("tabindex", "0");
      slide.setAttribute("role", "link");
      slide.setAttribute("aria-label", "See more photography");
      const open = () => (location.href = "work.html#photography");
      slide.addEventListener("click", () => {
        if (!track.dataset.dragged) open();
      });
      slide.addEventListener("keydown", (e) => {
        if (e.key === "Enter") open();
      });
    });

    if (!reduce) {
      setInterval(() => {
        if (!hovering && inView && !down && !document.hidden && !$(".lightbox.open")) next();
      }, 7000);
    }
  }

  /* ------------------------------------------------------------------
     WORK: sticky index — the labels below the active one drift up
     as you read through a category, then the next becomes active and
     the remaining label eases back down.
     ------------------------------------------------------------------ */
  function initWorkIndex(staticOnly) {
    if (!isWork) return;
    const links = $$(".work-index a");
    const items = links.map((a) => a.parentElement);
    const sections = $$("[data-section]");
    const mq = window.matchMedia("(max-width: 760px)");

    const setActive = (i) =>
      links.forEach((a, k) => a.classList.toggle("is-active", k === i));
    setActive(0);

    if (staticOnly) {
      sections.forEach((sec, i) =>
        ScrollTrigger.create({
          trigger: sec,
          start: "top center",
          end: "bottom center",
          onToggle: (self) => self.isActive && setActive(i),
        }),
      );
      return;
    }

    const movers = items.map((li) =>
      gsap.quickTo(li, "y", { duration: 0.9, ease: "power3.out" }),
    );
    const gap = () => (mq.matches ? 0 : Math.min(window.innerHeight * 0.26, 220));

    const apply = (active, progress) => {
      const g = gap() * (1 - progress);
      items.forEach((_, k) => movers[k](k > active ? g : 0));
    };

    let current = 0;
    sections.forEach((sec, i) => {
      ScrollTrigger.create({
        trigger: sec,
        start: "top 55%",
        end: "bottom 55%",
        onUpdate: (self) => {
          if (!self.isActive) return;
          if (current !== i) {
            current = i;
            setActive(i);
          }
          apply(i, self.progress);
        },
        onToggle: (self) => {
          if (self.isActive) {
            current = i;
            setActive(i);
            apply(i, self.progress);
          }
        },
      });
    });

    // initial layout
    gsap.set(items, { y: (k) => (k > 0 ? gap() : 0) });

    // smooth jump for index clicks
    links.forEach((a) =>
      a.addEventListener("click", (e) => {
        const t = $(a.getAttribute("href"));
        if (!t) return;
        e.preventDefault();
        const y = t.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
        history.replaceState(null, "", a.getAttribute("href"));
      }),
    );

    mq.addEventListener?.("change", () => ScrollTrigger.refresh());
  }

  /* ------------------------------------------------------------------
     Lightbox (work page photos)
     ------------------------------------------------------------------ */
  function initLightbox() {
    const lb = $(".lightbox");
    if (!lb) return;
    // work-page photos, or the home carousel slides
    const buttons = $$(".photo-open");
    const big = $(".lb-img", lb);
    const cap = $(".lb-cap", lb);
    let index = 0;
    let lastFocus = null;
    let isOpen = false;

    const thumbOf = (i) => $("img", buttons[i]);

    // slides are figures — make them keyboard-reachable like buttons
    buttons.forEach((b) => {
      if (b.tagName === "BUTTON") return;
      b.setAttribute("tabindex", "0");
      b.setAttribute("role", "button");
      b.setAttribute("aria-label", "View larger");
    });

    const fill = (i) => {
      index = (i + buttons.length) % buttons.length;
      const img = thumbOf(index);
      const figcap = buttons[index].closest("figure").querySelector("figcaption");
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      cap.textContent = figcap ? figcap.textContent : "";
    };

    const whenReady = (cb) => {
      if (big.complete && big.naturalWidth) cb();
      else big.addEventListener("load", cb, { once: true });
    };

    // Open: the viewer simply fades in with the large photo — no zoom, no wait
    const open = (i) => {
      lastFocus = document.activeElement;
      isOpen = true;
      fill(i);
      gsap.set(big, { clearProps: "transform,filter", autoAlpha: 1 });
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
      document.documentElement.style.overflow = "hidden";
      $(".lb-close", lb).focus({ preventScroll: true });
    };

    const close = () => {
      if (!isOpen) return;
      isOpen = false;
      lb.classList.remove("open"); // CSS fades it out
      lb.setAttribute("aria-hidden", "true");
      document.documentElement.style.overflow = "";
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    };

    const step = (dir) => {
      if (reduce) return fill(index + dir);
      gsap.to(big, {
        autoAlpha: 0,
        x: -20 * dir,
        filter: "blur(6px)",
        duration: 0.25,
        ease: "power2.in",
        onComplete: () => {
          fill(index + dir);
          whenReady(() =>
            gsap.fromTo(
              big,
              { autoAlpha: 0, x: 20 * dir, filter: "blur(6px)" },
              {
                autoAlpha: 1,
                x: 0,
                filter: "blur(0px)",
                duration: 0.5,
                ease: "power2.out",
              },
            ),
          );
        },
      });
    };

    buttons.forEach((b, i) => {
      b.addEventListener("click", () => {
        const track = b.closest(".carousel-track");
        if (track && track.dataset.dragged) return;
        open(i);
      });
      if (b.tagName !== "BUTTON") {
        b.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open(i);
          }
        });
      }
    });
    $(".lb-close", lb).addEventListener("click", close);
    $(".lb-prev", lb).addEventListener("click", () => step(-1));
    $(".lb-next", lb).addEventListener("click", () => step(1));
    lb.addEventListener("click", (e) => {
      if (e.target === lb || e.target.tagName === "FIGURE") close();
    });
    document.addEventListener("keydown", (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  }

  // Lazy images change layout height as they load — keep triggers accurate
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
