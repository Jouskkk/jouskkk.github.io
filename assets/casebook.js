(() => {
  'use strict';
  const gallery = document.getElementById('casebook');
  const dialog = document.getElementById('case-figure');
  if (!gallery || !dialog || typeof dialog.showModal !== 'function') return;

  const image = dialog.querySelector('#plate-image');
  const title = dialog.querySelector('#plate-title');
  const description = dialog.querySelector('#plate-description');
  const original = dialog.querySelector('#plate-file');
  let opener = null;

  const companion = dialog.querySelector('.plate-companion');
  let alternate = null;

  function showPlate(link) {
    title.textContent = link.dataset.title;
    description.textContent = link.dataset.description;
    image.alt = link.dataset.title;
    image.src = link.href;
    original.href = link.href;
    dialog.toggleAttribute('data-structure', link.hasAttribute('data-structure'));
    alternate = Array.from(link.closest('figure').querySelectorAll('.plate-open'))
      .find(candidate => candidate !== link);
    companion.hidden = !alternate;
    if (alternate) {
      const prefix = document.documentElement.lang === 'en' ? 'Also in this case · ' : '同一案例 · ';
      companion.textContent = prefix + alternate.dataset.title;
    }
  }

  companion.addEventListener('click', () => { if (alternate) showPlate(alternate); });
  gallery.querySelectorAll('.plate-open').forEach(link => link.setAttribute('aria-haspopup', 'dialog'));
  gallery.addEventListener('click', event => {
    const link = event.target.closest('.plate-open');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    opener = link;
    showPlate(link);
    dialog.showModal();
    document.documentElement.classList.add('modal-open');
  });

  dialog.querySelector('.plate-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open');
    image.removeAttribute('src');
    if (opener) opener.focus({preventScroll:true});
    opener = null;
    alternate = null;
  });
})();
