// Pauses looping effects (fireworks, reels, rolls, ripples) while they are off screen. Nothing changes on screen.
const SEL = '.fw,.fwg,.fwtxt,.wreel,.lastup,.ticker .trk,.mrip,.rip';
// Fireworks (Jo, 15 Dec): burst for about 10 seconds when a winner first shows, then stop. The glow and ticks stay.
// A redraw makes new fireworks for the same winner, so each one is keyed and stopped 11s after it was first on screen.
const FW_MS = 11000, fwStart = new Map();
function limit(el) {
  if (el.dataset.fwl) return; el.dataset.fwl = 1;
  const host = el.closest('[id]'), key = (host ? host.id : '') + '|' + (el.getAttribute('transform') || (el.previousElementSibling || {}).textContent || '');
  const now = performance.now(); if (!fwStart.has(key)) fwStart.set(key, now);
  const left = fwStart.get(key) + FW_MS - now;
  if (left <= 0) el.classList.add('fwdone'); else setTimeout(() => el.classList.add('fwdone'), left);
}
export function pauseOffscreen() {
  const seen = new WeakSet();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) { e.target.classList.toggle('offs', !e.isIntersecting); if (e.isIntersecting && e.target.matches('.fw,.fwg')) limit(e.target); } }, { rootMargin: '120px' }) : { observe: el => el.matches('.fw,.fwg') && limit(el) };
  const scan = () => { for (const el of document.querySelectorAll(SEL)) if (!seen.has(el)) { seen.add(el); io.observe(el); } };
  let q = 0;
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; scan(); }); }).observe(document.body, { childList: true, subtree: true });
  scan();
}
