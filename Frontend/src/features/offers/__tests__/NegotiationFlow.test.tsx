import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/shared/ui/ToastContext';
import { useAuthStore } from '@/features/auth/store/authStore';
import { OfferDetailsPage } from '../pages/OfferDetailsPage';
import { NegotiationTimeline } from '../components/NegotiationTimeline';
import { SubmitOfferModal } from '../components/SubmitOfferModal';
import { CounterOfferModal } from '../components/CounterOfferModal';
import { PropertyActionCard } from '@/features/properties/components/PropertyActionCard';
import { useOffer } from '../hooks/useOffers';

const mockCreateMutateAsync = vi.fn();
const mockCounterMutateAsync = vi.fn();
const mockCounterState = { isPending: false };

vi.mock('../hooks/useOffers', () => ({
  offerKeys: {
    all: ['offers'] as const,
  },
  useOffer: vi.fn(),
  useCreateOffer: () => ({ mutateAsync: mockCreateMutateAsync, isPending: false }),
  useAcceptOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRejectOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useWithdrawOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCounterOffer: () => ({ mutateAsync: mockCounterMutateAsync, isPending: mockCounterState.isPending }),
  useUpdateOfferHandoff: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const renderWithProviders = (ui: React.ReactElement) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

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
    mockCounterState.isPending = false;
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

  it('shows ONLY Withdraw Offer (no Accept, no Counter) when Pending for Seeker in Round 1', () => {
    useAuthStore.setState({
      user: { publicId: 's-1', fullName: 'Seeker', email: 's@test.com', userType: 'Seeker' },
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

    expect(screen.getByRole('button', { name: /withdraw offer/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /accept offer/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /submit counter-offer/i })).not.toBeInTheDocument();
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

  it('sorts NegotiationTimeline chronologically regardless of input order', () => {
    renderWithProviders(
      <NegotiationTimeline
        history={[
          {
            actorFullName: 'Layla Mansour',
            actorRole: 'Owner',
            actionType: 'Countered',
            price: 9000000,
            roundNumber: 2,
            createdAt: '2026-11-26T09:30:00Z',
          },
          {
            actorFullName: 'Ahmed Hassan',
            actorRole: 'Seeker',
            actionType: 'Submitted',
            price: 8800000,
            roundNumber: 1,
            createdAt: '2026-11-25T12:00:00Z',
          },
        ]}
      />
    );

    const rows = screen.getAllByRole('row').slice(1); // exclude thead row
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(/ahmed hassan/i);
    expect(rows[1]).toHaveTextContent(/layla mansour/i);
  });

  it('validates invalid/empty prices and prevents double-submit in SubmitOfferModal', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      user: { publicId: 's-1', fullName: 'Seeker', email: 's@test.com', userType: 'Seeker' },
      isAuthenticated: true,
    });

    let resolveCreate: ((v: unknown) => void) | undefined;
    mockCreateMutateAsync.mockImplementation(
      () => new Promise((resolve) => { resolveCreate = resolve; })
    );

    renderWithProviders(
      <SubmitOfferModal
        isOpen
        onClose={vi.fn()}
        property={{
          publicId: 'prop-1',
          title: 'Zamalek Apartment',
          price: 9200000,
          status: 'Available',
          listingType: 'Sale',
          owner: { publicId: 'o-1', fullName: 'Owner' },
        }}
      />
    );

    // Empty price
    await user.click(screen.getByRole('button', { name: /submit offer/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/please enter an offer amount/i);
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();

    // Zero price
    const input = screen.getByLabelText(/your offer amount/i);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /submit offer/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/greater than zero/i);
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();

    // Below 50% of asking price
    await user.clear(input);
    await user.type(input, '2800000');
    await user.click(screen.getByRole('button', { name: /submit offer/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 50%/i);
    expect(mockCreateMutateAsync).not.toHaveBeenCalled();

    // Valid price + double-submit guard
    await user.clear(input);
    await user.type(input, '5800000');
    const submitBtn = screen.getByRole('button', { name: /submit offer/i });
    await user.click(submitBtn);
    await user.click(submitBtn);

    expect(mockCreateMutateAsync).toHaveBeenCalledTimes(1);
    expect(mockCreateMutateAsync).toHaveBeenCalledWith({
      propertyPublicId: 'prop-1',
      initialPrice: 5800000,
    });

    resolveCreate?.({ publicId: 'off-new' });
    await waitFor(() => {
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText(/submitted successfully/i)).toBeInTheDocument();
      expect(within(dialog).getByRole('button', { name: /view details/i })).toBeInTheDocument();
    });
  });

  it('prevents duplicate active offers on PropertyActionCard and blocks Round 3 in CounterOfferModal', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      user: { publicId: 's-1', fullName: 'Seeker', email: 's@test.com', userType: 'Seeker' },
      isAuthenticated: true,
    });

    renderWithProviders(
      <PropertyActionCard
        property={{
          publicId: 'prop-1',
          title: 'Zamalek Apartment',
          price: 9200000,
          status: 'Available',
          listingType: 'Sale',
          owner: { publicId: 'o-1', fullName: 'Owner' },
        }}
        activeOffer={{
          publicId: 'off-existing',
          status: 'Pending',
          roundNumber: 1,
          latestPrice: 8800000,
          myOfferPrice: 8800000,
        }}
        onOpenOfferModal={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /make an offer/i })).not.toBeInTheDocument();
    expect(screen.getByText(/already have an active offer/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /view active offer/i })).toBeInTheDocument();

    // Round 2 CounterOfferModal guard
    renderWithProviders(
      <CounterOfferModal
        isOpen
        onClose={vi.fn()}
        offerPublicId="off-1"
        currentOfferPrice={8800000}
        roundNumber={2}
        offerStatus="Countered"
        onSuccess={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText(/enter counter-offer price/i), '9100000');
    await user.click(screen.getByRole('button', { name: /submit counter-offer/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/limited to 2 rounds/i);
    expect(mockCounterMutateAsync).not.toHaveBeenCalled();
  });
});
