// Pauses looping effects (fireworks, reels, rolls, ripples) while they are off screen. Nothing changes on screen.
const SEL = '.fw,.fwg,.fwtxt,.wreel,.lastup,.ticker .trk,.mrip,.rip';
export function pauseOffscreen() {
  if (!('IntersectionObserver' in window)) return;
  const seen = new WeakSet();
  const io = new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('offs', !e.isIntersecting); }, { rootMargin: '120px' });
  const scan = () => { for (const el of document.querySelectorAll(SEL)) if (!seen.has(el)) { seen.add(el); io.observe(el); } };
  let q = 0;
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; scan(); }); }).observe(document.body, { childList: true, subtree: true });
  scan();
}
