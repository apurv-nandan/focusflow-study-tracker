import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import LoginPage from '@/pages/LoginPage';

vi.mock('@/services/api', () => ({
  apiService: {
    getAuthConfig: vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      data: { googleEnabled: false, googleClientId: null, adminLoginId: 'admin' },
      errorMessage: null,
    }),
    getMe: vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      data: null,
      errorMessage: 'Authentication required',
    }),
    login: vi.fn(),
    register: vi.fn(),
    loginWithGoogle: vi.fn(),
    logout: vi.fn(),
  },
}));

describe('LoginPage', () => {
  it('renders sign-in form, Google auth option, and admin login ID hint', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Login ID or Email')).toBeInTheDocument();
    expect(screen.getByText('Continue with Google')).toBeInTheDocument();
    expect(screen.getByText('admin')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Sign In' }).length).toBe(2);
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeInTheDocument();
  });
});
