/* DBS Radio live (Jo): a play/pause button in the masthead. Nothing loads until it is pressed.
   Stream address from the Radio Browser directory (DBS Radio, MP3 96k). If it fails, the button offers the DBS website instead. */
(() => {
  const STREAM = 'https://stream.dbcradio.net:8005/live', HOME = 'https://dbcradio.net/';
  const b = document.getElementById('radio'); if (!b) return;
  const label = b.querySelector('.rl'); let a = null;
  const set = (st, text) => { b.dataset.st = st; b.setAttribute('aria-pressed', st === 'on' || st === 'load'); label.textContent = text; };
  const stop = () => { if (a) { a.pause(); a.removeAttribute('src'); a.load(); } set('off', 'DBS Radio'); };
  b.addEventListener('click', () => {
    if (b.dataset.st === 'err') { window.open(HOME, '_blank', 'noopener'); return; }
    if (b.dataset.st === 'on' || b.dataset.st === 'load') return stop();
    if (!a) {
      a = new Audio(); a.preload = 'none';
      a.addEventListener('playing', () => set('on', 'DBS live'));
      a.addEventListener('waiting', () => b.dataset.st === 'on' && set('load', 'Loading…'));
      a.addEventListener('error', () => { if (a.getAttribute('src')) set('err', 'Radio off air · open DBS'); });
    }
    set('load', 'Loading…'); a.src = STREAM + '?t=' + Date.now();
    a.play().catch(() => set('err', 'Radio off air · open DBS'));
  });
})();
