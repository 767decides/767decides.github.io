/* Dark by default. Remembers a visitor's choice of light mode on their own device. */
(() => {
  const root = document.documentElement;
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  if (saved === 'light') root.classList.add('light');
  const label = b => {
    const light = root.classList.contains('light');
    b.innerHTML = light ? '<span class="tic">☾</span><span class="tlb"> Dark mode</span>' : '<span class="tic">☀</span><span class="tlb"> Light mode</span>'; b.title = light ? 'Dark mode' : 'Light mode'; b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(light));
  };
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('theme');
    if (!b) return;
    label(b);
    b.addEventListener('click', () => {
      root.classList.toggle('light');
      try { localStorage.setItem('theme', root.classList.contains('light') ? 'light' : 'dark'); } catch (e) {}
      label(b);
    });
  });
})();
