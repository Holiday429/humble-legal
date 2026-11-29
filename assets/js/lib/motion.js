/* Motion preferences and visibility helpers. */

export const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Run `fn` once, the first time `node` comes near the viewport. */
export function whenNear(node, fn, rootMargin = "300px") {
  if (!("IntersectionObserver" in window)) { fn(); return; }
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { rootMargin });
  io.observe(node);
}

/** Call `fn(visible)` whenever `node` enters or leaves the viewport. */
export function watchVisible(node, fn, threshold = 0.25) {
  if (!("IntersectionObserver" in window)) { fn(true); return () => {}; }
  const io = new IntersectionObserver(([e]) => fn(e.isIntersecting), { threshold });
  io.observe(node);
  return () => io.disconnect();
}
