import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/shared/ui/ToastContext';
import { useAuthStore } from '@/features/auth/store/authStore';
import { OfferDetailsPage } from '../pages/OfferDetailsPage';
import { useOffer } from '../hooks/useOffers';

vi.mock('../hooks/useOffers', () => ({
  useOffer: vi.fn(),
  useAcceptOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRejectOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useWithdrawOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCounterOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const renderOfferDetails = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/seeker/offers/off-1']}>
        <ToastProvider>
          <Routes>
            <Route path="/seeker/offers/:publicId" element={<OfferDetailsPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('Negotiation Flow (OfferDetailsPage & NegotiationActionModal)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows Accept and Reject ONLY (no Counter) when Countered for Seeker, plus irreversible warning modal', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      user: { publicId: 's-1', fullName: 'Seeker', email: 's@test.com', userType: 'Seeker' },
      isAuthenticated: true,
    });

    vi.mocked(useOffer).mockReturnValue({
      data: {
        publicId: 'off-1',
        status: 'Countered',
        roundNumber: 2,
        myOfferPrice: 8800000,
        latestPrice: 9000000,
        property: { publicId: 'p-1', title: 'Zamalek Nile Apartment', status: 'Available', listingType: 'Sale' },
        history: [],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useOffer>);

    renderOfferDetails();

    expect(screen.getByRole('button', { name: /accept offer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reject offer/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit counter-offer/i })).not.toBeInTheDocument();

    // Clicking Accept opens NegotiationActionModal with irreversible warning copy
    await user.click(screen.getByRole('button', { name: /accept offer/i }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/accepting this offer is final/i);
  });

  it('shows Counter button when Pending for Owner', () => {
    useAuthStore.setState({
      user: { publicId: 'o-1', fullName: 'Owner', email: 'o@test.com', userType: 'Owner' },
      isAuthenticated: true,
    });

    vi.mocked(useOffer).mockReturnValue({
      data: {
        publicId: 'off-1',
        status: 'Pending',
        roundNumber: 1,
        myOfferPrice: 8500000,
        latestPrice: 8500000,
        property: { publicId: 'p-1', title: 'New Cairo Villa', status: 'Available', listingType: 'Sale' },
        history: [],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useOffer>);

    renderOfferDetails();

    expect(screen.getByRole('button', { name: /submit counter-offer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /accept offer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reject offer/i })).toBeInTheDocument();
  });

  it('disables all negotiation actions and shows Sold banner when property is Sold', () => {
    useAuthStore.setState({
      user: { publicId: 'o-1', fullName: 'Owner', email: 'o@test.com', userType: 'Owner' },
      isAuthenticated: true,
    });

    vi.mocked(useOffer).mockReturnValue({
      data: {
        publicId: 'off-1',
        status: 'Pending',
        roundNumber: 1,
        myOfferPrice: 8500000,
        latestPrice: 8500000,
        property: { publicId: 'p-1', title: 'Sold Villa', status: 'Sold', listingType: 'Sale' },
        history: [],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useOffer>);

    renderOfferDetails();

    expect(screen.getByText(/this property has been sold/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit counter-offer/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /accept offer/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reject offer/i })).not.toBeInTheDocument();
  });
});
