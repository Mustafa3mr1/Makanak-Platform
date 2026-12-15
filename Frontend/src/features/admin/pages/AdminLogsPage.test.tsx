import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/shared/lib/i18n';
import i18n from '@/shared/lib/i18n';
import { AdminLogsPage } from './AdminLogsPage';

vi.mock('../api/adminApi', () => ({
  adminApi: {
    getAuditLogs: vi.fn().mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 12,
      totalCount: 0,
      totalPages: 1,
    }),
  },
}));

const renderPage = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminLogsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('AdminLogsPage', () => {
  beforeEach(async () => {
    await act(async () => i18n.changeLanguage('en'));
  });

  it.each([
    ['en', 'This log is for monitoring and oversight only. Offers are made directly between the property owner and the seeker.'],
    ['ar', 'هذا السجل للمتابعة والرقابة فقط، والعروض تتم مباشرة بين المالك والباحث عن العقار.'],
  ])('shows the read-only oversight note in %s', async (language, expectedNote) => {
    await act(async () => i18n.changeLanguage(language));
    renderPage();
    expect(await screen.findByText(expectedNote)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /accept|reject|edit|counter|قبول|رفض|تعديل|عرض مقابل/i })).not.toBeInTheDocument();
  });
});
