import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Login from '../src/pages/Login.jsx';
import Register from '../src/pages/Register.jsx';

const {
  loginMock,
  navigateMock,
  postMock,
} = vi.hoisted(() => ({
  loginMock: vi.fn(),
  navigateMock: vi.fn(),
  postMock: vi.fn(),
}));

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    login: loginMock,
  }),
}));

vi.mock('../src/api/client', () => ({
  api: {
    post: postMock,
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: {
      language: 'ru',
      resolvedLanguage: 'ru',
    },
  }),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loginMock.mockResolvedValue({});
  });

  it('sends credentials and navigates to dashboard', async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('auth.email'), {
      target: { value: 'admin@crm.ru' },
    });
    fireEvent.change(screen.getByLabelText('auth.password'), {
      target: { value: 'admin123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'auth.submit' }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('admin@crm.ru', 'admin123');
    });

    expect(navigateMock).toHaveBeenCalledWith('/');
  });
});

describe('Register', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    postMock.mockResolvedValue({});
  });

  it('shows pending screen after successful registration', async () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('auth.fullName'), {
      target: { value: 'Новый Менеджер' },
    });
    fireEvent.change(screen.getByLabelText('auth.email'), {
      target: { value: 'new@example.com' },
    });
    fireEvent.change(screen.getByLabelText('auth.password'), {
      target: { value: 'test12345' },
    });
    fireEvent.change(screen.getByLabelText('auth.confirmPassword'), {
      target: { value: 'test12345' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'auth.registerSubmit' }));

    await waitFor(() => {
      expect(postMock).toHaveBeenCalledWith('/auth/register', {
        full_name: 'Новый Менеджер',
        email: 'new@example.com',
        password: 'test12345',
      });
    });

    expect(await screen.findByText('auth.registerPendingTitle')).toBeInTheDocument();
  });

  it('does not submit if passwords do not match', async () => {
    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('auth.fullName'), {
      target: { value: 'Новый Менеджер' },
    });
    fireEvent.change(screen.getByLabelText('auth.email'), {
      target: { value: 'new@example.com' },
    });
    fireEvent.change(screen.getByLabelText('auth.password'), {
      target: { value: 'test12345' },
    });
    fireEvent.change(screen.getByLabelText('auth.confirmPassword'), {
      target: { value: 'test54321' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'auth.registerSubmit' }));

    expect(screen.getByText('auth.passwordMismatch')).toBeInTheDocument();
    expect(postMock).not.toHaveBeenCalled();
  });
});