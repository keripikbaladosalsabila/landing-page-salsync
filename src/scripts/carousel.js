import { gsap } from './gsap.js';

export function initProduksiCarousel() {
  const carousel = document.querySelector('#produksi-carousel');
  const track = document.querySelector('#produksi-track');
  if (!carousel || !track) return () => {};

  const events = new AbortController();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isUserInteracting = false;
  let resumeTimeout = null;
  let isPointerDown = false;
  let hasKeyboardFocus = false;
  let startX = 0;
  let startScrollLeft = 0;
  let virtualScroll = carousel.scrollLeft;
  const speed = 0.9;
  const listen = (target, event, handler, options = {}) => target.addEventListener(event, handler, { ...options, signal: events.signal });

  // The first duplicate's offset includes the full gap between the two sets.
  const getHalfWidth = () => {
    const duplicate = track.querySelector('[aria-hidden="true"]');
    return duplicate ? duplicate.offsetLeft - track.firstElementChild.offsetLeft : 0;
  };

  function wrapScroll() {
    const half = getHalfWidth();
    if (half <= 0) return;
    let offset = 0;
    if (carousel.scrollLeft >= half) offset = -half;
    else if (carousel.scrollLeft <= 0 && isUserInteracting) offset = half;
    if (offset) {
      carousel.scrollLeft += offset;
      if (isPointerDown) startScrollLeft += offset;
      virtualScroll = carousel.scrollLeft;
    }
  }

  function pauseAutoScroll(delay = 1200) {
    isUserInteracting = true;
    clearTimeout(resumeTimeout);
    resumeTimeout = setTimeout(() => {
      if (!isPointerDown) {
        virtualScroll = carousel.scrollLeft;
        isUserInteracting = false;
      }
    }, delay);
  }

  listen(carousel, 'pointerdown', (event) => {
    hasKeyboardFocus = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    isPointerDown = true;
    isUserInteracting = true;
    clearTimeout(resumeTimeout);
    carousel.classList.add('is-dragging');
    startX = event.pageX;
    startScrollLeft = carousel.scrollLeft;
  });

  listen(window, 'pointermove', (event) => {
    if (!isPointerDown) return;
    carousel.scrollLeft = startScrollLeft - (event.pageX - startX);
    wrapScroll();
  });

  function endPointerDrag() {
    if (!isPointerDown) return;
    isPointerDown = false;
    carousel.classList.remove('is-dragging');
    pauseAutoScroll(1000);
  }

  listen(window, 'pointerup', endPointerDrag);
  listen(window, 'pointercancel', endPointerDrag);
  listen(carousel, 'touchstart', () => {
    hasKeyboardFocus = false;
    isUserInteracting = true;
    clearTimeout(resumeTimeout);
  }, { passive: true });
  for (const event of ['touchend', 'touchcancel']) listen(carousel, event, () => pauseAutoScroll(), { passive: true });
  listen(carousel, 'wheel', (event) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey) {
      hasKeyboardFocus = false;
      pauseAutoScroll();
      wrapScroll();
    }
  }, { passive: true });
  listen(carousel, 'scroll', () => {
    if (isUserInteracting) wrapScroll();
  }, { passive: true });

  listen(carousel, 'focusin', () => {
    hasKeyboardFocus = carousel.matches(':focus-visible');
    pauseAutoScroll();
  });
  listen(carousel, 'focusout', () => {
    hasKeyboardFocus = false;
    pauseAutoScroll();
  });
  listen(carousel, 'keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    hasKeyboardFocus = true;
    event.preventDefault();
    pauseAutoScroll();
    const itemWidth = track.children[1].offsetLeft - track.children[0].offsetLeft;
    if (event.key === 'Home') carousel.scrollLeft = 1;
    else if (event.key === 'End') carousel.scrollLeft = getHalfWidth() - itemWidth;
    else {
      if (event.key === 'ArrowLeft' && carousel.scrollLeft < itemWidth) carousel.scrollLeft += getHalfWidth();
      carousel.scrollLeft += event.key === 'ArrowLeft' ? -itemWidth : itemWidth;
      wrapScroll();
    }
  });

  const tick = () => {
    // Keyboard focus pauses motion; mouse/touch interactions still resume on the original timer.
    if (isUserInteracting || isPointerDown || reducedMotion.matches || document.hidden || hasKeyboardFocus) return;
    const half = getHalfWidth();
    if (half <= 0) return;
    virtualScroll = (virtualScroll + speed * gsap.ticker.deltaRatio(60)) % half;
    carousel.scrollLeft = virtualScroll;
  };
  gsap.ticker.add(tick);

  return () => {
    events.abort();
    clearTimeout(resumeTimeout);
    gsap.ticker.remove(tick);
    carousel.classList.remove('is-dragging');
  };
}
