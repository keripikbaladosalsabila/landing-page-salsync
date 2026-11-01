// -----------------------------
// GSAP SETUP
// -----------------------------
gsap.registerPlugin(ScrollTrigger, SplitText);

// -----------------------------
// LENIS SMOOTH SCROLL
// -----------------------------
// Use the same scroll loop for wheel and touch input.
let lenis = null;
const smoothScrollMedia = gsap.matchMedia();
smoothScrollMedia.add("(prefers-reduced-motion: no-preference)", () => {
  lenis = new Lenis({
    smoothWheel: true,
    syncTouch: true,
    syncTouchLerp: 0.1,
    anchors: true,
    // Let horizontal gestures scroll the production gallery natively.
    virtualScroll: ({ deltaX, deltaY, event }) => {
      const inCarousel = event.target instanceof Element &&
        event.target.closest("#produksi-carousel");
      return !(inCarousel && Math.abs(deltaX) > Math.abs(deltaY));
    },
  });

  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);

  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = null;
  };
});

gsap.ticker.lagSmoothing(0);

// -----------------------------
// HEADER VISIBILITY ON SCROLL
// -----------------------------
const siteHeader = document.querySelector("#site-header");
if (siteHeader) {
  ScrollTrigger.create({
    trigger: "#section1",
    start: "bottom 25%",
    onEnter: () => siteHeader.classList.add("is-visible"),
    onLeaveBack: () => siteHeader.classList.remove("is-visible"),
  });
}

// -----------------------------
// SECTION 2: AUTO-SCROLL + MANUAL SCROLL CAROUSEL
// -----------------------------
function initProduksiCarousel() {
  const carousel = document.querySelector("#produksi-carousel");
  const track = document.querySelector("#produksi-track");
  if (!carousel || !track) return;

  let isUserInteracting = false;
  let resumeTimeout = null;
  let isPointerDown = false;
  let startX = 0;
  let startScrollLeft = 0;
  let virtualScroll = carousel.scrollLeft;
  const speed = 0.9; // px per frame towards the left
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function getHalfWidth() {
    // Half of the track (6 original items + 6 gaps)
    return track.scrollWidth / 2;
  }

  function wrapScroll() {
    const half = getHalfWidth();
    if (half <= 0) return;
    if (carousel.scrollLeft >= half) {
      carousel.scrollLeft -= half;
      virtualScroll = carousel.scrollLeft;
    } else if (carousel.scrollLeft <= 0 && isUserInteracting) {
      carousel.scrollLeft += half;
      virtualScroll = carousel.scrollLeft;
    }
  }

  function pauseAutoScroll(delay = 1200) {
    isUserInteracting = true;
    if (resumeTimeout) clearTimeout(resumeTimeout);
    resumeTimeout = setTimeout(() => {
      if (!isPointerDown) {
        virtualScroll = carousel.scrollLeft;
        isUserInteracting = false;
      }
    }, delay);
  }

  // Mouse drag-to-scroll
  carousel.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    isPointerDown = true;
    isUserInteracting = true;
    if (resumeTimeout) clearTimeout(resumeTimeout);
    carousel.classList.add("is-dragging");
    startX = e.pageX;
    startScrollLeft = carousel.scrollLeft;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isPointerDown) return;
    const dx = e.pageX - startX;
    carousel.scrollLeft = startScrollLeft - dx;
    wrapScroll();
  });

  function endPointerDrag() {
    if (!isPointerDown) return;
    isPointerDown = false;
    carousel.classList.remove("is-dragging");
    pauseAutoScroll(1000);
  }

  window.addEventListener("pointerup", endPointerDrag);
  window.addEventListener("pointercancel", endPointerDrag);

  // Touch & wheel manual scroll
  carousel.addEventListener(
    "touchstart",
    () => {
      isUserInteracting = true;
      if (resumeTimeout) clearTimeout(resumeTimeout);
    },
    { passive: true }
  );

  carousel.addEventListener(
    "touchend",
    () => {
      pauseAutoScroll(1200);
    },
    { passive: true }
  );

  carousel.addEventListener("touchcancel", () => pauseAutoScroll(1200), {
    passive: true,
  });

  carousel.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        pauseAutoScroll(1200);
        wrapScroll();
      }
    },
    { passive: true }
  );

  carousel.addEventListener(
    "scroll",
    () => {
      if (isUserInteracting) {
        wrapScroll();
      }
    },
    { passive: true }
  );

  // Continuous left auto-scroll tick
  gsap.ticker.add(() => {
    if (isUserInteracting || isPointerDown || reducedMotion.matches || document.hidden) return;
    const half = getHalfWidth();
    if (half <= 0) return;

    virtualScroll += speed;
    if (virtualScroll >= half) {
      virtualScroll -= half;
    }
    carousel.scrollLeft = virtualScroll;
  });
}

