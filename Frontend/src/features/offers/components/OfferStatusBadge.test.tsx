import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import '@/shared/lib/i18n';
import i18n from '@/shared/lib/i18n';
import { OfferStatusBadge } from './OfferStatusBadge';

describe('OfferStatusBadge', () => {
  beforeEach(async () => {
    await act(async () => i18n.changeLanguage('en'));
  });

  it.each([
    ['en', 'Pending Owner'],
    ['ar', 'بانتظار رد المالك'],
  ])('shows the owner-response label in %s', async (language, expectedLabel) => {
    await act(async () => i18n.changeLanguage(language));
    render(<OfferStatusBadge status="Pending" />);
    expect(screen.getByText(expectedLabel)).toBeInTheDocument();
  });
});
