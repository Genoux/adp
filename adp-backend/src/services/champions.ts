import { Hero } from '../types/models';

const DDRAGON_URL = 'https://ddragon.leagueoflegends.com';
const CACHE_TTL_MS = 60 * 60 * 1000;

// Data Dragon's champion id differs from the image filename for this champion.
const ID_OVERRIDES: Record<string, string> = {
  Fiddlesticks: 'FiddleSticks',
};

type DDragonChampion = { id: string; name: string };

let cache: { champions: Hero[]; fetchedAt: number } | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Data Dragon request failed (${response.status}): ${url}`);
  }
  return response.json() as Promise<T>;
}

async function fetchChampions(): Promise<Hero[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.champions;
  }

  const [latestVersion] = await fetchJson<string[]>(
    `${DDRAGON_URL}/api/versions.json`
  );
  const { data } = await fetchJson<{ data: Record<string, DDragonChampion> }>(
    `${DDRAGON_URL}/cdn/${latestVersion}/data/en_US/champion.json`
  );

  const champions = Object.values(data).map((champion) => ({
    id: ID_OVERRIDES[champion.id] ?? champion.id,
    name: champion.name,
    selected: false,
  }));

  cache = { champions, fetchedAt: Date.now() };
  return champions;
}

export async function getRandomChampions(count: number): Promise<Hero[]> {
  const champions = await fetchChampions();
  return [...champions]
    .map((champion) => ({ champion, sortKey: Math.random() }))
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(0, count)
    .map(({ champion }) => champion);
}

export const emptyHeroes = (length: number): Hero[] =>
  Array.from({ length }, () => ({ id: null, name: null, selected: false }));
