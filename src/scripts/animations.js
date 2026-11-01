import { gsap, ScrollTrigger, SplitText } from './gsap.js';

function getCanvasPoint(clientX, clientY) {
  const canvas = document.querySelector('#main').getBoundingClientRect();
  return { x: clientX - canvas.left, y: clientY - canvas.top };
}

function getPos(section, xPercent, yPercent) {
  if (!section) return { x: 0, y: 0 };
  const rect = section.getBoundingClientRect();
  return getCanvasPoint(rect.left + rect.width * xPercent, rect.top + rect.height * yPercent);
}

function getElementCenter(el) {
  if (!el) return { x: 0, y: 0 };
  const rect = el.getBoundingClientRect();
  return getCanvasPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function getHeroChipWidth() {
  return Math.min(Math.max(window.innerWidth * 0.335, 115), 482);
}

function getHeroOPos(s1, chipW = getHeroChipWidth()) {
  const heroO = document.querySelector("#hero-o");
  if (!heroO) return getPos(s1, 0.58, 0.42);
  const center = getElementCenter(heroO);
  // After the horizontal flip, the round body sits ~7.5% left of the image center.
  return {
    x: center.x + chipW * 0.075,
    y: center.y,
  };
}

function initMobileScrollScene({ headphone, s1, s2, s3, s4, s5, reduceMotion }) {
  const heroCanvas = s1.querySelector(".hero-center");
  const heroHeading = s1.querySelector('.heading');
  const artworkWidth = () => Math.min(window.innerWidth, 480);
  const point = (section, offsetX, offsetY) => {
    const rect = section.getBoundingClientRect();
    return getCanvasPoint(
      rect.left + rect.width / 2 + artworkWidth() * offsetX / 390,
      rect.top + heroCanvas.offsetHeight * offsetY / 844,
    );
  };
  const heroState = {
    x: () => getHeroOPos(s1, artworkWidth() * 170 / 390).x,
    // Measure the final letter position, excluding the heading's entrance translation.
    y: () => getHeroOPos(s1, artworkWidth() * 170 / 390).y - Number(gsap.getProperty(heroHeading, 'y')),
    xPercent: -50,
    yPercent: -50,
    width: () => artworkWidth() * 170 / 390,
    scaleX: -1,
    scaleY: 1,
    rotation: 0,
    autoAlpha: 1,
  };
  const placeHero = () => gsap.set(headphone, heroState);

  placeHero();
  ScrollTrigger.addEventListener("refreshInit", placeHero);
  const restoreHeroAtTop = () => {
    // Inactive scrub tweens can restore their previous start values during refresh.
    if (window.scrollY <= 1) placeHero();
  };
  ScrollTrigger.addEventListener('refresh', restoreHeroAtTop);

  // Browser chrome may resize the viewport without changing its width. Refresh
  // only when the actual artwork changes, rather than assuming vh === innerHeight.
  let canvasWidth = heroCanvas.offsetWidth;
  let canvasHeight = heroCanvas.offsetHeight;
  let refreshFrame = null;
  const resizeObserver = new ResizeObserver(() => {
    const width = heroCanvas.offsetWidth;
    const height = heroCanvas.offsetHeight;
    if (width === canvasWidth && height === canvasHeight) return;
    canvasWidth = width;
    canvasHeight = height;
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
  });
  resizeObserver.observe(heroCanvas);

  if (!reduceMotion) {
    gsap.from("#section1 .heading", { y: 18, opacity: 0, duration: 0.8, ease: "power2.out" });
    gsap.from(".hero-bag", { opacity: 0, duration: 1, stagger: 0.08 });

    // Positions and rotations follow the keping layers in the mobile design.
    const scenes = [
      { section: s2, x: 103.87, y: 460.67, width: 500, rotation: 50.86 },
      { section: s3, x: 109.44, y: 280.69, width: 500, rotation: 110.86 },
      { section: s4, x: 22, y: 552.625, width: 500, rotation: 0 },
    ];
    const sceneState = (scene) => ({
      x: () => point(scene.section, scene.x, scene.y).x,
      y: () => point(scene.section, scene.x, scene.y).y,
      width: () => artworkWidth() * scene.width / 390,
      scaleX: -1,
      rotation: scene.rotation,
      autoAlpha: 1,
    });
    for (const [index, scene] of scenes.entries()) {
      const previousSection = index === 0 ? s1 : scenes[index - 1].section;
      gsap.fromTo(headphone, index === 0 ? heroState : sceneState(scenes[index - 1]), {
        scrollTrigger: {
          trigger: scene.section,
          // A compact section may be shorter than the viewport. Finish its
          // incoming scene before starting the next transition on the same chip.
          start: () => `top ${Math.min(window.innerHeight, previousSection.getBoundingClientRect().height)}px`,
          end: "top top",
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
        ...sceneState(scene),
        ease: "power1.inOut",
        immediateRender: false,
      });
    }

    const firstPackage = s5.querySelector(".product-img-wrap");
    gsap.fromTo(headphone, sceneState(scenes.at(-1)), {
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

  return () => {
    resizeObserver.disconnect();
    cancelAnimationFrame(refreshFrame);
    ScrollTrigger.removeEventListener("refreshInit", placeHero);
    ScrollTrigger.removeEventListener('refresh', restoreHeroAtTop);
  };
}


// Keep the original breakpoints, coordinates, easing, scrubs, and SplitText entrance.
export function initAnimations() {
const siteHeader = document.querySelector("#site-header");
let headerTrigger;
let headerThemeTrigger;
if (siteHeader) {
  headerTrigger = ScrollTrigger.create({
    trigger: "#section1",
    start: "bottom 25%",
    onEnter: () => siteHeader.classList.add("is-visible"),
    onLeaveBack: () => siteHeader.classList.remove("is-visible"),
  });
  headerThemeTrigger = ScrollTrigger.create({
    trigger: '#section3',
    start: () => `top ${siteHeader.offsetHeight / 2}px`,
    end: () => `bottom ${siteHeader.offsetHeight / 2}px`,
    onToggle: ({ isActive }) => siteHeader.classList.toggle('is-over-dark', isActive),
  });
}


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


  return () => {
    mm.revert();
    headerTrigger?.kill();
    headerThemeTrigger?.kill();
    siteHeader?.classList.remove('is-visible', 'is-over-dark');
  };
}
