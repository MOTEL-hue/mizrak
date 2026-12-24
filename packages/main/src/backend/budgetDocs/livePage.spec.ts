import { describe, expect, it, vi } from 'vitest';

vi.mock('@/app-globals', () => ({ userDataPath: '/tmp/mizrak-live-test' }));

import { looksLikeBudgetPage } from './livePage';

describe('דף התקציב העדכני מהאתר', () => {
  const ok = `window.BUDGET_API; ${'a = 1;\n'.repeat(8000)}`;
  it('מקבל קוד תקין של דף התקציב', () => expect(looksLikeBudgetPage(ok)).toBe(true));
  it('לא מקבל קוד קצר מדי', () => expect(looksLikeBudgetPage('window.BUDGET_API')).toBe(false));
  it('לא מקבל קוד בלי כתובת הנתונים', () => expect(looksLikeBudgetPage(ok.replace('BUDGET_API', 'X'))).toBe(false));
  it('לא מקבל קוד עם שגיאת תחביר', () => expect(looksLikeBudgetPage(`${ok} function (`)).toBe(false));
});
