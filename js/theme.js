/* Dark only (Jo, 16 Dec): phone browsers that force their own dark mode broke the light theme, so the site has one look. */
try { localStorage.removeItem('theme'); } catch (e) {}
document.documentElement.classList.remove('light');
