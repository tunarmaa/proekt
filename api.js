const BASE = 'https://api.tvmaze.com';
const cache = new Map(); // повторный запрос берётся из памяти

// Оставляем только нужные поля; описание приходит в HTML, берём из него текст
function normalize(show) {
  const summary = new DOMParser().parseFromString(show.summary ?? '', 'text/html');
  return {
    id: show.id,
    name: show.name,
    genres: show.genres ?? [],
    rating: show.rating?.average ?? null,
    year: show.premiered?.slice(0, 4) ?? '—',
    image: show.image?.medium ?? '',
    summary: summary.body.textContent.trim() || 'Описания нет.',
  };
}

export async function getShows(query, signal) {
  const path = query ? `/search/shows?q=${encodeURIComponent(query)}` : '/shows?page=0';
  if (cache.has(path)) return cache.get(path);

  const response = await fetch(BASE + path, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  const shows = data.map((item) => normalize(item.show ?? item));
  cache.set(path, shows);
  return shows;
}
