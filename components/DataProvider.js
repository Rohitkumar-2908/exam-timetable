'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const Ctx = createContext(null);
const defaultSettings = { startDate: '', slotsPerDay: 2, skipWeekends: true };

// Data is stored per account, so different users on one browser never see each other's data.
export function DataProvider({ children }) {
  const [user, setUser] = useState(null);
  const [state, setState] = useState({ subjects: [], settings: defaultSettings, result: null });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let u = null;
      try {
        const r = await fetch('/api/session');
        if (r.ok) u = await r.json();
        else if (r.status === 401) {
          window.location.href = '/login';
          return;
        }
      } catch {
        /* offline: continue without a user */
      }
      if (cancelled) return;
      setUser(u);
      try {
        const raw = localStorage.getItem(`ett:v2:${u ? u.username.toLowerCase() : 'guest'}`);
        if (raw) {
          const p = JSON.parse(raw);
          setState((s) => ({
            ...s,
            ...p,
            settings: { ...defaultSettings, ...(p.settings || {}) },
          }));
        }
      } catch {
        /* ignore corrupt storage */
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        `ett:v2:${user ? user.username.toLowerCase() : 'guest'}`,
        JSON.stringify(state)
      );
    } catch {
      /* storage full or blocked */
    }
  }, [state, ready, user]);

  const update = useCallback(
    (patch) => setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) })),
    []
  );

  return <Ctx.Provider value={{ ...state, user, ready, update }}>{children}</Ctx.Provider>;
}

export function useData() {
  return useContext(Ctx);
}
