import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kalenderanfrage2027 } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kalenderanfrage2027, setKalenderanfrage2027] = useState<Kalenderanfrage2027[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kalenderanfrage2027Data] = await Promise.all([
        LivingAppsService.getKalenderanfrage2027(),
      ]);
      setKalenderanfrage2027(kalenderanfrage2027Data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [kalenderanfrage2027Data] = await Promise.all([
          LivingAppsService.getKalenderanfrage2027(),
        ]);
        setKalenderanfrage2027(kalenderanfrage2027Data);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  return { kalenderanfrage2027, setKalenderanfrage2027, loading, error, fetchAll };
}