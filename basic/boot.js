// Show the page once the fonts are in, so the first frame is laid out with the real fonts (no jump on swap).
// style.css also reveals it after 2s on its own, in case this never runs.
(() => {
  const reveal = () => document.documentElement.classList.add('ready');
  if (!document.fonts || !document.fonts.load) return reveal();
  const fonts = ['700 1em Fredoka', '400 1em Rubik'].map((f) => document.fonts.load(f, 'אב12'));
  Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 1500))]).then(reveal, reveal);
})();