initProduksiCarousel();

// -----------------------------
// COORDINATE HELPERS
// -----------------------------
function getPos(section, xPercent, yPercent) {
  if (!section) return { x: 0, y: 0 };
  const rect = section.getBoundingClientRect();
  const scrollY = window.scrollY || window.pageYOffset;

  return {
    x: rect.left + rect.width * xPercent - window.innerWidth / 2,
    y: rect.top + scrollY + rect.height * yPercent - window.innerHeight / 2,
  };
}

function getElementCenter(el) {
  if (!el) return { x: 0, y: 0 };
  const rect = el.getBoundingClientRect();
  const scrollY = window.scrollY || window.pageYOffset;

  return {
    x: rect.left + rect.width / 2 - window.innerWidth / 2,
    y: rect.top + scrollY + rect.height / 2 - window.innerHeight / 2,
  };
}

function getHeroChipWidth() {
  return Math.min(Math.max(window.innerWidth * 0.335, 115), 482);
}

function getHeroOPos(s1) {
  const heroO = document.querySelector("#hero-o");
  if (!heroO) return getPos(s1, 0.58, 0.42);
  const center = getElementCenter(heroO);
  const chipW = getHeroChipWidth();
  // When keping.webp is rotated 180deg, the round body sits ~7.5% left of the image's geometric center
  return {
    x: center.x + chipW * 0.075,
    y: center.y,
  };
}

