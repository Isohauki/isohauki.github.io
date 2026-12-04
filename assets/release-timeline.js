'use strict';

const languageLink = document.querySelector('.bar .lang');
const languagePath = languageLink.getAttribute('href');

function revealLinkedRelease() {
  const target = document.getElementById(location.hash.slice(1));
  const release = target?.closest('.release-entry');
  languageLink.setAttribute('href', release ? languagePath + location.hash : languagePath);
  if (release) {
    release.open = true;
    target.scrollIntoView({block: 'start'});
  }
}

window.addEventListener('hashchange', revealLinkedRelease);
revealLinkedRelease();
