"use client";

import { useI18n } from "@/i18n/provider";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type ProtocolStats, type RecentCharge } from "@/lib/api";
import { chainProtocolStats } from "@/lib/chain";
import { config } from "@/lib/config";
import { useNetwork } from "@/lib/network";
import { AddressLink, Panel, Stat, TxLink } from "@/components/ui";
import { Money } from "@/components/Money";
import { SubscriberGuide } from "@/components/SubscriberGuide";
import { shortAddress, XLM, type TokenMeta } from "@/lib/format";
import { loadTokenMeta } from "@/lib/token";

function useAnimatedCounter(end: number | null, duration: number = 1000): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (end === null) {
      setCount(null);
      return;
    }
    let start = 0;
    const startTime = performance.now();

    const update = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration,
      1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = Math.floor(start + (end - start) * eased);
      setCount(current);

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        setCount(end);
      }
    };

    requestAnimationFrame(update);
  }, [end, duration]);

  return count;
}

export default function HomePage() {
  const { t: tr, formatAmount, formatDate, formatNumber } = useI18n();
  const [stats, setStats] = useState<ProtocolStats | null>(null);
  const [contractPlanCount, setContractPlanCount] = useState<number | null>(null);
  const [recentCharges, setRecentCharges] = useState<RecentCharge[] | null>(null);
  const [tokenMeta, setTokenMeta] = useState<TokenMeta>(XLM);
  const [loaded, setLoaded] = useState(false);
  const { network } = useNetwork();

  const animatedPlans = useAnimatedCounter(stats?.plans ?? contractPlanCount ?? null);
  const animatedMandates = useAnimatedCounter(stats?.mandates ?? null);
  const animatedActiveMandates = useAnimatedCounter(stats?.activeMandates ?? null);
  const animatedCharges = useAnimatedCounter(stats?.charges ?? null);

  useEffect(() => {
    const load = async () => {
      const [s, r] = await Promise.allSettled([api.stats(), api.recentCharges(10)]);
      const statsValue = s.status === "fulfilled" ? s.value : null;
      if (statsValue) {
        setStats(statsValue);
      } else {
        try {
          const chainStats = await chainProtocolStats(config.readSource);
          setContractPlanCount(chainStats.plans);
        } catch {
          // Keep blank if contract read fails
        }
      }
      if (r.status === "fulfilled" && r.value) setRecentCharges(r.value.charges);
      setLoaded(true);
    };
    void load();
  }, []);

  useEffect(() => {
    if (!recentCharges?.length) return;

    let active = true;
    void loadTokenMeta(config.contracts.token).then((meta) => {
      if (active) setTokenMeta(meta);
    });
    return () => {
      active = false;
    };
  }, [recentCharges]);

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{tr("Recurring payments that Stellar could not do before.")}</h1>
        <p className="max-w-2xl text-muted">{tr("Stellar payments are push-only: the account holding the funds must sign every transfer. That makes one-off payments simple and subscriptions impossible without custody. Payflow adds the missing primitive — a bounded, revocable")}{" "}
          <strong className="text-soft">{tr("mandate")}</strong>{" "}{tr("the subscriber signs once.")}</p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/subscribe" className="btn-primary">{tr("Browse plans")}</Link>
          <Link href="/merchant" className="btn-ghost">{tr("I'm a merchant")}</Link>
        </div>
      </section>

      <SubscriberGuide />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label={tr("Plans")}
          value={loaded ? (animatedPlans !== null ? formatNumber(animatedPlans) : "—") : "…"}
          {...(!stats && contractPlanCount !== null ? { hint: tr("from contract") } : {})}
        />
        <Stat
          label={tr("Mandates")}
          value={loaded ? (animatedMandates !== null ? formatNumber(animatedMandates) : "—") : "…"}
          {...(!stats ? { hint: tr("needs indexer") } : {})}
        />
        <Stat
          label={tr("Active")}
          value={loaded ? (animatedActiveMandates !== null ? formatNumber(animatedActiveMandates) : "—") : "…"}
          hint={stats ? tr("currently billable") : tr("needs indexer")}
        />
        <Stat
          label={tr("Charges settled")}
          value={loaded ? (animatedCharges !== null ? formatNumber(animatedCharges) : "—") : "…"}
          hint={stats ? tr("ledger {0}", { "0": String(stats.lastIndexedLedger) }) : tr("needs indexer")}
        />
      </section>

      {loaded && !stats && (
        <p className="text-sm text-muted">{tr("The indexer is unreachable, so historical activity counters require the indexer.")}{contractPlanCount !== null ? tr(" Plan count is loaded directly from contract state.") : ""}
        </p>
      )}

      {recentCharges !== null && recentCharges.length > 0 && (
        <Panel title={tr("Recent activity")} subtitle={tr("Latest charges settled across the protocol")}>
          <div className="space-y-2">
            {recentCharges.map((charge) => (
              <div
                key={charge.tx_hash}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-edge p-3"
              >
                <div className="flex items-center gap-3 text-sm">
                  <span className="font-medium">{charge.plan_name || tr("Plan #{0}", { "0": charge.plan_id })}</span>
                  <span className="mono text-xs text-muted">{tr("tx")}</span>
                  <TxLink hash={charge.tx_hash} />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
                  <span className="tabular-nums font-medium text-fg">
                    <Money amount={charge.amount} meta={tokenMeta} />
                  </span>
                  <time dateTime={new Date(charge.timestamp * 1000).toISOString()}>
                    {formatDate(charge.timestamp)}
                  </time>
                  <span className="mono truncate max-w-[10rem]">
                    {shortAddress(charge.tx_hash, 6)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel
        title={tr("Deployed contracts")}
        subtitle={tr(`Stellar ${network.label.toLowerCase()}`)}
      >
        <dl className="space-y-3 text-sm">
          {[
            ["Plan registry", network.contracts.planRegistry],
            ["Vault", network.contracts.vault],
            ["Subscription", network.contracts.subscription],
          ].map(([label, id]) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-muted">{typeof label === "string" ? tr(label) : label}</dt>
              <dd>
                {id ? (
                  <AddressLink value={id} kind="contract" base={network.explorerBase} />
                ) : (
                  <span className="text-muted">{tr("not configured")}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}
