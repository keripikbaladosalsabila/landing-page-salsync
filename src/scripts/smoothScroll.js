import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap.js';

export function initSmoothScroll() {
  let lenis = null;
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const instance = new Lenis({
      smoothWheel: true,
      syncTouch: true,
      syncTouchLerp: 0.1,
      anchors: true,
      autoRaf: false,
      virtualScroll: ({ deltaX, deltaY, event }) => {
        const inCarousel = event.target instanceof Element && event.target.closest('#produksi-carousel');
        return !(inCarousel && (Math.abs(deltaX) > Math.abs(deltaY) || event.shiftKey));
      },
    });
    lenis = instance;
    instance.on('scroll', ScrollTrigger.update);
    const tick = (time) => instance.raf(time * 1000);
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      instance.off('scroll', ScrollTrigger.update);
      instance.destroy();
      lenis = null;
    };
  });

  return {
    resize: () => lenis?.resize(),
    destroy: () => media.revert(),
  };
}
