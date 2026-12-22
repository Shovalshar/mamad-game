// Show the page once the fonts are in and main.js has drawn the home screen, so the first frame is laid
// out with the real fonts and the hero's name (no jump on a slow first visit).
// style.css also reveals it after 2s on its own, in case this never runs.
(() => {
  const reveal = () => document.documentElement.classList.add('ready');
  const drawn = new Promise((r) => (window.__mamadDrawn ? r() : window.addEventListener('mamad:drawn', r, { once: true })));
  const fonts = document.fonts && document.fonts.load
    ? Promise.race([Promise.all(['700 1em Fredoka', '400 1em Rubik'].map((f) => document.fonts.load(f, 'אב12'))),
        new Promise((r) => setTimeout(r, 1500))])
    : Promise.resolve();
  Promise.all([fonts.catch(() => {}), drawn]).then(reveal);
})();
