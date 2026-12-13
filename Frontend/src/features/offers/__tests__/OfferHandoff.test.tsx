import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/shared/ui/ToastContext';
import { useAuthStore } from '@/features/auth/store/authStore';
import { OfferDetailsPage } from '../pages/OfferDetailsPage';
import { useOffer } from '../hooks/useOffers';

const mockAcceptMutateAsync = vi.fn();
const mockUpdateHandoffMutateAsync = vi.fn();

vi.mock('../hooks/useOffers', () => ({
  offerKeys: { all: ['offers'] as const },
  useOffer: vi.fn(),
  useAcceptOffer: () => ({ mutateAsync: mockAcceptMutateAsync, isPending: false }),
  useRejectOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useWithdrawOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCounterOffer: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateOfferHandoff: () => ({ mutateAsync: mockUpdateHandoffMutateAsync, isPending: false }),
}));

const renderPage = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/owner/offers/off-1']}>
        <ToastProvider>
          <Routes>
            <Route path="/owner/offers/:publicId" element={<OfferDetailsPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('Owner Viewing Schedule & Direct Contact Handoff', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens OwnerHandoffModal on Accept, pre-fills phone, and submits handoff payload', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      user: {
        publicId: 'o-1',
        fullName: 'Ahmed Owner',
        email: 'owner@test.com',
        userType: 'Owner',
        phoneNumber: '+201001112233',
      },
      isAuthenticated: true,
    });

    vi.mocked(useOffer).mockReturnValue({
      data: {
        publicId: 'off-1',
        status: 'Pending',
        roundNumber: 1,
        myOfferPrice: 3000000,
        latestPrice: 3000000,
        property: { publicId: 'p-1', title: 'Maadi Flat', status: 'Available', listingType: 'Sale' },
        history: [],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useOffer>);

    mockAcceptMutateAsync.mockResolvedValueOnce({ publicId: 'off-1', status: 'Accepted' });
    renderPage();

    await user.click(screen.getByRole('button', { name: /accept offer/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/accept offer & share viewing details/i)).toBeInTheDocument();

    const contactInput = within(dialog).getByLabelText(/contact info/i) as HTMLInputElement;
    expect(contactInput.value).toBe('+201001112233');

    await user.type(within(dialog).getByLabelText(/available viewing times/i), 'Sun 5-7 PM');
    await user.type(within(dialog).getByLabelText(/viewing & contract notes/i), 'Ask gate 2');
    await user.click(within(dialog).getByRole('button', { name: /accept offer & share details/i }));

    await waitFor(() => {
      expect(mockAcceptMutateAsync).toHaveBeenCalledWith({
        publicId: 'off-1',
        handoff: {
          hasFlexibleSchedule: false,
          viewingSchedule: 'Sun 5-7 PM',
          contactInfo: '+201001112233',
          handoffNote: 'Ask gate 2',
        },
      });
    });
  });

  it('allows Owner to update viewing & contact details on an already Accepted offer', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      user: {
        publicId: 'o-1',
        fullName: 'Ahmed Owner',
        email: 'owner@test.com',
        userType: 'Owner',
        phoneNumber: '+201001112233',
      },
      isAuthenticated: true,
    });

    vi.mocked(useOffer).mockReturnValue({
      data: {
        publicId: 'off-1',
        status: 'Accepted',
        roundNumber: 2,
        myOfferPrice: 3000000,
        latestPrice: 3200000,
        ownerContactInfo: '+201001112233',
        hasFlexibleSchedule: false,
        property: { publicId: 'p-1', title: 'Maadi Flat', status: 'Sold', listingType: 'Sale' },
        history: [],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useOffer>);

    mockUpdateHandoffMutateAsync.mockResolvedValueOnce({ publicId: 'off-1', status: 'Accepted' });
    renderPage();

    await user.click(screen.getByRole('button', { name: /add \/ update viewing & contact details/i }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('radio', { name: /no fixed times right now/i }));
    await user.click(within(dialog).getByRole('button', { name: /save viewing details/i }));

    await waitFor(() => {
      expect(mockUpdateHandoffMutateAsync).toHaveBeenCalledWith({
        publicId: 'off-1',
        dto: {
          hasFlexibleSchedule: true,
          viewingSchedule: null,
          contactInfo: '+201001112233',
          handoffNote: null,
        },
      });
    });
  });

  it('renders SeekerHandoffCard with schedule, WhatsApp, Call, and Copy when Accepted', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    useAuthStore.setState({
      user: { publicId: 's-1', fullName: 'Seeker', email: 's@test.com', userType: 'Seeker' },
      isAuthenticated: true,
    });

    vi.mocked(useOffer).mockReturnValue({
      data: {
        publicId: 'off-1',
        status: 'Accepted',
        roundNumber: 2,
        myOfferPrice: 3000000,
        latestPrice: 3200000,
        ownerViewingSchedule: 'Mon & Wed 4-6 PM',
        hasFlexibleSchedule: false,
        ownerContactInfo: '+201001112233',
        ownerHandoffNote: 'Bring national ID',
        property: { publicId: 'p-1', title: 'Maadi Flat', status: 'Sold', listingType: 'Sale' },
        history: [],
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useOffer>);

    renderPage();

    expect(screen.getByText(/offer accepted! viewing & owner contact details/i)).toBeInTheDocument();
    expect(screen.getByText('Mon & Wed 4-6 PM')).toBeInTheDocument();
    expect(screen.getByText('+201001112233')).toBeInTheDocument();
    expect(screen.getByText('Bring national ID')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /whatsapp/i })).toHaveAttribute('href', 'https://wa.me/201001112233');
    expect(screen.getByRole('link', { name: /call/i })).toHaveAttribute('href', 'tel:+201001112233');

    await user.click(screen.getByRole('button', { name: /copy/i }));
    expect(writeText).toHaveBeenCalledWith('+201001112233');
  });
});
