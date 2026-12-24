export type Entry = Record<string, string> & { id: string };
export type Result = 'ok' | 'rejected' | 'full' | 'retry';

const KEY = 'jnv-pending';
const URL_ = process.env.NEXT_PUBLIC_SCRIPT_URL;
let memory: Entry[] = []; // fallback when storage is blocked or full
let running: Promise<Record<string, Result>> | null = null;

export function pending(): Entry[] {
  try {
    const stored: Entry[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    const ids = new Set(stored.map(e => e.id));
    return [...stored, ...memory.filter(e => !ids.has(e.id))];
  } catch { return memory; }
}

function save(list: Entry[]) {
  memory = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
}

export const enqueue = (e: Entry) => save([...pending(), e]);
const remove = (id: string) => save(pending().filter(e => e.id !== id));

async function post(entry: Entry): Promise<Result> {
  if (!URL_) return 'retry';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(URL_, { method: 'POST', body: JSON.stringify(entry), signal: ctrl.signal });
    const text = await res.text();
    return text === 'ok' || text === 'rejected' || text === 'full' ? text : 'retry';
  } catch { return 'retry'; }
  finally { clearTimeout(timer); }
}

async function run(onRetry: (n: number) => void) {
  const results: Record<string, Result> = {};
  let next: Entry | undefined;
  while ((next = pending().find(e => !results[e.id]))) {
    let result = await post(next);
    for (let n = 1; n <= 3 && result === 'retry' && navigator.onLine; n++) {
      onRetry(n);
      await new Promise(r => setTimeout(r, n * 2000 + Math.random() * 3000));
      result = await post(next);
    }
    results[next.id] = result;
    if (result === 'ok' || result === 'rejected') remove(next.id);
    if (result === 'retry') break; // network is down, stop for now
  }
  return results;
}

// Only one flush runs at a time, so an entry is never sent twice in parallel
export function flush(onRetry: (n: number) => void = () => {}) {
  running ??= run(onRetry).finally(() => { running = null; });
  return running;
}
