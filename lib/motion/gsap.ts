import { gsap } from 'gsap';

// Every animation loop shares this ticker, in step with Lenis
gsap.ticker.lagSmoothing(0);

export { gsap };
