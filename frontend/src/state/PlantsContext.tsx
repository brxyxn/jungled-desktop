import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { main } from '../../wailsjs/go/models';
import { GetSettings, ListPlants } from '../../wailsjs/go/main/App';

interface PlantsContextValue {
  plants: main.Plant[];
  settings: main.Settings;
  loading: boolean;
  refresh: () => Promise<void>;
  /** Replace one plant in local state (after a mutating call returned it). */
  applyPlant: (p: main.Plant) => void;
  removePlantLocal: (id: string) => void;
  addPlantLocal: (p: main.Plant) => void;
  setSettingsLocal: (s: main.Settings) => void;
}

const PlantsContext = createContext<PlantsContextValue | null>(null);

export function usePlants(): PlantsContextValue {
  const ctx = useContext(PlantsContext);
  if (!ctx) throw new Error('usePlants must be used inside PlantsProvider');
  return ctx;
}

export function PlantsProvider({ children }: { children: ReactNode }) {
  const [plants, setPlants] = useState<main.Plant[]>([]);
  const [settings, setSettings] = useState<main.Settings>(new main.Settings({ perenualApiKey: '' }));
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [nextPlants, nextSettings] = await Promise.all([ListPlants(), GetSettings()]);
    setPlants(nextPlants);
    setSettings(nextSettings);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [nextPlants, nextSettings] = await Promise.all([ListPlants(), GetSettings()]);
        if (!cancelled) {
          setPlants(nextPlants);
          setSettings(nextSettings);
        }
      } catch (err) {
        console.error('initial load failed:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const applyPlant = useCallback((p: main.Plant) => {
    setPlants((prev) => prev.map((existing) => (existing.id === p.id ? p : existing)));
  }, []);

  const removePlantLocal = useCallback((id: string) => {
    setPlants((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addPlantLocal = useCallback((p: main.Plant) => {
    setPlants((prev) => [...prev, p]);
  }, []);

  const value = useMemo(
    () => ({
      plants,
      settings,
      loading,
      refresh,
      applyPlant,
      removePlantLocal,
      addPlantLocal,
      setSettingsLocal: setSettings,
    }),
    [plants, settings, loading, refresh, applyPlant, removePlantLocal, addPlantLocal],
  );

  return <PlantsContext.Provider value={value}>{children}</PlantsContext.Provider>;
}
