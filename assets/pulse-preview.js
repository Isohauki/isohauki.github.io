'use strict';

const tabsContainer = document.querySelector('[data-feature-tabs]');
const featureTabs = Array.from(tabsContainer.querySelectorAll('[data-feature-tab]'));
const panels = featureTabs.map(tab => document.getElementById(tab.hash.slice(1)));

function selectFeature(selected, animate = true) {
  featureTabs.forEach((tab, i) => {
    const active = i === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[i].hidden = !active;
    panels[i].inert = !active;
    panels[i].classList.toggle('is-entering', active && animate);
  });
}

if (featureTabs.length && panels.every(Boolean)) {
  tabsContainer.closest('.features').classList.add('is-interactive');
  tabsContainer.setAttribute('role', 'tablist');
  const initial = featureTabs.findIndex(tab => tab.hash === location.hash);
  featureTabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
    panels[i].tabIndex = 0;
    tab.addEventListener('click', event => {
      event.preventDefault();
      if (tab.getAttribute('aria-selected') !== 'true') selectFeature(i);
    });
    tab.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowRight': next = (i + 1) % featureTabs.length; break;
        case 'ArrowLeft': next = (i + featureTabs.length - 1) % featureTabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = featureTabs.length - 1; break;
        case ' ': next = i; break;
        default: return;
      }
      event.preventDefault();
      featureTabs[next].focus();
      if (featureTabs[next].getAttribute('aria-selected') !== 'true') selectFeature(next);
    });
  });
  selectFeature(Math.max(0, initial), false);
}
