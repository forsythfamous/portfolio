// "Trace a deploy": walks the hero diagram one step at a time, only when asked.
// Sets data-* and SVG geometry attributes, never styles, so the CSP holds.
(() => {
  const root = document.querySelector('[data-trace]');
  const figure = document.querySelector('[data-topology="site"]');
  if (!root || !figure) return;

  const button = root.querySelector('[data-trace-play]');
  const idle = root.querySelector('[data-trace-idle]');
  const steps = [...root.querySelectorAll('[data-trace-step]')];
  const svgs = [...figure.querySelectorAll('svg.topo')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const STEP_MS = 4000;
  const TRAVEL_MS = 900;
  let timer = 0;
  let run = 0;

  const clear = () => {
    run++;
    delete root.dataset.running;
    clearTimeout(timer);
    for (const svg of svgs) {
      svg.querySelectorAll('[data-step]').forEach((el) => el.removeAttribute('data-step'));
      svg.querySelectorAll('.packet').forEach((el) => el.remove());
      delete svg.dataset.tracing;
    }
  };

  const say = (current) => {
    idle.hidden = Boolean(current);
    for (const s of steps) s.hidden = s !== current;
  };

  const travel = (svg, path) => {
    if (still.matches || !svg.getClientRects().length) return;
    const mine = run;
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'packet');
    dot.setAttribute('r', '5');
    const length = path.getTotalLength();
    const started = performance.now();
    const frame = (now) => {
      const t = Math.min(Math.max((now - started) / TRAVEL_MS, 0), 1);
      if (mine !== run || t === 1) return dot.remove();
      const p = path.getPointAtLength(length * t * (2 - t));
      dot.setAttribute('cx', p.x);
      dot.setAttribute('cy', p.y);
      if (!dot.parentNode) svg.append(dot);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  const stop = () => {
    clear();
    button.textContent = 'Trace a deploy';
    say(null);
  };

  const go = (i) => {
    const id = steps[i].dataset.traceStep;
    const from = i > 0 ? steps[i - 1].dataset.traceStep : null;
    // Copied once per run, so the live region is not re-announced on every edge check.
    const live = steps[i].querySelector('[data-trace-live]');
    if (live) live.textContent = figure.querySelector('.node[data-node="pages"] .tech').textContent;
    say(steps[i]);
    for (const svg of svgs) {
      svg.dataset.tracing = '';
      svg.querySelectorAll('.node[data-step]').forEach((n) => (n.dataset.step = 'done'));
      svg.querySelector(`.node[data-node="${id}"]`).dataset.step = 'now';
      const path = from && svg.querySelector(`.flow[data-from="${from}"][data-to="${id}"]`);
      if (path) {
        path.dataset.step = '';
        travel(svg, path);
      }
    }
    if (i + 1 < steps.length) {
      timer = setTimeout(() => go(i + 1), STEP_MS);
    } else {
      // The last step stays readable; only the dimming is lifted.
      timer = setTimeout(() => {
        clear();
        button.textContent = 'Trace again';
      }, STEP_MS);
    }
  };

  button.addEventListener('click', () => {
    if (button.textContent === 'Stop') return stop();
    clear();
    // Inspection and tracing both dim the diagram; only one may be active.
    for (const svg of svgs) svg.dispatchEvent(new Event('topology:reset'));
    button.textContent = 'Stop';
    root.dataset.running = '';
    go(0);
    if (getComputedStyle(root).position === 'sticky') root.scrollIntoView({ block: 'start' });
  });

  root.hidden = false;
})();
