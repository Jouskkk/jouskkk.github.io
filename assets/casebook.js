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

  gallery.querySelectorAll('.plate-open').forEach(link => link.setAttribute('aria-haspopup', 'dialog'));
  gallery.addEventListener('click', event => {
    const link = event.target.closest('.plate-open');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    opener = link;
    title.textContent = link.dataset.title;
    description.textContent = link.dataset.description;
    image.alt = link.dataset.title;
    image.src = link.href;
    original.href = link.href;
    dialog.toggleAttribute('data-structure', Boolean(link.closest('.molecular-plate')));
    dialog.showModal();
    document.documentElement.classList.add('modal-open');
  });

  dialog.querySelector('.plate-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open');
    image.removeAttribute('src');
    if (opener) opener.focus({preventScroll:true});
    opener = null;
  });
})();
