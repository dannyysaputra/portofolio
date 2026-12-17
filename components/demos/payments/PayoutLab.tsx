"use client";

import { useReducer, useRef } from "react";
import { labCopy } from "@/data/payout-lab";
import { useIntent } from "@/lib/use-intent";
import { initialLab, payoutLab } from "@/lib/demos/payout-lab";

export default function PayoutLab() {
  const [state, dispatch] = useReducer(payoutLab, initialLab);
  const panel = useRef<HTMLDetailsElement>(null);
  useIntent("lab", () => {
    // Allow the payments tab to become visible before measuring its content.
    requestAnimationFrame(() => {
      const element = panel.current;
      if (!element) return;
      element.open = true;
      element.scrollIntoView({ block: "center" });
      element.querySelector("summary")?.focus({ preventScroll: true });
    });
  });

  return (
    <details ref={panel} className="payout-lab type-small">
      <summary>{labCopy.question}</summary>
      <p>{labCopy.intro}</p>
      <div className="lab-output" aria-live="polite" aria-atomic="true">
        <div>
          <strong>{labCopy.reference(state.orderNumber, state.eventNumber)}</strong>
          <b>{labCopy.labels[state.status]}</b>
        </div>
        <dl>
          <div><dt>{labCopy.deliveries}</dt><dd>{state.deliveries}</dd></div>
          <div><dt>{labCopy.requests}</dt><dd>{state.requests}</dd></div>
          <div><dt>{labCopy.transfers}</dt><dd>{state.status === "unknown" ? "?" : state.providerTransfers}</dd></div>
        </dl>
        <p>{state.message}</p>
      </div>
      <div className="lab-actions">
        {state.status === "ready" ? (
          <>
            <button type="button" onClick={() => dispatch({ type: "send", scenario: "success" })}>{labCopy.send}</button>
            <button type="button" onClick={() => dispatch({ type: "send", scenario: "lost-response" })}>{labCopy.loseResponse}</button>
            <button type="button" onClick={() => dispatch({ type: "send", scenario: "lost-request" })}>{labCopy.loseRequest}</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => dispatch({ type: "replay" })}>{labCopy.replay}</button>
            <button type="button" disabled={state.status !== "unknown"} onClick={() => dispatch({ type: "check" })}>{labCopy.check}</button>
            <button type="button" disabled={state.status !== "absent"} onClick={() => dispatch({ type: "retry" })}>{labCopy.retry}</button>
            {state.status === "paid" && (
              <button type="button" onClick={() => dispatch({ type: "new-order" })}>{labCopy.newOrder}</button>
            )}
            <button type="button" onClick={() => dispatch({ type: "reset" })}>{labCopy.reset}</button>
          </>
        )}
      </div>
      <p>{labCopy.limit}</p>
    </details>
  );
}
