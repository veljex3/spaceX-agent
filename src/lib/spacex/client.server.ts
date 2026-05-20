const BASE_URL = "https://api.spacexdata.com/v4";

type FetchInit = {
  method?: "GET" | "POST";
  body?: unknown;
};

export async function spacexFetch<T>(path: string, init: FetchInit = {}): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: init.method ?? "GET",
      headers: { "Content-Type": "application/json" },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`SpaceX API ${res.status}: ${res.statusText}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

type NamedDoc = { id: string; name: string };

let rocketCache: NamedDoc[] | null = null;
let launchpadCache: NamedDoc[] | null = null;

export async function getRocketsIndex(): Promise<NamedDoc[]> {
  if (rocketCache) return rocketCache;
  const data = await spacexFetch<NamedDoc[]>("/rockets");
  rocketCache = data.map((r) => ({ id: r.id, name: r.name }));
  return rocketCache;
}

export async function getLaunchpadsIndex(): Promise<NamedDoc[]> {
  if (launchpadCache) return launchpadCache;
  const data = await spacexFetch<NamedDoc[]>("/launchpads");
  launchpadCache = data.map((l) => ({ id: l.id, name: l.name }));
  return launchpadCache;
}

export async function resolveRocketId(name: string): Promise<string | null> {
  const rockets = await getRocketsIndex();
  const lower = name.toLowerCase();
  const hit = rockets.find((r) => r.name.toLowerCase() === lower)
    ?? rockets.find((r) => r.name.toLowerCase().includes(lower));
  return hit?.id ?? null;
}

export async function resolveLaunchpadId(name: string): Promise<string | null> {
  const pads = await getLaunchpadsIndex();
  const lower = name.toLowerCase();
  const hit = pads.find((p) => p.name.toLowerCase() === lower)
    ?? pads.find((p) => p.name.toLowerCase().includes(lower));
  return hit?.id ?? null;
}
