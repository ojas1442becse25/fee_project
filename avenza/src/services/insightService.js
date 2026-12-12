export async function fetchCareerInsight(signal) {
  const response = await fetch('https://dummyjson.com/quotes/random', {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
  });

  if (response.status === 204) return null;
  if (!response.ok) throw new Error(`Career inspiration request failed (${response.status}).`);

  const payload = await response.text();
  if (!payload.trim()) return null;
  const data = JSON.parse(payload);
  const quote = typeof data?.quote === 'string' ? data.quote.trim() : '';
  const author = typeof data?.author === 'string' ? data.author.trim() : '';
  return quote && author ? { quote, author } : null;
}
