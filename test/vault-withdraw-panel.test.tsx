// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VaultWithdrawPanel } from "@/components/VaultWithdrawPanel";
import { I18nProvider } from "@/i18n/provider";

const props = {
  balance: 1000n,
  commitment: { committed: 200n, free: 800n, shortfall: 0n, activeCount: 1 },
  vaultMeta: { symbol: "XLM", decimals: 7 },
  nativeBalance: 5000n,
  busy: null,
  networkMismatch: false,
  onDeposit: async () => {},
  onWithdraw: async () => {},
};

import type { VaultCommitment } from "@/lib/vault";
import type { TokenMeta } from "@/lib/format";

function view(overrides: Partial<{ balance: bigint | null | undefined; commitment: VaultCommitment | null; vaultMeta: TokenMeta; nativeBalance: bigint | null; busy: string | null; networkMismatch: boolean; onDeposit: (amount: string) => Promise<void>; onWithdraw: (amount: string) => Promise<void>; }> = {}) {
  return render(
    <I18nProvider>
      <VaultWithdrawPanel {...props} {...overrides} />
    </I18nProvider>,
  );
}

describe("VaultWithdrawPanel", () => {
  it("shows the free versus committed breakdown", () => {
    view();
    expect(screen.getByText("Freely withdrawable")).toBeDefined();
    expect(screen.getByText("Committed to subscriptions")).toBeDefined();
  });

  it("shows an empty state for an empty vault", () => {
    view({ balance: 0n, commitment: { committed: 0n, free: 0n, shortfall: 0n, activeCount: 0 } });
    expect(screen.getByText(/vault is currently empty/i)).toBeDefined();
  });

  it("shows a loading state while the balance is unknown", () => {
    view({ balance: undefined });
    expect(screen.getByText(/Loading vault balance/)).toBeDefined();
  });

  it("withdraws the typed amount", async () => {
    const onWithdraw = vi.fn().mockResolvedValue(undefined);
    view({ onWithdraw: async (val: string) => { await onWithdraw(val); } });
    fireEvent.change(screen.getByLabelText(/Amount/), { target: { value: "0.00001" } });
    fireEvent.click(screen.getByRole("button", { name: /Withdraw/ }));
    await waitFor(() => expect(onWithdraw).toHaveBeenCalledWith("0.00001"));
  });

  it("disables withdrawing while another action is busy", () => {
    view({ busy: "deposit" });
    expect((screen.getAllByRole("button", { name: /Withdraw/ })[0] as HTMLButtonElement).disabled).toBe(true);
  });
});