function initMobileScrollScene({ headphone, s1, s2, s3, s4, s5, reduceMotion }) {
  const heroCanvas = s1.querySelector(".hero-center");
  const artworkWidth = () => Math.min(window.innerWidth, 480);
  const point = (section, offsetX, offsetY) => {
    const rect = section.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 + artworkWidth() * offsetX / 390 - window.innerWidth / 2,
      y: rect.top + window.scrollY + heroCanvas.offsetHeight * offsetY / 844 - window.innerHeight / 2,
    };
  };
  const placeHero = () => {
    const position = point(s1, 121, 422.416);
    gsap.set(headphone, {
      ...position,
      xPercent: -50,
      yPercent: -50,
      width: artworkWidth() * 170 / 390,
      scaleX: -1,
      scaleY: 1,
      rotation: 0,
      autoAlpha: 1,
    });
  };

  placeHero();
  ScrollTrigger.addEventListener("refreshInit", placeHero);

  if (!reduceMotion) {
    gsap.from("#section1 .heading", { y: 18, opacity: 0, duration: 0.8, ease: "power2.out" });
    gsap.from(".hero-bag", { opacity: 0, duration: 1, stagger: 0.08 });

    // Positions and rotations follow the keping layers in the mobile design.
    const scenes = [
      { section: s2, x: 103.87, y: 460.67, width: 500, rotation: 50.86 },
      { section: s3, x: 109.44, y: 280.69, width: 500, rotation: 110.86 },
      { section: s4, x: 22, y: 552.625, width: 500, rotation: 0 },
    ];
    for (const scene of scenes) {
      gsap.to(headphone, {
        scrollTrigger: {
          trigger: scene.section,
          start: "top bottom",
          end: "top top",
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
        x: () => point(scene.section, scene.x, scene.y).x,
        y: () => point(scene.section, scene.x, scene.y).y,
        width: () => artworkWidth() * scene.width / 390,
        scaleX: -1,
        rotation: scene.rotation,
        autoAlpha: 1,
        ease: "power1.inOut",
        immediateRender: false,
      });
    }

    const firstPackage = s5.querySelector(".product-img-wrap");
    gsap.to(headphone, {
      scrollTrigger: {
        trigger: s5,
        start: "top bottom",
        end: "top top",
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
      x: () => getElementCenter(firstPackage).x,
      y: () => getElementCenter(firstPackage).y,
      width: () => artworkWidth() * 200 / 390,
      rotation: 0,
      autoAlpha: 0,
      ease: "power1.inOut",
      immediateRender: false,
    });
  }

  return () => ScrollTrigger.removeEventListener("refreshInit", placeHero);
}

// -----------------------------
// RESPONSIVE GSAP LOGIC
// -----------------------------
const mm = gsap.matchMedia();

mm.add(
  {
    isDesktop: "(min-width: 1025px)",
    isTablet: "(min-width: 769px) and (max-width: 1024px)",
    isMobile: "(max-width: 768px)",
    reduceMotion: "(prefers-reduced-motion: reduce)",
  },
  (context) => {
    const { isDesktop, isTablet, isMobile, reduceMotion } = context.conditions;
    const chipScrub = isMobile ? 0.6 : 1.2;

    const headphone = document.querySelector("#headphone");
    const s1 = document.querySelector("#section1");
    const s2 = document.querySelector("#section2");
    const s3 = document.querySelector("#section3");
    const s4 = document.querySelector("#section4");
    const s5 = document.querySelector("#section5");
    const s2Slot = document.querySelector("#headphone-slot-s2");
    const pulseSlot = document.querySelector("#pulse-slot");

    if (!headphone) return;

    if (isMobile) {
      return initMobileScrollScene({ headphone, s1, s2, s3, s4, s5, reduceMotion });
    }

    // SplitText on Hero Section first so #hero-o layout is finalized
    const split = SplitText.create("#section1 .heading", {
      type: "chars, words, lines",
      mask: "lines",
    });

    const heroChipState = {
      x: () => getHeroOPos(s1).x,
      y: () => getHeroOPos(s1).y,
      width: () => `${getHeroChipWidth()}px`,
      xPercent: -50,
      yPercent: -50,
      scaleX: -1,
      scaleY: 1,
      rotation: 0,
      autoAlpha: 1,
    };

    let heroOrigin;
    function placeHeroChip() {
      heroOrigin = {
        ...heroChipState,
        x: heroChipState.x(),
        y: heroChipState.y(),
        width: heroChipState.width(),
      };
      gsap.set(headphone, heroOrigin);
    }

    // Place keping on the letter "O" of BALADO initially & before every ScrollTrigger refresh
    placeHeroChip();
    const onRefreshInit = () => placeHeroChip();
    ScrollTrigger.addEventListener("refreshInit", onRefreshInit);

    if (reduceMotion) {
      return () => {
        ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
        if (split && split.revert) split.revert();
      };
    }

    // -------------------------
    // 1. ENTRY ANIMATION
    // -------------------------
    gsap.from(split.chars, {
      yPercent: () => gsap.utils.random(-100, 100),
      rotation: () => gsap.utils.random(-25, 25),
      autoAlpha: 0,
      ease: "back.out(1.5)",
      stagger: {
        amount: 0.5,
        from: "random",
      },
      duration: 1.2,
    });

    gsap.from(".hero-bag", {
      opacity: 0,
      duration: 1.1,
      stagger: 0.08,
      ease: "power2.out",
    });

    const heroEntrance = gsap.from(headphone, {
      scaleX: -0.4,
      scaleY: 0.4,
      duration: 1.1,
      delay: 0.15,
      ease: "back.out(1.6)",
    });

    // -------------------------
    // 2. KEPING KERIPIK SCROLL CHOREOGRAPHY
    // -------------------------

    // SECTION 1 (Letter "O") -> SECTION 2 (Proses Produksi)
    if (isDesktop) {
      gsap.fromTo(headphone, heroChipState, {
        scrollTrigger: {
          trigger: s2,
          start: "clamp(top bottom)",
          end: "center center",
          scrub: chipScrub,
          invalidateOnRefresh: true,
        },
        x: () => getPos(s2, 0.74, 0.36).x,
        y: () => getPos(s2, 0.74, 0.36).y,
        width: "92vw",
        scaleX: -1,
        rotation: 50.86,
        autoAlpha: 1,
        ease: "power1.inOut",
        immediateRender: false,
      });
    } else if (isTablet) {
      gsap.fromTo(headphone, heroChipState, {
        scrollTrigger: {
          trigger: s2,
          start: "clamp(top bottom)",
          end: "center center",
          scrub: chipScrub,
          invalidateOnRefresh: true,
        },
        x: () => getPos(s2, 0.73, 0.34).x,
        y: () => getPos(s2, 0.73, 0.34).y,
        width: "78vw",
        scaleX: -1,
        rotation: 50.86,
        autoAlpha: 1,
        ease: "power1.inOut",
        immediateRender: false,
      });
    } else {
      gsap.fromTo(headphone, heroChipState, {
        scrollTrigger: {
          trigger: s2,
          start: "clamp(top bottom)",
          end: "center center",
          scrub: chipScrub,
          invalidateOnRefresh: true,
        },
        x: () => getPos(s2, 0.76, 0.25).x,
        y: () => getPos(s2, 0.76, 0.25).y,
        width: "68vw",
        scaleX: -1,
        rotation: 50.86,
        autoAlpha: 1,
        ease: "power1.inOut",
        immediateRender: false,
      });
    }

    // SECTION 3 -> GURIH DAN RENYAH
    if (isDesktop) {
      gsap.to(headphone, {
        scrollTrigger: {
          trigger: s3,
          start: "top bottom",
          end: "bottom bottom",
          scrub: chipScrub,
          invalidateOnRefresh: true,
        },
        x: () => getPos(s3, 0.52, 0.6).x,
        y: () => getPos(s3, 0.52, 0.6).y,
        width: "92vw",
        scaleX: -1,
        rotation: 110.86,
        autoAlpha: 1,
        ease: "power1.inOut",
        immediateRender: false,
      });
    } else if (isTablet) {
      gsap.to(headphone, {
        scrollTrigger: {
          trigger: s3,
          start: "top bottom",
          end: "bottom bottom",
          scrub: chipScrub,
          invalidateOnRefresh: true,
        },
        x: () => getPos(s3, 0.52, 0.56).x,
        y: () => getPos(s3, 0.52, 0.56).y,
        width: "78vw",
        scaleX: -1,
        rotation: 110.86,
        autoAlpha: 1,
        ease: "power1.inOut",
        immediateRender: false,
      });
    } else {
      gsap.to(headphone, {
        scrollTrigger: {
          trigger: s3,
          start: "top bottom",
          end: "center center",
          scrub: chipScrub,
          invalidateOnRefresh: true,
        },
        x: () => getPos(s3, 0.5, 0.48).x,
        y: () => getPos(s3, 0.5, 0.48).y,
        width: "84vw",
        scaleX: -1,
        rotation: 110.86,
        autoAlpha: 1,
        ease: "power1.inOut",
        immediateRender: false,
      });
    }

    // SECTION 4 -> KOLASE FOTO (Center)
    gsap.to(headphone, {
      scrollTrigger: {
        trigger: s4,
        start: "top bottom",
        end: "center center",
        scrub: chipScrub,
        invalidateOnRefresh: true,
      },
      x: () => getPos(s4, 0.5, 0.5).x,
      y: () => getPos(s4, 0.5, 0.5).y,
      width: isDesktop ? "102vw" : isTablet ? "88vw" : "92vw",
      scaleX: -1,
      rotation: 0,
      autoAlpha: 1,
      ease: "power1.inOut",
      immediateRender: false,
    });

    // SECTION 5 -> TOP PICKS: move behind the middle bag before hiding the chip.
    const packageEntry = gsap.timeline({
      scrollTrigger: {
        id: "package-entry",
        trigger: s5,
        start: "top 95%",
        end: "center center",
        scrub: chipScrub,
        invalidateOnRefresh: true,
      },
    });
    packageEntry.fromTo(headphone, {
      x: () => getPos(s4, 0.5, 0.5).x,
      y: () => getPos(s4, 0.5, 0.5).y,
      width: isDesktop ? "102vw" : "88vw",
      scaleX: -1,
      rotation: 0,
      autoAlpha: 1,
    }, {
      x: () => (pulseSlot ? getElementCenter(pulseSlot).x : getPos(s5, 0.5, 0.5).x),
      y: () => (pulseSlot ? getElementCenter(pulseSlot).y : getPos(s5, 0.5, 0.5).y),
      width: isDesktop ? "28vw" : isTablet ? "34vw" : "42vw",
      scaleX: -1,
      rotation: 0,
      autoAlpha: 1,
      duration: 0.88,
      ease: "power1.inOut",
      immediateRender: false,
    }).to(headphone, {
      autoAlpha: 0,
      duration: 0.12,
      ease: "none",
    });

    // -------------------------
    // 3. AMBIENT & REVEAL ANIMATIONS
    // -------------------------
    // Animate each child so the wrapper does not trap the heading in a lower layer.
    gsap.from("#section2 .content-wrapper > *", {
      scrollTrigger: {
        trigger: "#section2",
        start: "top 85%",
        end: "top 50%",
        scrub: true,
      },
      y: isMobile ? 24 : 40,
      opacity: 0.3,
      ease: "power1.out",
    });

    gsap.from("#section3 .heading", {
      scrollTrigger: {
        trigger: "#section3",
        start: "top 85%",
        end: "center center",
        scrub: true,
      },
      y: isMobile ? 24 : 50,
      opacity: 0.2,
      ease: "power1.out",
    });

    gsap.from("#section4 img", {
      scrollTrigger: {
        trigger: "#section4",
        start: "top 75%",
        end: "center center",
        scrub: true,
      },
      scale: isMobile ? 0.88 : 0.75,
      opacity: 0,
      stagger: 0.1,
      ease: "power1.out",
    });

    // Reverse scrubs from a previous viewport must not leave the chip in a later section.
    const keepHeroAtTop = () => {
      if (window.scrollY > 1 || heroEntrance.progress() < 1) return;
      if (
        Math.abs(gsap.getProperty(headphone, "x") - heroOrigin.x) > 0.5 ||
        Math.abs(gsap.getProperty(headphone, "y") - heroOrigin.y) > 0.5 ||
        Math.abs(gsap.getProperty(headphone, "width") - parseFloat(heroOrigin.width)) > 0.5
      ) {
        gsap.set(headphone, heroOrigin);
      }
    };
    gsap.ticker.add(keepHeroAtTop);

    return () => {
      gsap.ticker.remove(keepHeroAtTop);
      ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
      if (split && split.revert) {
        split.revert();
      }
    };
  }
);

// -----------------------------
// RESIZE & REFRESH SYNC
// -----------------------------
ScrollTrigger.addEventListener("refresh", () => {
  if (typeof lenis?.resize === "function") {
    lenis.resize();
  }
});

window.addEventListener("load", () => {
  ScrollTrigger.refresh();
});
