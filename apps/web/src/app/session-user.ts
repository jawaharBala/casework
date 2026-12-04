const STORAGE_KEY = 'casework.user';

function generate(): string {
  return `Analyst ${Math.floor(1000 + Math.random() * 9000)}`;
}

export function sessionUser(): string {
  const fromQuery = new URLSearchParams(window.location.search).get('as');
  try {
    if (fromQuery) {
      window.sessionStorage.setItem(STORAGE_KEY, fromQuery);
      return fromQuery;
    }
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
    const created = generate();
    window.sessionStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    return fromQuery ?? generate();
  }
}
