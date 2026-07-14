import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Medicine, DoseLog, SCHEMA_VERSION } from '@/types/medicine';

const CACHE_KEY = '@medmind_cache_v2';
const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

// ─── helpers ────────────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

function computeStreak(doseLogs: DoseLog[], medicines: Medicine[]): number {
  if (medicines.length === 0) return 0;
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0]!;
    const dayLogs = doseLogs.filter(l => l.date === dateStr && l.taken);
    if (dayLogs.length > 0) streak++;
    else if (i > 0) break;
  }
  return streak;
}

function computeAdherence(doseLogs: DoseLog[]): number {
  const recent = doseLogs.filter(l => {
    const diff = Date.now() - new Date(l.date).getTime();
    return diff <= 7 * 24 * 60 * 60 * 1000;
  });
  if (recent.length === 0) return 100;
  return Math.round((recent.filter(l => l.taken).length / recent.length) * 100);
}

// ─── context ────────────────────────────────────────────────────────────────

interface MedContextType {
  medicines: Medicine[];
  doseLogs: DoseLog[];
  loading: boolean;
  syncing: boolean;
  syncError: boolean;
  addMedicines: (meds: Medicine[]) => Promise<void>;
  removeMedicine: (id: string) => Promise<void>;
  toggleBought: (id: string) => Promise<void>;
  toggleDose: (medicineId: string, date: string, timing: string) => Promise<void>;
  isDoseTaken: (medicineId: string, date: string, timing: string) => boolean;
  streak: number;
  adherencePercent: number;
}

const MedContext = createContext<MedContextType | null>(null);

export function useMed() {
  const ctx = useContext(MedContext);
  if (!ctx) throw new Error('useMed must be used inside MedProvider');
  return ctx;
}

// ─── provider ───────────────────────────────────────────────────────────────

export function MedProvider({ children }: { children: React.ReactNode }) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);

  // Persist local cache so the app works offline
  const saveCache = async (meds: Medicine[], logs: DoseLog[]) => {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ medicines: meds, doseLogs: logs, schemaVersion: SCHEMA_VERSION }));
  };

  // ── load: try server first, fall back to local cache ──
  useEffect(() => {
    (async () => {
      try {
        setSyncing(true);
        const [medsRes, logsRes] = await Promise.all([
          apiFetch<{ medicines: Medicine[] }>('/medicines'),
          apiFetch<{ doseLogs: DoseLog[] }>('/dose-logs'),
        ]);
        const meds = medsRes.medicines;
        const logs = logsRes.doseLogs;
        setMedicines(meds);
        setDoseLogs(logs);
        await saveCache(meds, logs);
        setSyncError(false);
      } catch {
        // Server unreachable — load from cache
        setSyncError(true);
        try {
          const raw = await AsyncStorage.getItem(CACHE_KEY);
          if (raw) {
            const cached = JSON.parse(raw);
            setMedicines(cached.medicines ?? []);
            setDoseLogs(cached.doseLogs ?? []);
          }
        } catch {
          // cache corrupted — start fresh
          await AsyncStorage.removeItem(CACHE_KEY);
        }
      } finally {
        setSyncing(false);
        setLoading(false);
      }
    })();
  }, []);

  // ── mutations ──

  const addMedicines = async (newMeds: Medicine[]) => {
    // Optimistic update
    const updated = [...medicines, ...newMeds];
    setMedicines(updated);
    await saveCache(updated, doseLogs);
    // Persist to server
    await apiFetch('/medicines', { method: 'POST', body: JSON.stringify({ medicines: newMeds }) });
  };

  const removeMedicine = async (id: string) => {
    const updatedMeds = medicines.filter(m => m.id !== id);
    const updatedLogs = doseLogs.filter(l => l.medicineId !== id);
    setMedicines(updatedMeds);
    setDoseLogs(updatedLogs);
    await saveCache(updatedMeds, updatedLogs);
    await apiFetch(`/medicines/${id}`, { method: 'DELETE' });
  };

  const toggleBought = async (id: string) => {
    const updated = medicines.map(m => m.id === id ? { ...m, bought: !m.bought } : m);
    setMedicines(updated);
    await saveCache(updated, doseLogs);
    const med = updated.find(m => m.id === id);
    await apiFetch(`/medicines/${id}`, { method: 'PATCH', body: JSON.stringify({ bought: med?.bought }) });
  };

  const toggleDose = async (medicineId: string, date: string, timing: string) => {
    // Optimistic toggle
    const existing = doseLogs.find(l => l.medicineId === medicineId && l.date === date && l.timing === timing);
    const updatedLogs = existing
      ? doseLogs.map(l =>
          l.medicineId === medicineId && l.date === date && l.timing === timing
            ? { ...l, taken: !l.taken }
            : l
        )
      : [...doseLogs, { medicineId, date, timing, taken: true }];
    setDoseLogs(updatedLogs);
    await saveCache(medicines, updatedLogs);
    // Sync — server returns authoritative `taken` value
    try {
      const result = await apiFetch<{ taken: boolean }>('/dose-logs/toggle', {
        method: 'POST',
        body: JSON.stringify({ medicineId, date, timing }),
      });
      // Reconcile if server disagrees
      setDoseLogs(prev =>
        prev.map(l =>
          l.medicineId === medicineId && l.date === date && l.timing === timing
            ? { ...l, taken: result.taken }
            : l
        )
      );
    } catch {
      // Keep optimistic value if server is unavailable
    }
  };

  const isDoseTaken = (medicineId: string, date: string, timing: string): boolean =>
    doseLogs.find(l => l.medicineId === medicineId && l.date === date && l.timing === timing)?.taken ?? false;

  return (
    <MedContext.Provider value={{
      medicines, doseLogs, loading, syncing, syncError,
      addMedicines, removeMedicine, toggleBought, toggleDose, isDoseTaken,
      streak: computeStreak(doseLogs, medicines),
      adherencePercent: computeAdherence(doseLogs),
    }}>
      {children}
    </MedContext.Provider>
  );
}
