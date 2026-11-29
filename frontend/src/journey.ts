/** Shared scroll progress (0..1), smoothed by GSAP. Read in rAF loops; never stored in React state. */
export const journey = { p: 0 }
export const seg = (p: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t) }
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
