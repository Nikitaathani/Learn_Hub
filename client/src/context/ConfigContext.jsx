import { createContext, useContext, useEffect, useState } from 'react';
import { configApi } from '../api/config';

const ConfigContext = createContext(null);

const FALLBACK = {
  institutionName: 'KLE Technological University',
  departmentName: 'School of Computer Science and Engineering',
  departmentShort: 'SoCSE',
  institutionCity: 'Hubballi, Karnataka',
  contactEmail: 'contact@learnhub.edu',
  allowedEmailDomain: 'kletech.ac.in',
  hasAdminCode: false,
  maxFileSizeMb: 500,
  allowedExtensions: [],
  acceptedFileTypeGroups: []
};

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(FALLBACK);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await configApi.getConfig();
        if (!cancelled) setConfig(data);
      } catch (err) {
        // Keep fallback values so the UI still renders.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  const ctx = useContext(ConfigContext);
  if (!ctx) throw new Error('useConfig must be used within ConfigProvider');
  return ctx;
}
