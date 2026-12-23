"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { Panel, InlineError, Notice } from "@/components/ui";
import { AmountInput } from "@/components/AmountInput";
import { BottomSheet } from "@/components/BottomSheet";
import { LoadingButton } from "@/components/LoadingButton";
import { Money } from "@/components/Money";
import { checkWithdraw, fromStroops, maxDeposit, type TokenMeta } from "@/lib/format";
import type { VaultCommitment } from "@/lib/vault";

interface VaultWithdrawPanelProps {
  balance: bigint | null;
  commitment: VaultCommitment | null;
  vaultMeta: TokenMeta;
  nativeBalance: bigint | null;
  busy: string | null;
  networkMismatch: boolean;
  onDeposit: (amount: string) => Promise<void>;
  onWithdraw: (amount: string) => Promise<void>;
}

export function VaultWithdrawPanel({
  balance,
  commitment,
  vaultMeta,
  nativeBalance,
  busy,
  networkMismatch,
  onDeposit,
  onWithdraw,
}: VaultWithdrawPanelProps) {
  const { t: tr, formatAmount, localeTag } = useI18n();
  const [amount, setAmount] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);

  const withdrawCheck = checkWithdraw(amount, balance, vaultMeta.decimals, localeTag);
  const withdrawError = amount.trim() !== "" && !withdrawCheck.ok ? withdrawCheck.message : null;

  const freeBalance = commitment?.free ?? balance ?? 0n;
  const committedBalance = commitment?.committed ?? 0n;

  return (
    <Panel
      title={tr("Fund & withdraw vault")}
      subtitle={tr(
        "Charges are debited from this balance. Your uncommitted (free) funds can be withdrawn at any time without impacting active subscriptions.",
      )}
    >
      {balance === null ? (
        <div className="py-4 text-sm text-muted animate-pulse">{tr("Loading vault balance…")}</div>
      ) : balance === 0n && committedBalance === 0n ? (
        <Notice tone="info">
          {tr("Your vault is currently empty. Make a deposit below to start funding your subscriptions.")}
        </Notice>
      ) : (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-edge bg-surface p-4 text-sm">
          <div>
            <span className="text-xs text-muted block">{tr("Freely withdrawable")}</span>
            <span className="font-semibold text-foreground">
              <Money amount={freeBalance} meta={vaultMeta} />
            </span>
            <p className="text-xs text-muted mt-0.5">
              {tr("Safe to withdraw immediately")} 
            </p>
          </div>
          <div>
            <span className="text-xs text-muted block">{tr("Committed to subscriptions")}</span>
            <span className="font-semibold text-foreground">
              <Money amount={committedBalance} meta={vaultMeta} />
            </span>
            <p className="text-xs text-muted mt-0.5">
              {tr("Reserved for upcoming charges")} 
            </p>
          </div>
        </div>
      )}

      {balance !== null && (
        <div className="mb-4 sm:hidden">
          <button type="button" className="btn-ghost text-xs" onClick={() => setDetailsOpen(true)}>
            {tr("View breakdown")}
          </button>
          <BottomSheet open={detailsOpen} onClose={() => setDetailsOpen(false)} title={tr("Vault breakdown")}>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-muted">{tr("Freely withdrawable")}</dt>
                <dd className="font-semibold"><Money amount={freeBalance} meta={vaultMeta} /></dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{tr("Committed to subscriptions")}</dt>
                <dd className="font-semibold"><Money amount={committedBalance} meta={vaultMeta} /></dd>
              </div>
            </dl>
          </BottomSheet>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="max-[359px]:w-full max-[359px]:min-w-0 min-w-[12rem] flex-1">
          <AmountInput
            id="amount"
            label={tr("Amount ({0})", { "0": vaultMeta.symbol })}
            value={amount}
            onChange={setAmount}
            decimals={vaultMeta.decimals}
            placeholder="5.0"
            disabled={busy !== null}
            hint={
              nativeBalance !== null && vaultMeta.symbol === "XLM"
                ? tr("Wallet balance: {0}", { "0": formatAmount(nativeBalance, vaultMeta) })
                : tr("Accepts numbers with decimal separators matching your locale.")
            }
            hideError={withdrawError !== null}
            invalid={withdrawError !== null}
            {...(withdrawError ? { describedBy: "withdraw-amount-error" } : {})}
          />
          {withdrawError && (
            <InlineError id="withdraw-amount-error">{withdrawError}</InlineError>
          )}
        </div>
        <button
          type="button"
          className="btn-ghost"
          disabled={busy !== null || freeBalance <= 0n}
          onClick={() =>
            setAmount(fromStroops(freeBalance, vaultMeta.decimals, vaultMeta.decimals))
          }
          aria-label={tr("Fill amount with free balance")}
          title={tr("Withdraw free balance ({0})", { "0": formatAmount(freeBalance, vaultMeta) })}
        >
          {tr("Max free")}
        </button>
        <button
          type="button"
          className="btn-ghost"
          disabled={busy !== null || balance === null || balance === 0n}
          onClick={() =>
            setAmount(fromStroops(balance ?? 0n, vaultMeta.decimals, vaultMeta.decimals))
          }
          aria-label={tr("Fill amount with total balance")}
          title={tr("Withdraw total balance ({0})", { "0": formatAmount(balance ?? 0n, vaultMeta) })}
        >
          {tr("Max total")}
        </button>
        <button
          type="button"
          className="btn-ghost"
          disabled={busy !== null || nativeBalance === null || nativeBalance === 0n}
          onClick={() => {
            const fill =
              vaultMeta.symbol === "XLM"
                ? maxDeposit(nativeBalance ?? 0n)
                : (nativeBalance ?? 0n);
            setAmount(fromStroops(fill, vaultMeta.decimals, vaultMeta.decimals));
          }}
          aria-label={tr("Fill maximum spendable wallet balance")}
          title={
            vaultMeta.symbol === "XLM"
              ? tr("Fill max spendable balance (leaving the account reserve)")
              : tr("Fill full wallet balance")
          }
        >
          {tr("Max wallet")}
        </button>
        <LoadingButton
          variant="primary"
          loading={busy === "deposit"}
          loadingText={tr("Depositing…")}
          disabled={busy !== null || networkMismatch || !amount.trim()}
          onClick={() => void onDeposit(amount)}
        >
          {tr("Deposit")}
        </LoadingButton>
        <LoadingButton
          variant="ghost"
          loading={busy === "withdraw"}
          loadingText={tr("Withdrawing…")}
          disabled={busy !== null || networkMismatch || !withdrawCheck.ok}
          onClick={() => void onWithdraw(amount)}
        >
          {tr("Withdraw")}
        </LoadingButton>
      </div>
    </Panel>
  );
}
