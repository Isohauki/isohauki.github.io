(() => {
  'use strict';
  const fi = document.documentElement.lang === 'fi';
  const translate = (finnish, english) => fi ? finnish : english;
  const screens = Array.from(document.querySelectorAll('[data-screen]'));
  const preview = document.querySelector('.device a');
  const picture = preview.querySelector('img');
  const arrows = document.querySelector('.arrows');
  const description = document.querySelector('.screen-summary');
  const selector = document.createElement('select');
  selector.className = 'mobile-screens';
  selector.setAttribute('aria-label', translate('Sovellusnäkymä','App screen'));
  screens.forEach((screen,index) => selector.add(new Option(screen.textContent, String(index))));
  document.querySelector('.picker').prepend(selector);
  selector.addEventListener('change', () => select(selector.selectedIndex));
  let active = 0;

  function select(index) {
    active = (index + screens.length) % screens.length;
    selector.selectedIndex = active;
    const link = screens[active];
    screens.forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'true');
    const name = link.textContent;
    preview.href = link.href;
    preview.dataset.caption = name;
    preview.setAttribute('aria-label', translate('Suurenna kuva', 'Enlarge screen') + ' · ' + name);
    picture.alt = name;
    picture.src = link.href;
    arrows.querySelector('span').textContent = (active + 1) + ' / ' + screens.length;
    description.querySelector('h3').textContent = name;
    description.querySelector('p').textContent = link.dataset.description;
  }

  picture.addEventListener('load', () => picture.classList.add('entered'));
  picture.addEventListener('animationend', () => picture.classList.remove('entered'));
  screens.forEach((link, index) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(index);
  }));
  function showScreen(key) {
    const index = screens.findIndex(link => link.dataset.screen === key);
    if (index >= 0) select(index);
  }
  document.querySelectorAll('[data-open]').forEach(link => {
    link.addEventListener('click', () => showScreen(link.dataset.open));
  });
  const roles = document.querySelectorAll('[data-audience]');
  const headline = document.getElementById('headline');
  roles.forEach(role => role.addEventListener('click', () => {
    roles.forEach(other => other.setAttribute('aria-pressed', String(role === other)));
    headline.firstChild.textContent = role.dataset.first + ' ';
    headline.querySelector('span').textContent = role.dataset.last;
    document.querySelector('.lead-words p').textContent = role.dataset.intro;
    showScreen(role.dataset.audience);
  }));
  arrows.hidden = false;
  arrows.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => select(active + Number(button.dataset.dir)));
  });
  preview.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    select(active + (event.key === 'ArrowRight' ? 1 : -1));
  });
  let start;
  let suppressClick = false;
  preview.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
    suppressClick = false;
  }, {passive:true});
  preview.addEventListener('touchcancel', () => { start = null; });
  preview.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const distance = end.clientX - start.clientX;
    if (Math.abs(distance) > 40 && Math.abs(distance) > Math.abs(end.clientY - start.clientY) * 1.5) {
      suppressClick = true;
      select(active + (distance < 0 ? 1 : -1));
      setTimeout(() => { suppressClick = false; }, 350);
    }
    start = null;
  }, {passive:true});
  preview.addEventListener('click', event => {
    if (suppressClick && event.detail) event.preventDefault();
  });

  // One short walkthrough. Stop when the visitor leaves or takes control.
  const story = document.querySelector('.broadcast');
  const frames = Array.from(story.querySelectorAll('.cue'));
  const bars = story.querySelectorAll('.parts i');
  const play = story.querySelector('[data-play]');
  const next = story.querySelector('[data-step]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let position = 0;
  let timer;
  let started = false;

  function display(index) {
    position = index;
    frames.forEach((frame, i) => { frame.hidden = i !== index; });
    bars.forEach((bar, i) => bar.classList.toggle('passed', i <= index));
    story.querySelector('.step-index').textContent = (index + 1) + ' / ' + frames.length;
    next.textContent = index === frames.length - 1
      ? translate('Alkuun ↺', 'Restart ↺') : translate('Seuraava →', 'Next →');
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = translate('Toista', 'Play');
    story.querySelector('.frame').setAttribute('aria-live', 'polite');
  }
  function run() {
    started = true;
    if (position === frames.length - 1) display(0);
    story.querySelector('.frame').setAttribute('aria-live', 'off');
    play.textContent = translate('Tauko', 'Pause');
    timer = setInterval(() => {
      display(position + 1);
      if (position === frames.length - 1) stop();
    }, 3200);
  }
  play.addEventListener('click', () => timer ? stop() : run());
  next.addEventListener('click', () => {
    started = true;
    stop();
    display((position + 1) % frames.length);
  });
  motion.addEventListener?.('change', () => { if (motion.matches) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  story.hidden = false;
  display(0);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
      else if (entry.intersectionRatio >= .65 && !started && !motion.matches && !document.hidden) run();
    }, {threshold:[0, .65]}).observe(story);
  }
})();