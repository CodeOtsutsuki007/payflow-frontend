import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { VaultWithdrawPanel } from './VaultWithdrawPanel';
import { describe, it, expect, vi } from 'vitest';

describe('VaultWithdrawPanel', () => {
  const defaultProps = {
    balance: 1000n,
    commitment: { committed: 200n, free: 800n, shortfall: 0n, activeCount: 1 },
    vaultMeta: { id: 'TOKEN', symbol: 'XLM', name: 'Stellar Lumens', decimals: 7 },
    nativeBalance: 5000n,
    busy: null,
    networkMismatch: false,
    onDeposit: async () => {},
    onWithdraw: async () => {},
  };

  it('renders balance and withdrawal options correctly', () => {
    render(<VaultWithdrawPanel {...defaultProps} />);
    expect(screen.getByText('Vault balance')).toBeDefined();
    expect(screen.getByText('Withdraw')).toBeDefined();
    expect(screen.getByText('Deposit')).toBeDefined();
  });

  it('calls onWithdraw when withdraw button is clicked', async () => {
    const onWithdraw = vi.fn().mockResolvedValue(undefined);
    render(<VaultWithdrawPanel {...defaultProps} onWithdraw={onWithdraw} />);
    const input = screen.getByLabelText(/Withdraw/i) || screen.getAllByRole('textbox')[0];
    fireEvent.change(input, { target: { value: '100' } });
    const withdrawBtn = screen.getByRole('button', { name: /^Withdraw$/i });
    fireEvent.click(withdrawBtn);
    expect(onWithdraw).toHaveBeenCalled();
  });
});
