import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import '@/shared/lib/i18n';

afterEach(() => {
  cleanup();
});
