/** Names one run of a demo sequence. Only the newest run of a runner is alive. */
export type RunToken = { readonly id: number };

export type Runner = {
  /** Starts a run and cancels the previous one. */
  begin(): RunToken;
  cancel(): void;
  alive(token: RunToken): boolean;
  /**
   * Resolves to true after `ms`, or to false as soon as the run is cancelled.
   * A sequence stops on false, so a stale run never writes into a screen that
   * has been reset. No delay when the runner is instant.
   */
  wait(ms: number, token: RunToken): Promise<boolean>;
};

// Shared by every runner, so a token from one runner is never alive in another.
let lastId = 0;

/**
 * Timing for one demo. `instant` skips every delay (reduced motion): the
 * sequence still runs step by step, with nothing to wait for.
 */
export function createRunner(opts: { instant: boolean }): Runner {
  let current = 0;
  /** Waits that have not answered yet: each one's timer and how to stop it. */
  const pending = new Set<() => void>();

  const stopPending = () => {
    for (const stop of [...pending]) stop();
  };
  const alive = (token: RunToken) => current !== 0 && token.id === current;

  return {
    begin() {
      stopPending();
      current = ++lastId;
      return { id: current };
    },
    cancel() {
      current = 0;
      stopPending();
    },
    alive,
    wait(ms, token) {
      if (!alive(token)) return Promise.resolve(false);
      if (opts.instant) return Promise.resolve(true);
      return new Promise<boolean>((resolve) => {
        const stop = () => {
          clearTimeout(timer);
          pending.delete(stop);
          resolve(false);
        };
        // Still alive when the timer fires: ending a run stops its waits first.
        const timer = setTimeout(() => {
          pending.delete(stop);
          resolve(true);
        }, ms);
        pending.add(stop);
      });
    },
  };
}
