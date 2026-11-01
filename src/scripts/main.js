import { ScrollTrigger } from './gsap.js';
import { initAnimations } from './animations.js';
import { initSmoothScroll } from './smoothScroll.js';
import { initProduksiCarousel } from './carousel.js';

let cleanup = null;
let generation = 0;

function dispose() {
  generation += 1;
  cleanup?.();
  cleanup = null;
}

async function initialize() {
  dispose();
  const current = generation;
  // SplitText and chip coordinates must use the final local-font metrics.
  await document.fonts.ready;
  if (current !== generation) return;

  const events = new AbortController();
  const smoothScroll = initSmoothScroll();
  const destroyAnimations = initAnimations();
  const destroyCarousel = initProduksiCarousel();
  const refresh = () => ScrollTrigger.refresh();
  const root = document.documentElement;
  root.classList.add('animations-ready');
  ScrollTrigger.addEventListener('refresh', smoothScroll.resize);
  window.addEventListener('load', refresh, { once: true, signal: events.signal });

  cleanup = () => {
    events.abort();
    ScrollTrigger.removeEventListener('refresh', smoothScroll.resize);
    destroyCarousel();
    destroyAnimations();
    smoothScroll.destroy();
    root.classList.remove('animations-ready');
  };
  refresh();
}

const onPageShow = (event) => {
  if (event.persisted) initialize();
};
window.addEventListener('pagehide', dispose);
window.addEventListener('pageshow', onPageShow);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    dispose();
    window.removeEventListener('pagehide', dispose);
    window.removeEventListener('pageshow', onPageShow);
  });
}

initialize();
