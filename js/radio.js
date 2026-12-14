/* Radio (Jo): DBS is the main station; Kairi FM and Q95 are in the ▾ menu. Nothing loads until play is pressed.
   Stream addresses from the Radio Browser directory. If a stream fails, the button offers that station's website. */
(() => {
  const ST = {
    dbs: {name: 'DBS Radio', url: 'https://stream.dbcradio.net:8005/live', home: 'https://dbcradio.net/'},
    kairi: {name: 'Kairi FM', url: 'https://stream.zeno.fm/ych5ixtx51ktv', home: 'https://tunein.com/radio/Kairi-FM-Jams-931-s9521/'},
    q95: {name: 'Q95 FM', url: 'https://sonic01.instainternet.com/8306/stream', home: 'https://tunein.com/radio/WICEQ95FM-953-s2399'},
  };
  const b = document.getElementById('radio'), pick = document.getElementById('rpick'), menu = document.getElementById('rmenu');
  if (!b) return;
  const label = b.querySelector('.rl'); let a = null, cur = 'dbs';
  const set = (st, text) => { b.dataset.st = st; b.setAttribute('aria-pressed', st === 'on' || st === 'load'); label.textContent = text; b.title = 'Listen to ' + ST[cur].name + ' live'; };
  const stop = () => { if (a) { a.pause(); a.removeAttribute('src'); a.load(); } set('off', ST[cur].name); };
  const play = () => {
    if (!a) {
      a = new Audio(); a.preload = 'none';
      a.addEventListener('playing', () => set('on', ST[cur].name + ' live'));
      a.addEventListener('waiting', () => b.dataset.st === 'on' && set('load', 'Loading…'));
      a.addEventListener('error', () => { if (a.getAttribute('src')) set('err', ST[cur].name + ' off air · open site'); });
    }
    set('load', 'Loading…'); a.src = ST[cur].url + (ST[cur].url.includes('?') ? '&' : '?') + 't=' + Date.now();
    a.play().catch(() => set('err', ST[cur].name + ' off air · open site'));
  };
  b.addEventListener('click', () => {
    if (b.dataset.st === 'err') { window.open(ST[cur].home, '_blank', 'noopener'); stop(); return; }
    if (b.dataset.st === 'on' || b.dataset.st === 'load') return stop();
    play();
  });
  const open = v => { menu.hidden = !v; pick.setAttribute('aria-expanded', v); };
  pick.addEventListener('click', e => { e.stopPropagation(); open(menu.hidden); });
  menu.addEventListener('click', e => {
    const m = e.target.closest('[data-s]'); if (!m) return;
    open(false); const was = b.dataset.st === 'on' || b.dataset.st === 'load';
    if (a) { a.pause(); a.removeAttribute('src'); }
    cur = m.dataset.s; menu.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('cur', x === m));
    play();
  });
  document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.radiogrp')) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) open(false); });
  menu.querySelector('[data-s=dbs]').classList.add('cur');
})();
