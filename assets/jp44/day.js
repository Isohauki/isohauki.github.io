import {reel} from './event.js?v=52-1';

const fi = document.documentElement.lang === 'fi';
const t = (a,b) => fi ? a : b;
const demo = document.querySelector('#demo');
const tour = document.querySelector('#features');
const panes = [...demo.querySelectorAll('.film-pane')];
const captions = [...demo.querySelectorAll('.film-caption')];
reel(demo, panes.length, index => {
  panes.forEach((pane, i) => {
    pane.toggleAttribute('data-current', i === index);
    captions[i].toggleAttribute('data-current', i === index);
    captions[i].inert = i !== index;
  });
}, 4900, {play:t('Jatka kisademoa','Play demo'), pause:t('Pysäytä kisademo','Pause demo')});

// The same links also work as a gallery with scripting off.
const screens = [...tour.querySelectorAll('[data-screen]')];
const preview = tour.querySelector('[data-zoom]');
const description = tour.querySelector('.screen-summary');
const selector = document.createElement('select');
selector.className = 'mobile-screens';
selector.setAttribute('aria-label', t('Sovellusnäkymä','App screen'));
screens.forEach((screen,index) => selector.add(new Option(screen.textContent, String(index))));
tour.querySelector('.picker').prepend(selector);
const preload = new Image();
let sequence = 0;
function show(index) {
  const link = screens[index], name = link.textContent;
  const token = ++sequence;
  selector.selectedIndex = index;
  for (const screen of screens) screen.removeAttribute('aria-current');
  link.setAttribute('aria-current','true');
  description.querySelector('h3').textContent = name;
  description.querySelector('p').textContent = link.dataset.description;
  preview.href = link.href;
  preview.dataset.caption = name;
  preview.setAttribute('aria-label', t('Suurenna kuva','Enlarge screen') + ' · ' + name);
  const old = preview.querySelector('img:not(.leaving)');
  if (old.src === link.href) return;
  const img = new Image(780,1630);
  img.alt = name;
  img.src = link.href;
  function replace() {
    if (sequence !== token) return;
    preview.querySelector('.leaving')?.remove();
    old.className = 'leaving';
    old.alt = '';
    preview.prepend(img);
    setTimeout(() => old.remove(), 480);
  }
  img.decode().then(replace, () => {
    if (sequence !== token) return;
    old.alt = name;
    old.src = link.href;
  });
  preload.src = screens[(index + 1) % screens.length].href;
}
const select = reel(tour, screens.length, show, 6800, {
  play:t('Jatka esittelyä','Play slideshow'), pause:t('Pysäytä esittely','Pause slideshow')
});
selector.addEventListener('change', () => select(selector.selectedIndex));
screens.forEach((link, index) => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  select(index);
}));
function choose(key) {
  const i = screens.findIndex(s => s.dataset.screen === key);
  if (i !== -1) select(i);
}
for (const link of document.querySelectorAll('[data-open]')) {
  link.addEventListener('click', () => choose(link.dataset.open));
}
const roles = document.querySelectorAll('[data-audience]');
const headline = document.getElementById('headline');
roles.forEach(role => role.addEventListener('click', () => {
  roles.forEach(r => r.setAttribute('aria-pressed', String(role === r)));
  headline.firstChild.textContent = role.dataset.first + ' ';
  headline.querySelector('span').textContent = role.dataset.last;
  document.querySelector('.lead-words p').textContent = role.dataset.intro;
  choose(role.dataset.audience);
}));
