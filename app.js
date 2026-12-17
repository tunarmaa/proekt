import { getShows } from './api.js';
import { loadCollection, saveCollection } from './storage.js';
import { renderList, renderDetails } from './ui.js';

const $ = (id) => document.getElementById(id);
const state = { tab: 'catalog', shows: [], saved: loadCollection(), loading: false, error: false };
let controller;
let timer;

function visibleShows() {
  const query = $('search').value.trim().toLowerCase();
  const genre = $('genre').value;
  const source = state.tab === 'saved'
    ? state.saved.filter((show) => show.name.toLowerCase().includes(query))
    : state.shows;
  const result = source.filter((show) => !genre || show.genres.includes(genre));
  if ($('sort').value === 'rating') result.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  if ($('sort').value === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
  return result;
}

function render() {
  const catalog = state.tab === 'catalog';
  const busy = catalog && (state.loading || state.error);
  const shows = busy ? [] : visibleShows().slice(0, 48); // не рисуем все 250 карточек
  renderList($('list'), shows, state.saved, openDetails);
  if (catalog && state.loading) $('status').textContent = 'Загрузка…';
  else if (catalog && state.error) $('status').textContent = 'Не удалось получить данные. Проверьте интернет.';
  else $('status').textContent = shows.length ? '' : 'Ничего не найдено.';
  $('retry').hidden = !(catalog && state.error);
  $('saved-count').textContent = state.saved.length;
  $('tab-catalog').ariaPressed = catalog;
  $('tab-saved').ariaPressed = !catalog;
}

async function load() {
  controller?.abort(); // отменяем устаревший запрос
  controller = new AbortController();
  const { signal } = controller;
  state.loading = true;
  state.error = false;
  render();
  try {
    const shows = await getShows($('search').value.trim(), signal);
    if (signal.aborted) return;
    state.shows = shows;
    updateGenres();
  } catch {
    if (signal.aborted) return;
    state.error = true;
  }
  state.loading = false;
  render();
}

function updateGenres() {
  const current = $('genre').value;
  const genres = [...new Set([...state.shows, ...state.saved].flatMap((show) => show.genres))].sort();
  if (current && !genres.includes(current)) genres.push(current);
  $('genre').replaceChildren(new Option('Все жанры', ''), ...genres.map((g) => new Option(g, g)));
  $('genre').value = current;
}

function update(items) {
  state.saved = items;
  const stored = saveCollection(items);
  $('dialog').close();
  render();
  if (!stored) $('status').textContent = 'Браузер не разрешил сохранить данные.';
}

function openDetails(show) {
  renderDetails($('dialog'), show, state.saved.find((item) => item.id === show.id), {
    onSave: (entry) => update([...state.saved.filter((item) => item.id !== entry.id), entry]),
    onRemove: (id) => update(state.saved.filter((item) => item.id !== id)),
  });
}

$('search').addEventListener('input', () => {
  clearTimeout(timer);
  if (state.tab === 'saved') render();
  else timer = setTimeout(load, 400); // debounce: запрос после паузы в наборе
});
$('genre').addEventListener('change', render);
$('sort').addEventListener('change', render);
$('retry').addEventListener('click', load);
$('tab-catalog').addEventListener('click', () => { state.tab = 'catalog'; load(); });
$('tab-saved').addEventListener('click', () => { state.tab = 'saved'; updateGenres(); render(); });

load();
