import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Fetches data whenever the screen comes into focus, with pull-to-refresh
 * and error handling built in.
 */
export function useFocusData(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else if (!data) setLoading(true);
        setError(null);
        const result = await fetcher();
        setData(result);
      } catch (err) {
        setError(err.message || 'Failed to load data');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load])
  );

  return { data, setData, loading, refreshing, error, reload: () => load(false), refresh: () => load(true) };
}
