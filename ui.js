export const STATUSES = { planned: 'Буду смотреть', watching: 'Смотрю', done: 'Просмотрено' };

// Все данные выводятся через textContent, без innerHTML
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const poster = (show) => (show.image
  ? el('img', { src: show.image, alt: '', loading: 'lazy' })
  : el('div', { className: 'no-image', textContent: 'Нет постера' }));

export function renderList(list, shows, saved, onOpen) {
  list.replaceChildren(...shows.map((show) => {
    const entry = saved.find((item) => item.id === show.id);
    const button = el('button', { type: 'button', className: 'card', onclick: () => onOpen(show) },
      poster(show),
      el('strong', { textContent: show.name }),
      el('span', { textContent: `${show.year} · ★ ${show.rating ?? '—'}` }));
    if (entry) {
      const score = entry.score ? `, моя оценка ${entry.score}` : '';
      button.append(el('em', { textContent: STATUSES[entry.status] + score }));
    }
    return el('li', {}, button);
  }));
}

export function renderDetails(dialog, show, entry, { onSave, onRemove }) {
  const status = el('select', {}, ...Object.entries(STATUSES)
    .map(([value, text]) => el('option', { value, textContent: text })));
  status.value = entry?.status ?? 'planned';
  const score = el('input', { type: 'number', value: entry?.score ?? '' });
  const note = el('textarea', { rows: 3, value: entry?.note ?? '' });
  const error = el('p', { className: 'error' });

  const form = el('form', { noValidate: true },
    el('label', {}, 'Статус', status),
    el('label', {}, 'Моя оценка (1–10, необязательно)', score),
    el('label', {}, 'Заметка (до 200 символов)', note),
    error,
    el('button', { type: 'submit', textContent: 'Сохранить' }));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = score.value === '' ? null : Number(score.value);
    if (score.validity.badInput || (value !== null && (!Number.isInteger(value) || value < 1 || value > 10))) {
      error.textContent = 'Оценка должна быть целым числом от 1 до 10.';
    } else if (note.value.trim().length > 200) {
      error.textContent = 'Заметка не должна превышать 200 символов.';
    } else {
      onSave({ ...show, status: status.value, score: value, note: note.value.trim() });
    }
  });

  dialog.replaceChildren(
    el('button', { type: 'button', textContent: 'Закрыть', onclick: () => dialog.close() }),
    el('h2', { textContent: show.name }),
    el('p', { textContent: show.genres.join(', ') }),
    el('p', { textContent: show.summary }),
    form);
  if (entry) {
    dialog.append(el('button', { type: 'button', textContent: 'Удалить из коллекции', onclick: () => onRemove(show.id) }));
  }
  dialog.showModal();
}
