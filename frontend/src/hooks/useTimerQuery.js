import { useState, useEffect, useCallback } from "react";

/**
 * useTimerQuery — polls an async function on a timer.
 * Used for job status polling when WebSocket isn't available.
 */
export function useTimerQuery({ queryFn, intervalMs = 2000, enabled = true, stopWhen } = {}) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const run = useCallback(async () => {
    if (!enabled || !queryFn) return;
    setLoading(true);
    try {
      const result = await queryFn();
      setData(result);
      setError(null);
      return result;
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [queryFn, enabled]);

  useEffect(() => {
    if (!enabled) return;
    run(); // immediate first call
    const interval = setInterval(async () => {
      const result = await run();
      if (stopWhen?.(result)) clearInterval(interval);
    }, intervalMs);
    return () => clearInterval(interval);
  }, [enabled, intervalMs, run, stopWhen]);

  return { data, loading, error, refetch: run };
}
