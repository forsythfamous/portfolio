// Marks the section being read in the case-study contents list.
(() => {
  const links = [...document.querySelectorAll('[data-toc] a')];
  const targets = links.map((a) => document.getElementById(a.hash.slice(1)));
  let queued = false;

  const update = () => {
    queued = false;
    let current = -1;
    targets.forEach((t, i) => {
      if (t && t.getBoundingClientRect().top < 140) current = i;
    });
    // The last sections can be too short to reach the top of the window.
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = links.length - 1;
    links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  };

  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });
  update();
})();
