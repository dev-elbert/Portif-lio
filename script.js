const filters = document.querySelector('.filters');
const filterButtons = Array.from(filters.querySelectorAll('button'));
const cards = Array.from(document.querySelectorAll('.card'));
const status = document.querySelector('#filter-status');

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;

  for (const option of filterButtons) {
    option.setAttribute('aria-pressed', String(option === button));
  }

  const filter = button.dataset.filter;
  for (const card of cards) {
    card.hidden = filter !== 'all' && card.dataset.stack !== filter;
  }

  const count = cards.filter((card) => !card.hidden).length;
  status.textContent = count === 1 ? '1 projeto exibido' : `${count} projetos exibidos`;
});

for (const button of document.querySelectorAll('[data-dialog]')) {
  const dialog = document.getElementById(button.dataset.dialog);
  if (typeof dialog.showModal !== 'function') continue;

  button.hidden = false;
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('close', () => button.focus());
}
