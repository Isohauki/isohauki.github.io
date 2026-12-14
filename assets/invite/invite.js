(() => {
  'use strict';
  const fi = document.documentElement.lang === 'fi';
  const url = document.querySelector('link[rel=canonical]').href;
  const email = new URL(document.querySelector('a.cta').href).pathname;
  const share = document.querySelector('#share');
  const dialog = document.querySelector('dialog');
  const field = document.querySelector('#url');
  const notice = document.querySelector('.toast');
  const message = dialog.querySelector('[role=status]');
  let timer;

  function notify(text) {
    clearTimeout(timer);
    notice.textContent = text;
    timer = setTimeout(() => { notice.textContent = ''; }, 3300);
  }

  function showLink() {
    if (typeof dialog.showModal !== 'function') {
      window.prompt(fi ? 'Kopioi kutsulinkki' : 'Copy invitation link', url);
      return;
    }
    message.textContent = '';
    field.value = url;
    dialog.showModal();
    field.focus();
    field.select();
  }

  share.hidden = false;
  share.addEventListener('click', async () => {
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title: document.title, url });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    showLink();
  });
  document.querySelector('#close').addEventListener('click', () => dialog.close());
  field.addEventListener('click', () => field.select());

  for (const button of document.querySelectorAll('[data-copy]')) {
    button.hidden = false;
    button.addEventListener('click', async () => {
      const isLink = button.dataset.copy === 'link';
      try {
        await navigator.clipboard.writeText(isLink ? url : email);
        if (isLink) {
          dialog.close();
          notify(fi ? 'Kutsulinkki kopioitu' : 'Invitation link copied');
        } else {
          notify(fi ? 'Sähköpostiosoite kopioitu' : 'Email address copied');
        }
      } catch {
        if (isLink) {
          field.focus();
          field.select();
          message.textContent = fi ? 'Kopioi valittu linkki.' : 'Copy the selected link.';
        } else {
          const range = document.createRange();
          range.selectNodeContents(document.querySelector('.address a'));
          window.getSelection().removeAllRanges();
          window.getSelection().addRange(range);
          notify(fi ? 'Kopioi valittu osoite.' : 'Copy the selected address.');
        }
      }
    });
  }
})();
