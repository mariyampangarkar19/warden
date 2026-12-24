import { useCallback, useEffect, useState } from "react";

/** Small fetch hook: { data, error, loading, reload }. Swap for TanStack Query later if needed. */
export function useApi<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fn()
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: unknown) => setError(String(e)))
      .finally(() => setLoading(false));
  }, deps);

  useEffect(load, [load]);
  return { data, error, loading, reload: load };
}
