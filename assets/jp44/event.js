// A shared clock for the competition and the app tour. No work outside the viewport.
export function reel(root, length, render, period, labels) {
  const panel = root.querySelector('.transport');
  const surface = root.querySelector('[data-surface]');
  const toggle = panel.querySelector('[data-toggle]');
  const bars = [...panel.querySelectorAll('i')];
  const count = panel.querySelector('[data-count]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('.viewer');
  let current = 0;
  let visible = !('IntersectionObserver' in window);
  let paused = reduce.matches;
  let timer;
  let clock;
  let remaining = period;

  function sync() {
    const running = visible && !paused && !document.hidden && !viewer?.open;
    toggle.setAttribute('aria-label', paused ? labels.play : labels.pause);
    toggle.title = toggle.getAttribute('aria-label');
    panel.classList.toggle('paused', paused);
    root.classList.toggle('is-playing', running);
    root.querySelector('[aria-live]')?.setAttribute('aria-live', paused ? 'polite' : 'off');
    if (!running && timer != null) {
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(50, remaining - (performance.now() - clock));
    } else if (running && timer == null) {
      clock = performance.now();
      timer = setTimeout(() => select(current + 1), remaining);
    }
  }

  function select(index) {
    clearTimeout(timer);
    timer = null;
    remaining = period;
    current = (index + length) % length;
    bars.forEach((bar, i) => {
      bar.classList.toggle('passed', i < current);
      bar.classList.toggle('active', i === current);
    });
    count.textContent = [current + 1, length].map(v => String(v).padStart(2, '0')).join(' / ');
    render(current);
    sync();
  }

  root.style.setProperty('--delay', period + 'ms');
  toggle.addEventListener('click', () => { paused = !paused; sync(); });
  for (const button of panel.querySelectorAll('[data-dir]')) {
    button.addEventListener('click', () => select(current + Number(button.dataset.dir)));
  }
  root.addEventListener('keydown', e => {
    if (e.target.closest('select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    select(current + (e.key === 'ArrowRight' ? 1 : -1));
  });
  let touch, suppressUntil = 0;
  surface.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
    suppressUntil = 0;
  }, {passive: true});
  surface.addEventListener('touchcancel', () => { touch = null; });
  surface.addEventListener('touchend', e => {
    if (!touch) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    if (Math.abs(dx) > Math.max(40, Math.abs(end.clientY - touch.clientY) * 1.5)) {
      suppressUntil = performance.now() + 400;
      select(current + (dx < 0 ? 1 : -1));
    }
    touch = null;
  }, {passive:true});
  surface.addEventListener('click', e => {
    if (e.detail && performance.now() < suppressUntil) e.preventDefault();
  });
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', () => { paused = reduce.matches; sync(); });
  if (viewer) new MutationObserver(sync).observe(viewer, {attributes:true, attributeFilter:['open']});
  if (!visible) new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.18;
    sync();
  }, {threshold:[0, 0.18]}).observe(surface);
  panel.hidden = false;
  select(0);
  return select;
}
