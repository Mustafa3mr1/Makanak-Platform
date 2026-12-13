import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/shared/ui/ToastContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { authApi } from '../api/authApi';
import { useAuthStore } from '../store/authStore';

vi.mock('../api/authApi', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
  },
}));

describe('Auth Flows (LoginPage & RegisterPage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().logout();
  });

  it('shows Zod validation errors on LoginPage for invalid inputs', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password must be at least 6 characters/i)).toBeInTheDocument();
  });

  it('redirects to returnUrl after successful login', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValueOnce({
      token: 'jwt-token',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      user: { publicId: 'u-1', fullName: 'Ahmed', email: 'ahmed@test.com', userType: 'Seeker' },
    });

    render(
      <MemoryRouter initialEntries={['/login?returnUrl=%2Fproperties%2Fprop-99']}>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/properties/prop-99" element={<div>Target Property Page</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email address/i), 'ahmed@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Target Property Page')).toBeInTheDocument();
    });
  });

  it('shows Zod validation errors and supports RolePicker selection on RegisterPage', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValueOnce({
      token: 'jwt-token',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      user: { publicId: 'u-2', fullName: 'Tariq', email: 'tariq@test.com', userType: 'Owner' },
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <ToastProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard/owner" element={<div>Owner Dashboard Target</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    // Submit empty form to trigger Zod errors
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText(/full name must be at least 2 characters/i)).toBeInTheDocument();

    // Select Owner role via RolePicker
    const ownerRadio = screen.getByRole('radio', { name: /list & sell properties \(owner\)/i });
    await user.click(ownerRadio);
    expect(ownerRadio).toHaveAttribute('aria-checked', 'true');

    await user.type(screen.getByLabelText(/full name/i), 'Tariq El-Masry');
    await user.type(screen.getByLabelText(/email address/i), 'tariq@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secret123');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith(
        expect.objectContaining({ userType: 'Owner', email: 'tariq@test.com' })
      );
      expect(vi.mocked(authApi.register).mock.calls[0][0]).not.toHaveProperty(
        'confirmPassword'
      );
      expect(screen.getByText('Owner Dashboard Target')).toBeInTheDocument();
    });
  });

  it('toggles password visibility on LoginPage without showing a rules checklist', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(screen.queryByText(/at least one lowercase letter/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^show password$/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /^hide password$/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('toggles password and confirm-password visibility independently on RegisterPage', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/register']}>
        <ToastProvider>
          <RegisterPage />
        </ToastProvider>
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmInput = screen.getByLabelText(/^confirm password$/i);

    await user.click(screen.getByRole('button', { name: /^show password$/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(confirmInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /^show confirm password$/i }));
    expect(confirmInput).toHaveAttribute('type', 'text');
  });

  it('blocks registration when the passwords do not match', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/register']}>
        <ToastProvider>
          <RegisterPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/full name/i), 'Tariq El-Masry');
    await user.type(screen.getByLabelText(/email address/i), 'tariq@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secret123');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'secret124');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('shows the live backend-synced password checklist on RegisterPage only', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MemoryRouter initialEntries={['/register']}>
        <ToastProvider>
          <RegisterPage />
        </ToastProvider>
      </MemoryRouter>
    );

    // Hidden until the password field is focused or typed into.
    expect(container.querySelector('[data-rule]')).toBeNull();

    const passwordInput = screen.getByLabelText(/^password$/i);
    await user.click(passwordInput);
    await user.type(passwordInput, 'abc');

    expect(container.querySelector('[data-rule="length"]')).toHaveAttribute('data-met', 'false');
    expect(container.querySelector('[data-rule="lowercase"]')).toHaveAttribute('data-met', 'true');
    expect(container.querySelector('[data-rule="digit"]')).toHaveAttribute('data-met', 'false');

    await user.type(passwordInput, '123');

    expect(container.querySelector('[data-rule="length"]')).toHaveAttribute('data-met', 'true');
    expect(container.querySelector('[data-rule="lowercase"]')).toHaveAttribute('data-met', 'true');
    expect(container.querySelector('[data-rule="digit"]')).toHaveAttribute('data-met', 'true');
  });
});
