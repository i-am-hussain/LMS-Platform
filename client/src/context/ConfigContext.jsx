import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';

const ConfigContext = createContext(null);
const CONFIG_TIMEOUT_MS = 20000;

/** Public app settings from GET /api/config (ImageKit public keys, categories, currency). */
export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CONFIG_TIMEOUT_MS);
    try {
      const data = await api('/config', { signal: controller.signal });
      setConfig(data);
    } catch (err) {
      setError(
        err.name === 'AbortError'
          ? 'The server took too long to answer. Try again in a moment.'
          : err.message || 'Could not load app settings.',
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(() => ({ config, loading, error, reload: load }), [config, loading, error, load]);

  return <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const context = useContext(ConfigContext);
  if (!context) throw new Error('useConfig must be used inside ConfigProvider');
  return context;
}
