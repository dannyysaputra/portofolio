"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PRODUCTS, paymentsCopy } from "@/data/demo-samples";
import type { Project } from "@/data/projects";
import {
  LEDGER_LINES,
  applyPurchase,
  emptyLedger,
  formatPrice,
  formatUsd,
  payoutCents,
  purchaseLines,
  type Ledger,
  type LedgerLine,
} from "@/lib/demos/payments";
import PayoutLab from "./PayoutLab";
import DemoFrame from "../DemoFrame";
import { useStepRunner } from "../useStepRunner";

/** The demo buys the first product by itself, this long after it appears. */
const FIRST_RUN_MS = 700;
const CHECK_MS = 650;
const SUB_MS = 550;
const PAYOUT_MS = 750;
const ADMIN_MS = 550;
/** How long a total that changed stays lit. */
const FLASH_MS = 900;

/** The lines of the purchase going through, and how many of them are on the ledger so far. */
type Pending = { lines: LedgerLine[]; shown: number };

const totals = (l: Ledger) => [String(l.purchases), String(l.subs), formatUsd(l.paidOutCents)];
const NO_FLASH = [false, false, false];

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Payments and payouts: buy a product and follow the money. The purchase,
 * the subscription and the payout reach the ledger one by one; the admin
 * totals catch up at the last step and light up where they changed. The shop
 * is locked while a purchase goes through, so nothing can change mid-run.
 */
export default function PaymentsDemo({ project }: { project: Project }) {
  const { showcase } = project;
  const { views, set, reset, begin, wait } = useStepRunner(showcase.steps);
  const [ledger, setLedger] = useState(emptyLedger);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(NO_FLASH);
  /** Every ledger line ever booked, cleared or not. Gives each line a key of its own. */
  const [booked, setBooked] = useState(0);
  const [ping, setPing] = useState(0);

  // What the timers read when they fire, long after the render that set them.
  const latest = useRef({ ledger, busy });
  const flashTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const lock = useCallback((next: boolean) => {
    latest.current.busy = next;
    setBusy(next);
  }, []);

  /** Shows the new totals and lights the ones that changed. */
  const draw = useCallback((next: Ledger) => {
    const before = totals(latest.current.ledger);
    const after = totals(next);
    latest.current.ledger = next;
    setLedger(next);
    setFlash(after.map((value, k) => value !== before[k]));
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(NO_FLASH), FLASH_MS);
  }, []);

  const buy = useCallback(
    async (i: number) => {
      if (latest.current.busy) return;
      const product = PRODUCTS[i];
      const price = formatPrice(product.cents);
      const lines = purchaseLines(product);
      const run = begin();
      lock(true);
      reset();
      setPending({ lines, shown: 0 });
      set(0, "on", paymentsCopy.checking(product.name));
      if (!(await wait(CHECK_MS, run))) return;
      setPending({ lines, shown: 1 });
      set(0, "done", paymentsCopy.recorded(product.name, price));
      set(1, "on", paymentsCopy.checkingSub);
      if (!(await wait(SUB_MS, run))) return;
      if (product.subscription) {
        setPending({ lines, shown: 2 });
        set(1, "done", paymentsCopy.subActive);
      } else {
        set(1, "done", paymentsCopy.noSub);
      }
      set(2, "on", paymentsCopy.paying);
      if (!(await wait(PAYOUT_MS, run))) return;
      setPending({ lines, shown: lines.length });
      set(2, "done", paymentsCopy.paid(formatUsd(payoutCents(product))));
      set(3, "on", paymentsCopy.updating);
      if (!(await wait(ADMIN_MS, run))) return;
      draw(applyPurchase(latest.current.ledger, product));
      setPending(null);
      setBooked((count) => count + lines.length);
      set(3, "done", paymentsCopy.updated);
      lock(false);
      setPing((count) => count + 1);
    },
    [begin, draw, lock, reset, set, wait],
  );

  const onClear = () => {
    if (latest.current.busy) return;
    draw(emptyLedger());
    reset();
  };

  // One purchase by itself, so the visitor sees what the demo does; at once
  // when motion is reduced. A purchase the visitor started first is still
  // going through then (each takes longer than this wait), so `buy` ignores it.
  useEffect(() => {
    const timer = window.setTimeout(() => void buy(0), prefersReducedMotion() ? 0 : FIRST_RUN_MS);
    return () => window.clearTimeout(timer);
  }, [buy]);

  // The lines of a purchase going through sit on top of the booked ones.
  const fresh = pending ? pending.lines.slice(pending.lines.length - pending.shown) : [];
  const shown = [...fresh, ...ledger.lines].slice(0, LEDGER_LINES);
  // The newest line has the highest number; a line keeps its number from the moment it appears.
  const newest = booked + fresh.length;
  const values = totals(ledger);

  return (
    <DemoFrame
      project={project}
      controls={
        <div className="shop" data-products>
          {PRODUCTS.map((p, i) => (
            // aria-disabled, not disabled: the product keeps keyboard focus through a purchase.
            <button
              key={p.name}
              type="button"
              className="pick"
              aria-disabled={busy ? true : undefined}
              data-track={busy ? undefined : "demo_run"}
              data-track-location={busy ? undefined : project.slug}
              onClick={() => void buy(i)}
            >
              <span>
                {p.name}
                <small>{p.subscription ? paymentsCopy.renews : paymentsCopy.oneTime}</small>
              </span>
              <b>{formatPrice(p.cents)}</b>
            </button>
          ))}
        </div>
      }
      device={
        <>
          <div className="device-bar">
            <b>{paymentsCopy.title}</b>
            <span data-status role="status">
              {busy ? paymentsCopy.status.busy : paymentsCopy.status.idle}
            </span>
          </div>
          <div className="stats" data-tiles>
            {paymentsCopy.tiles.map((label, k) => (
              <div key={label} data-tile data-flash={flash[k] ? "" : undefined}>
                <b>{values[k]}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <ol className="ledger" data-ledger>
            {shown.map((line, k) => (
              <li key={newest - k} data-kind={line.kind}>
                <span>{line.text}</span>
                <span>{line.amount}</span>
              </li>
            ))}
          </ol>
          <div className="device-foot">
            <button
              type="button"
              className="device-go device-go-alt"
              data-clear
              aria-disabled={busy ? true : undefined}
              onClick={onClear}
            >
              {paymentsCopy.clear}
            </button>
          </div>
        </>
      }
      experiment={<PayoutLab />}
      steps={views}
      note={paymentsCopy.note}
      ping={ping}
    />
  );
}
