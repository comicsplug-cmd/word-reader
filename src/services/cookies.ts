import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'word-cookie-jar-v1';

type CookieJar = Record<string, Record<string, string>>;

let memory: CookieJar | null = null;

function hostOf(url: string): string {
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return '';
  }
}

async function readJar(): Promise<CookieJar> {
  if (memory) return memory;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    memory = raw ? (JSON.parse(raw) as CookieJar) : {};
  } catch {
    memory = {};
  }
  return memory;
}

async function writeJar(jar: CookieJar): Promise<void> {
  memory = jar;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(jar));
  } catch {
    // A failed write only loses persistence for this session.
  }
}

export async function cookieHeaderFor(url: string): Promise<string> {
  const jar = await readJar();
  const host = hostOf(url);
  const cookies = jar[host];
  if (!cookies) return '';
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
}

export async function setCookie(host: string, name: string, value: string): Promise<void> {
  if (!host || !name) return;
  const jar = await readJar();
  jar[host] = { ...(jar[host] ?? {}), [name]: value };
  await writeJar(jar);
}

export async function setCookieFromHeader(url: string, header: string | null): Promise<void> {
  if (!header) return;
  const host = hostOf(url);
  if (!host) return;

  const jar = await readJar();
  const cookies = { ...(jar[host] ?? {}) };

  // Set-Cookie may arrive joined with commas; split conservatively on the
  // attribute boundary rather than inside an Expires date.
  const parts = header.split(/,(?=\s*[^;=]+=[^;]+)/);
  for (const part of parts) {
    const pair = part.split(';')[0]?.trim();
    if (!pair) continue;
    const separator = pair.indexOf('=');
    if (separator <= 0) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    if (!name) continue;
    if (/^deleted$/i.test(value) || value === '') {
      delete cookies[name];
    } else {
      cookies[name] = value;
    }
  }

  jar[host] = cookies;
  await writeJar(jar);
}

export async function cookieHosts(): Promise<string[]> {
  const jar = await readJar();
  return Object.keys(jar).sort();
}

export async function clearCookies(): Promise<void> {
  memory = {};
  await AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
}
