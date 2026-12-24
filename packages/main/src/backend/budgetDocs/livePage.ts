import { userDataPath } from '@/app-globals';
import { existsSync, promises as fs } from 'fs';
import path from 'path';
import vm from 'node:vm';

// דף התקציב העדכני מהאתר: התוכנה מורידה את budget.js ו-budget.css כפי שהם באתר, ושומרת אותם במחשב.
// הדף שבתוך התוכנה טוען את העותק הזה, ואם אין עותק (או שהוא לא תקין) הוא טוען את הדף שהגיע עם הגרסה.
// כך שינוי באתר מגיע לתוכנה בלי לחכות לגרסה חדשה.
const folder = path.resolve(userDataPath, 'budget-live');
const metaPath = path.join(folder, 'meta.json');

export interface LivePage {
  js: string;
  css: string;
  version: string;
  fetchedAt: string;
}

// קוד שנראה כמו דף התקציב: מספיק ארוך, מכיר את כתובת הנתונים המקומית, ועובר קומפילציה בלי שגיאת תחביר
export function looksLikeBudgetPage(js: string): boolean {
  if (js.length < 50_000 || !js.includes('BUDGET_API')) return false;
  try {
    new vm.Script(js);
    return true;
  } catch {
    return false;
  }
}

const sameSite = (base: string, url: string) => {
  try {
    return new URL(url, base).origin === new URL(base).origin;
  } catch {
    return false;
  }
};

export async function refreshLivePage(base: string, token: string): Promise<'updated' | 'same' | 'skipped'> {
  const headers = { Authorization: `Bearer ${token}` };
  const r = await fetch(`${base}/budget/api/page-assets`, { headers, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) return 'skipped'; // אתר ישן בלי הכתובת הזו: נשארים עם הדף שבגרסה
  const assets = (await r.json()) as { js?: string; css?: string };
  if (!assets.js || !assets.css || !sameSite(base, assets.js) || !sameSite(base, assets.css)) return 'skipped';
  const version = `${assets.js}|${assets.css}`;
  const meta = existsSync(metaPath) ? (JSON.parse(await fs.readFile(metaPath, 'utf8')) as { version?: string }) : {};
  if (meta.version === version && existsSync(path.join(folder, 'budget.js'))) return 'same';
  const get = async (u: string) => {
    const res = await fetch(new URL(u, base).toString(), { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`הורדת דף התקציב נכשלה (${res.status})`);
    return res.text();
  };
  const [js, css] = await Promise.all([get(assets.js), get(assets.css)]);
  if (!looksLikeBudgetPage(js)) return 'skipped';
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, 'budget.js'), js, 'utf8');
  await fs.writeFile(path.join(folder, 'budget.css'), css, 'utf8');
  await fs.writeFile(metaPath, JSON.stringify({ version, fetchedAt: new Date().toISOString() }), 'utf8');
  return 'updated';
}

export async function getLivePage(): Promise<LivePage | null> {
  try {
    if (!existsSync(metaPath)) return null;
    const meta = JSON.parse(await fs.readFile(metaPath, 'utf8')) as { version: string; fetchedAt: string };
    const js = await fs.readFile(path.join(folder, 'budget.js'), 'utf8');
    if (!looksLikeBudgetPage(js)) return null;
    const css = await fs.readFile(path.join(folder, 'budget.css'), 'utf8').catch(() => '');
    return { js, css, version: meta.version, fetchedAt: meta.fetchedAt };
  } catch {
    return null;
  }
}
