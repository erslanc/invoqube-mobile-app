import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { api, errorText } from './api';

// Loads a GET endpoint whenever the screen gains focus, so data edited on
// another screen is fresh when the user comes back.
//
// Focus reloads run silently. Only refresh() (pull-to-refresh) sets
// `refreshing`: on iOS, a RefreshControl that turns on by itself leaves an
// empty gap above the content until the user scrolls.
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, [path]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, error, refreshing, reload, refresh };
}
