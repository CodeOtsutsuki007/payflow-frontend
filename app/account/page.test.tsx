import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import AccountVaultPage from './page';

// Mock global fetch
const globalFetch = global.fetch as jest.Mock;

describe('AccountVaultPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', async () => {
    globalFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ total: 100, committed: 40, free: 60, currency: 'USD' }),
    });

    render(<AccountVaultPage />);
    expect(screen.getByLabelText('Loading vault balance')).toBeInTheDocument();
  });

  it('renders vault balance breakdown and allows withdrawal', async () => {
    globalFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ total: 100, committed: 40, free: 60, currency: 'USD' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ withdrawn: 60 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ total: 40, committed: 40, free: 0, currency: 'USD' }),
      });

    render(<AccountVaultPage />);

    await waitFor(() => {
      expect(screen.getByText('100 USD')).toBeInTheDocument();
      expect(screen.getByText('40 USD')).toBeInTheDocument();
      expect(screen.getByText('60 USD')).toBeInTheDocument();
    });

    const withdrawButton = screen.getByRole('button', { name: /Withdraw Free Balance/i });
    expect(withdrawButton).not.toBeDisabled();

    fireEvent.click(withdrawButton);

    await waitFor(() => {
      expect(screen.getByText(/Successfully withdrew 60 USD/i)).toBeInTheDocument();
    });
  });
});
