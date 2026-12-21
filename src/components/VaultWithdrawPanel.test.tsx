import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { VaultWithdrawPanel } from "./VaultWithdrawPanel";
import { I18nProvider } from "@/i18n/provider";

describe("VaultWithdrawPanel", () => {
  const mockVaultMeta = {
    id: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    symbol: "XLM",
    name: "Stellar Lumens",
    decimals: 7,
  };

  const mockCommitment = {
    committed: 10000000n,
    free: 40000000n,
    shortfall: 0n,
  };

  const defaultProps = {
    balance: 50000000n,
    commitment: mockCommitment,
    vaultMeta: mockVaultMeta,
    nativeBalance: 100000000n,
    busy: null,
    networkMismatch: false,
    onDeposit: async () => {},
    onWithdraw: async () => {},
  };

  it("renders free vs committed breakdown correctly", () => {
    render(
      <I18nProvider>
        <VaultWithdrawPanel {...defaultProps} />
      </I18nProvider>
    );

    expect(screen.getByText("Freely withdrawable")).toBeInTheDocument();
    expect(screen.getByText("Committed to subscriptions")).toBeInTheDocument();
    expect(screen.getByText("4.0000000 XLM")).toBeInTheDocument();
    expect(screen.getByText("1.0000000 XLM")).toBeInTheDocument();
  });

  it("handles loading state when balance is null", () => {
    render(
      <I18nProvider>
        <VaultWithdrawPanel {...defaultProps} balance={null} commitment={null} />
      </I18nProvider>
    );

    expect(screen.getByText("Loading vault balance…")).toBeInTheDocument();
  });

  it("handles empty state when balance and commitment are zero", () => {
    render(
      <I18nProvider>
        <VaultWithdrawPanel {...defaultProps} balance={0n} commitment={{ committed: 0n, free: 0n, shortfall: 0n }} />
      </I18nProvider>
    );

    expect(screen.getByText("Your vault is currently empty. Make a deposit below to start funding your subscriptions.")).toBeInTheDocument();
  });

  it("triggers withdraw action when valid amount is entered and withdraw button clicked", async () => {
    const onWithdraw = jest.fn().mockResolvedValue(undefined);
    render(
      <I18nProvider>
        <VaultWithdrawPanel {...defaultProps} onWithdraw={onWithdraw} />
      </I18nProvider>
    );

    const input = screen.getByLabelText(/Amount \(XLM\)/i);
    fireEvent.change(input, { target: { value: "10" } });

    const withdrawButton = screen.getByRole("button", { name: /^Withdraw$/i });
    expect(withdrawButton).not.toBeDisabled();

    fireEvent.click(withdrawButton);
    expect(onWithdraw).toHaveBeenCalledWith("10");
  });
});
