'use strict';
for (const tour of document.querySelectorAll('.tour')) {
  const choices = [...tour.querySelectorAll('details')];
  const preview = tour.querySelector('.stage a');
  function select(choice) {
    const source = choice.querySelector('.inline-shot');
    if (!source || !preview) return;
    for (const other of choices) if (other !== choice) other.open = false;
    preview.href = source.href;
    preview.setAttribute('aria-label', source.getAttribute('aria-label'));
    preview.dataset.caption = source.dataset.caption;
    const target = preview.querySelector('img');
    target.src = source.href;
    target.alt = source.querySelector('img').alt;
    const frame = preview.querySelector('.phone');
    frame.classList.remove('swap');
    void frame.offsetWidth;
    frame.classList.add('swap');
  }
  for (const choice of choices) choice.addEventListener('toggle', () => {
    if (choice.open) select(choice);
    else if (!choices.some(item => item.open)) choice.open = true;
  });
  const first = choices.find(item => item.open);
  if (first) { select(first); tour.classList.add('enhanced'); }
}
const viewer = document.querySelector('.viewer');
if (viewer && typeof viewer.showModal === 'function') {
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-zoom]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewer.querySelector('img').src = link.href;
    viewer.querySelector('img').alt = link.querySelector('img').alt;
    viewer.querySelector('strong').textContent = link.dataset.caption;
    viewer.showModal();
  });
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => { if (e.target !== viewer) return; const b = viewer.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) viewer.close(); });
}
const menu = document.querySelector('.mobnav');
if (menu) {
  document.addEventListener('click', e => { if (e.target.closest('.mobnav a') || !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
}
const releases = document.querySelector('.release-timeline');
if (releases) {
  const language = document.querySelector('.mast .lang'), base = language.getAttribute('href');
  function openRelease() {
    const id = location.hash.slice(1), el = document.getElementById(id);
    const entry = el && el.closest('details');
    language.href = entry ? base + location.hash : base;
    if (entry) { entry.open = true; entry.querySelector('summary').scrollIntoView({block:'start'}); }
  }
  window.addEventListener('hashchange', openRelease); openRelease();
}

