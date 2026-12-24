import { describe, expect, it } from 'vitest';
import { autoPullDue, displayName, summarizeFailures } from './bridgeFormat';

describe('summarizeFailures', () => {
  it('ריק כשאין כשלים', () => {
    expect(summarizeFailures([])).toBe('');
  });
  it('שמות החברות בעברית, והסיבה כמו שהיא', () => {
    expect(
      summarizeFailures([
        { company: 'isracard', message: 'האתר חסם' },
        { company: 'unknownBank', message: 'שגיאה' },
      ]),
    ).toBe('ישראכרט: האתר חסם | unknownBank: שגיאה');
  });
  it('לא ארוך מדי', () => {
    expect(summarizeFailures([{ company: 'leumi', message: 'א'.repeat(500) }]).length).toBeLessThanOrEqual(280);
  });
});

describe('displayName', () => {
  it('שמות בנקים ויעדי ייצוא בעברית', () => {
    expect(displayName('isracard')).toBe('ישראכרט');
    expect(displayName('budget')).toBe('התקציב שלי');
    expect(displayName('zzz')).toBe('zzz');
  });
});

describe('autoPullDue', () => {
  const base = { due: false, sinceRun: null as number | null, hours: 0, msSinceAppRun: 10 ** 9, recentMs: 45 * 60_000 };
  it('בלי שעות בתוכנה: לפי האתר', () => {
    expect(autoPullDue({ ...base, due: true })).toBe(true);
    expect(autoPullDue(base)).toBe(false);
  });
  it('עם שעות בתוכנה: לפי הזמן מהמשיכה האחרונה, גם אחרי הדלקה מחדש', () => {
    expect(autoPullDue({ ...base, hours: 6, sinceRun: 20 * 3600 })).toBe(true);
    expect(autoPullDue({ ...base, hours: 6, sinceRun: 2 * 3600, due: true })).toBe(false);
  });
  it('אתר ישן בלי זמן מהמשיכה: לפי האתר', () => expect(autoPullDue({ ...base, hours: 6, due: true })).toBe(true));
  it('משיכה שהסתיימה כרגע דוחה', () =>
    expect(autoPullDue({ ...base, hours: 6, sinceRun: 20 * 3600, msSinceAppRun: 60_000 })).toBe(false));
});
