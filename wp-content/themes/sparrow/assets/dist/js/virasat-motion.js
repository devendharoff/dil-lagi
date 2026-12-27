(function () {
  "use strict";

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let progressBar = null;
  let observer = null;

  function ensureProgressBar() {
    if (prefersReduced) return null;
    if (!progressBar) {
      progressBar = document.querySelector(".v-scroll-progress");
      if (!progressBar) {
        progressBar = document.createElement("div");
        progressBar.className = "v-scroll-progress";
        progressBar.setAttribute("aria-hidden", "true");
        document.body.appendChild(progressBar);
      }
    }
    return progressBar;
  }

  function setupReveals() {
    const targets = document.querySelectorAll(
      "section:not(.hero):not(.cam-hero):not(.v-flow):not(.parallax), .service, .project, .cta, .site-footer__top, article:not(.v-flow__section), figure:not(.hero__photo):not(.v-flow__thumb), .intro__title, .intro__kicker"
    );

    if (observer) {
      observer.disconnect();
    }

    if (prefersReduced || !("IntersectionObserver" in window)) {
      targets.forEach((el) => {
        el.classList.add("v-reveal", "is-visible");
      });
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el, idx) => {
      if (el.classList.contains("is-visible")) return;
      el.classList.add("v-reveal");
      if (el.tagName === "FIGURE" || el.classList.contains("project")) {
        el.classList.add("v-reveal--scale");
      }
      el.style.transitionDelay = `${Math.min((idx % 4) * 65, 200)}ms`;

      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add("is-visible");
      } else {
        observer.observe(el);
      }
    });
  }

  function bindLenisEvents(lenis) {
    if (!lenis || lenis.__virasatBound) return;
    lenis.__virasatBound = true;

    const bar = ensureProgressBar();
    const heroPhotos = () => document.querySelectorAll(".hero__photo");

    if (window.ScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
    }

    lenis.on("scroll", (e) => {
      if (bar) {
        const p = typeof e.progress === "number" ? e.progress : 0;
        bar.style.transform = `scaleX(${Math.max(0, Math.min(1, p))})`;
      }

      if (!prefersReduced) {
        const scrollY = e.scroll || window.scrollY || 0;
        if (scrollY < window.innerHeight * 1.4) {
          const photos = heroPhotos();
          photos.forEach((el, idx) => {
            const depth = ((idx % 3) + 1) * 0.045;
            el.style.setProperty("--v-parallax-y", `${(-scrollY * depth).toFixed(1)}px`);
          });
          // On touch/mobile viewports, drive subtle wordmark vertical drift from scroll
          if (window.innerWidth <= 768) {
            const wm = document.querySelector(".hero__wordmark");
            if (wm) {
              wm.style.setProperty("--v-wm-y", `${(scrollY * 0.14).toFixed(1)}px`);
            }
          }
        }
      }
    });

    // Smooth anchor navigation via Lenis
    document.addEventListener("click", (ev) => {
      const anchor = ev.target && ev.target.closest ? ev.target.closest('a[href^="#"]') : null;
      if (!anchor) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;
      const target = document.querySelector(hash);
      if (target && window.lenis) {
        ev.preventDefault();
        window.lenis.scrollTo(target, {
          offset: -72,
          duration: 1.25,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        });
      }
    });
  }

  // Pre-decode all intro + hero images so zero frames pop in mid-animation
  function preloadAndDecodeImages(imgs, timeoutMs) {
    const list = Array.from(imgs || []);
    const tasks = list.map((img) => {
      if (img.loading === "lazy") img.loading = "eager";
      const ready = img.complete
        ? Promise.resolve()
        : new Promise((res) => {
            img.addEventListener("load", res, { once: true });
            img.addEventListener("error", res, { once: true });
          });
      return ready.then(() =>
        typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve()
      );
    });
    return Promise.race([
      Promise.all(tasks),
      new Promise((res) => setTimeout(res, timeoutMs || 2200)),
    ]);
  }

  function setupIntroSequence() {
    const html = document.documentElement;
    const overlay = document.getElementById("v-intro");
    const skipBtn = document.getElementById("v-intro-skip");
    const bar = document.getElementById("v-intro-bar");

    if (!overlay) {
      html.classList.remove("pt-intro", "v-intro-active");
      return;
    }

    overlay.removeAttribute("hidden");
    const stage = overlay.querySelector(".v-intro__stage");
    const centerFrame = overlay.querySelector(".v-intro__frame--center");
    const centerImg = centerFrame ? centerFrame.querySelector("img") : null;
    const satellites = [
      overlay.querySelector(".v-intro__frame--tl"),
      overlay.querySelector(".v-intro__frame--br"),
      overlay.querySelector(".v-intro__frame--tr"),
      overlay.querySelector(".v-intro__frame--bl"),
      overlay.querySelector(".v-intro__frame--ml"),
    ].filter(Boolean);

    const heroLines = Array.from(document.querySelectorAll(".v-hero__line"));
    const heroMetas = Array.from(document.querySelectorAll(".v-hero__meta"));
    const heroPhotos = Array.from(document.querySelectorAll(".v-hero__photo"));
    const allImgs = [
      ...overlay.querySelectorAll("img"),
      ...document.querySelectorAll(".v-hero__photo img"),
    ];

    let finished = false;
    let masterTl = null;

    function revealHeroWithGSAP() {
      const gsap = window.gsap;
      overlay.style.pointerEvents = "none";
      html.classList.remove("pt-intro", "v-intro-active");
      window.dispatchEvent(new Event("resize"));
      window.dispatchEvent(new CustomEvent("sparrow:revealed"));

      if (!gsap) {
        overlay.setAttribute("hidden", "");
        window.dispatchEvent(new CustomEvent("sparrow:settled"));
        if (window.lenis) window.lenis.start();
        return;
      }

      gsap.set(heroLines, { opacity: 0, y: 42 });
      gsap.set(heroMetas, { opacity: 0, y: 12 });
      gsap.set(heroPhotos, { opacity: 0, scale: 1.07 });

      const revealTl = gsap.timeline({
        onComplete: () => {
          overlay.setAttribute("hidden", "");
          gsap.set(heroLines, { opacity: 1, y: 0, clearProps: "transform,opacity" });
          gsap.set(heroPhotos, { clearProps: "scale" });
          window.dispatchEvent(new CustomEvent("sparrow:settled"));
          if (window.lenis) window.lenis.start();
        },
      });

      // Zoom-through exit on intro stage + soft overlay fade
      revealTl
        .to(
          stage,
          {
            scale: 1.18,
            opacity: 0,
            filter: "blur(8px)",
            duration: 0.65,
            ease: "power3.in",
          },
          0
        )
        .to(
          overlay,
          {
            autoAlpha: 0,
            duration: 0.5,
            ease: "power2.out",
          },
          0.3
        )
        .to(
          heroLines,
          {
            opacity: 1,
            y: 0,
            duration: 0.9,
            stagger: 0.1,
            ease: "power4.out",
          },
          0.32
        )
        .to(
          heroMetas,
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.06,
            ease: "power3.out",
          },
          0.44
        )
        .to(
          heroPhotos,
          {
            opacity: 1,
            scale: 1,
            duration: 0.95,
            stagger: 0.12,
            ease: "power3.out",
          },
          0.44
        );
    }

    function finishIntro() {
      if (finished) return;
      finished = true;
      if (masterTl) masterTl.kill();
      if (bar) bar.style.transform = "scaleX(1)";
      revealHeroWithGSAP();
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", finishIntro);
    }

    document.addEventListener("keydown", function onKey(e) {
      if (finished) {
        document.removeEventListener("keydown", onKey);
        return;
      }
      if (e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        document.removeEventListener("keydown", onKey);
        finishIntro();
      }
    });

    // Wait for every intro + hero image to decode before starting GSAP choreography (max 900ms)
    preloadAndDecodeImages(allImgs, 900).then(() => {
      if (finished) return;
      const gsap = window.gsap;

      if (!gsap) {
        setTimeout(finishIntro, 1800);
        return;
      }

      // Compute scale needed for center frame to fill viewport cleanly on Beat 1
      const rect = centerFrame.getBoundingClientRect();
      const fillScale = Math.max(
        window.innerWidth / Math.max(rect.width, 1),
        window.innerHeight / Math.max(rect.height, 1)
      ) * 1.04;

      // Park all intro elements deterministically (Depth-Scatter Assemble)
      gsap.set(centerFrame, { scale: fillScale, z: 0, rotationX: 0, rotationY: 0 });
      if (centerImg) gsap.set(centerImg, { scale: 1.1 });

      const GOLDEN = Math.PI * (3 - Math.sqrt(5));
      satellites.forEach((el, i) => {
        const a = i * GOLDEN;
        gsap.set(el, {
          x: Math.cos(a) * 110,
          y: Math.sin(a) * 85,
          z: 220 - i * 65,
          rotationX: Math.sin(a) * 14,
          rotationY: Math.cos(a) * 16,
          scale: 0.86,
          opacity: 0,
        });
      });

      gsap.set(stage, { rotationY: -2.5, rotationX: 1.2 });

      masterTl = gsap.timeline({
        onUpdate: () => {
          if (bar && masterTl) {
            bar.style.transform = `scaleX(${masterTl.progress().toFixed(4)})`;
          }
        },
        onComplete: finishIntro,
      });

      // Beat 1: Full-bleed slow reverse Ken Burns (0.0 -> 1.3s)
      if (centerImg) {
        masterTl.to(centerImg, { scale: 1.0, duration: 2.2, ease: "sine.inOut" }, 0);
      }

      // Beat 2: Smooth camera pull-back into white-matted gallery frame (0.85 -> 2.25s)
      masterTl.to(
        centerFrame,
        {
          scale: 1,
          duration: 1.4,
          ease: "expo.inOut",
        },
        0.85
      );

      // Subtle 3D stage settle
      masterTl.to(
        stage,
        {
          rotationY: 0,
          rotationX: 0,
          duration: 2.6,
          ease: "power2.out",
        },
        1.1
      );

      // Beat 3: 5 satellite frames assemble smoothly from 3D depth cloud (1.75 -> 3.65s)
      satellites.forEach((el, i) => {
        masterTl.to(
          el,
          {
            x: 0,
            y: 0,
            z: 0,
            rotationX: 0,
            rotationY: 0,
            scale: 1,
            opacity: 1,
            duration: 1.15,
            ease: "power3.out",
          },
          1.75 + i * 0.24
        );
      });

      // Brief editorial hold before Beat 4 (Zoom-Through into Hero)
      masterTl.to({}, { duration: 0.75 });
    });
  }

  function setupHeroParallax() {
    if (prefersReduced) return;
    const wm = document.querySelector(".hero__wordmark");
    if (!wm) return;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = null;

    function tick() {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      wm.style.setProperty("--v-wm-x", `${curX.toFixed(2)}px`);
      wm.style.setProperty("--v-wm-y", `${curY.toFixed(2)}px`);
      if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        targetX = -nx * 24;
        targetY = -ny * 14;
        if (!rafId) rafId = requestAnimationFrame(tick);
      },
      { passive: true }
    );
  }

  let flowTriggers = [];

  function setupFlowServices() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const container = document.getElementById("services");
    if (!container || !gsap || !ScrollTrigger) return;

    flowTriggers.forEach((t) => t.kill());
    flowTriggers = [];

    gsap.registerPlugin(ScrollTrigger);

    const sections = Array.from(container.querySelectorAll("[data-flow-section]"));
    if (sections.length === 0) return;

    sections.forEach((section, i) => {
      gsap.set(section, { zIndex: i + 1 });
      const inner = section.querySelector(".flow-art-container");
      if (!inner) return;

      if (i > 0) {
        gsap.set(inner, { rotation: 30, transformOrigin: "bottom left" });
        const tween = gsap.to(inner, {
          rotation: 0,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "top 25%",
            scrub: true,
          },
        });
        if (tween.scrollTrigger) flowTriggers.push(tween.scrollTrigger);
      }

      if (i < sections.length - 1) {
        flowTriggers.push(
          ScrollTrigger.create({
            trigger: section,
            start: "bottom bottom",
            end: "bottom top",
            pin: true,
            pinSpacing: false,
          })
        );
      }
    });

    ScrollTrigger.refresh();
  }

  let parallaxTriggers = [];

  function setupParallaxLayers() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const hero = document.querySelector(".v-hero");
    const title = document.querySelector(".v-hero__title");
    const photoLg = document.querySelector(".v-hero__photo--lg");
    const photoSm = document.querySelector(".v-hero__photo--sm");
    if (!hero || !gsap || !ScrollTrigger) return;

    parallaxTriggers.forEach((t) => t.kill());
    parallaxTriggers = [];

    gsap.registerPlugin(ScrollTrigger);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: 0,
      },
    });

    if (photoSm) tl.to(photoSm, { yPercent: 32, ease: "none" }, 0);
    if (photoLg) tl.to(photoLg, { yPercent: 18, ease: "none" }, 0);
    if (title) tl.to(title, { yPercent: 10, ease: "none" }, 0);

    if (tl.scrollTrigger) parallaxTriggers.push(tl.scrollTrigger);
  }

  const STREAM_IMAGES = [
    { src: "wp-content/uploads/indian-weddings/pheras-royal.jpg", alt: "Royal Udaipur Pheras" },
    { src: "wp-content/uploads/indian-weddings/haldi-joy.jpg", alt: "Sunlit Haldi ceremony" },
    { src: "wp-content/uploads/indian-weddings/mehendi-bridal.jpg", alt: "Bridal Mehendi portrait" },
    { src: "wp-content/uploads/indian-weddings/sangeet-night.jpg", alt: "Jaipur Sangeet dance" },
    { src: "wp-content/uploads/indian-weddings/baraat-golden.jpg", alt: "Golden-hour Baraat" },
    { src: "wp-content/uploads/indian-weddings/varmala-sunset.jpg", alt: "Sunset Varmala exchange" },
    { src: "wp-content/uploads/indian-weddings/bridal-portrait.jpg", alt: "Crimson Banarasi bridal portrait" },
    { src: "wp-content/uploads/indian-weddings/couple-haveli.jpg", alt: "Jaipur haveli couple portrait" },
    { src: "wp-content/uploads/indian-weddings/kerala-wedding.jpg", alt: "Kerala backwaters wedding" },
  ];

  function buildCorridorKeyframes(dir, name, p) {
    const steps = [];
    for (let s = 0; s <= p.stops; s++) {
      const u = s / p.stops;
      const scale = (p.birthHeight / p.cardHeight) * Math.pow(p.exitHeight / p.birthHeight, u);
      const z = p.perspective * (1 - 1 / scale);
      const rail = p.railExit - (p.railExit - p.railBirth) * Math.pow(1 - u, p.fan);
      const turn = p.turnBirth + (p.turnExit - p.turnBirth) * u;
      steps.push(
        `${(u * 100).toFixed(2)}%{transform:translate3d(${(dir * rail).toFixed(2)}cqw,0,${z.toFixed(2)}cqw) rotateY(${(-dir * turn).toFixed(2)}deg)}`
      );
    }
    return `@keyframes ${name}{${steps.join("")}}`;
  }

  function initImageStreamCorridors() {
    const hosts = document.querySelectorAll("[data-image-stream]");
    hosts.forEach((host, idx) => {
      if (host.dataset.streamMounted === "1") return;
      host.dataset.streamMounted = "1";

      const cards = parseInt(host.dataset.cards || "9", 10);
      const speed = parseFloat(host.dataset.speed || "18");
      const axis = parseFloat(host.dataset.axis || "55");
      const p = {
        perspective: 30,
        cardWidth: 18,
        cardHeight: 25,
        cardRadius: 0.4,
        birthHeight: 2.6,
        exitHeight: 46,
        railBirth: -11,
        railExit: 44,
        fan: 3.3,
        turnBirth: 6,
        turnExit: 28,
        stops: 24,
      };

      const uid = `ish-${idx}-${Math.random().toString(36).slice(2, 7)}`;
      const right = `${uid}-r`;
      const left = `${uid}-l`;
      const cardCls = `${uid}-c`;

      const styleEl = document.createElement("style");
      styleEl.textContent =
        buildCorridorKeyframes(1, right, p) +
        buildCorridorKeyframes(-1, left, p) +
        `@media(prefers-reduced-motion:reduce){.${cardCls}{animation-play-state:paused}}`;
      host.prepend(styleEl);

      const stage = document.createElement("div");
      stage.className = "v-stream-stage";
      stage.setAttribute("aria-hidden", "true");
      stage.style.perspective = `${p.perspective}cqw`;
      stage.style.perspectiveOrigin = `50% ${axis}%`;

      const plane = document.createElement("div");
      plane.className = "v-stream-plane";

      [right, left].forEach((animName) => {
        for (let i = 0; i < cards; i++) {
          const item = STREAM_IMAGES[i % STREAM_IMAGES.length];
          const card = document.createElement("div");
          card.className = `v-stream-card ${cardCls}`;
          card.style.left = "50%";
          card.style.top = `${axis}%`;
          card.style.width = `${p.cardWidth}cqw`;
          card.style.height = `${p.cardHeight}cqw`;
          card.style.marginLeft = `${-p.cardWidth / 2}cqw`;
          card.style.marginTop = `${-p.cardHeight / 2}cqw`;
          card.style.borderRadius = `${p.cardRadius}cqw`;
          card.style.animation = `${animName} ${speed}s linear infinite`;
          card.style.animationDelay = `${-(i * speed) / cards}s`;

          const img = document.createElement("img");
          img.src = item.src;
          img.alt = item.alt || "";
          img.loading = "lazy";
          img.decoding = "async";
          img.draggable = false;
          card.appendChild(img);
          plane.appendChild(card);
        }
      });

      stage.appendChild(plane);
      host.prepend(stage);
    });
  }

  function init() {
    setupIntroSequence();
    setupReveals();
    setupHeroParallax();
    initImageStreamCorridors();
    setupFlowServices();
    setupParallaxLayers();

    window.addEventListener("sparrow:settled", () => {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
    window.addEventListener("load", () => {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });

    // Hook into main.js Lenis instance once ready
    let attempts = 0;
    const poll = setInterval(() => {
      attempts++;
      if (window.lenis) {
        clearInterval(poll);
        bindLenisEvents(window.lenis);
      } else if (attempts > 40) {
        clearInterval(poll);
      }
    }, 50);

    // Re-bind reveals after Swup page transitions
    const mainEl = document.querySelector("main") || document.body;
    if (mainEl && "MutationObserver" in window) {
      const mo = new MutationObserver(() => {
        setupReveals();
      });
      mo.observe(mainEl, { childList: true });
    }
    document.addEventListener("swup:contentReplaced", () => {
      setupReveals();
      setupFlowServices();
      setupParallaxLayers();
      if (window.lenis) {
        window.lenis.scrollTo(0, { immediate: true });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
