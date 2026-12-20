import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from './App';

// כפתור קובץ האבחון נמצא בדף הסנכרון, ולכן כאן בודקים רק שהמסך עולה ואין קישור לגיטהב
test('המסך עולה ואין קישור לגיטהב', () => {
  const { container } = render(<App />);
  expect(container.firstChild).not.toBeNull();
  expect(screen.queryByText(/github/i)).toBeNull();
});
