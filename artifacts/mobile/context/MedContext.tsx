import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Medicine, DoseLog, SCHEMA_VERSION, StoredData } from '@/types/medicine';

const STORAGE_KEY = '@medmind_data';

interface MedContextType {
  medicines: Medicine[];
  doseLogs: DoseLog[];
  loading: boolean;
  dataResetOccurred: boolean;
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

function computeStreak(doseLogs: DoseLog[], medicines: Medicine[]): number {
  if (medicines.length === 0) return 0;
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0]!;
    const dayLogs = doseLogs.filter(l => l.date === dateStr && l.taken);
    if (dayLogs.length > 0) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

function computeAdherence(doseLogs: DoseLog[]): number {
  const recent = doseLogs.filter(l => {
    const d = new Date(l.date);
    const diff = Date.now() - d.getTime();
    return diff <= 7 * 24 * 60 * 60 * 1000;
  });
  if (recent.length === 0) return 100;
  const taken = recent.filter(l => l.taken).length;
  return Math.round((taken / recent.length) * 100);
}

export function MedProvider({ children }: { children: React.ReactNode }) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataResetOccurred, setDataResetOccurred] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const data: StoredData = JSON.parse(raw);
          const meds = data.medicines ?? [];
          const logs = data.doseLogs ?? [];
          // Schema migration check
          if (meds.length > 0 && meds[0]?.schemaVersion !== SCHEMA_VERSION) {
            await AsyncStorage.removeItem(STORAGE_KEY);
            setDataResetOccurred(true);
          } else {
            setMedicines(meds);
            setDoseLogs(logs);
          }
        }
      } catch {
        await AsyncStorage.removeItem(STORAGE_KEY);
        setDataResetOccurred(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = async (meds: Medicine[], logs: DoseLog[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ medicines: meds, doseLogs: logs } satisfies StoredData));
  };

  const addMedicines = async (newMeds: Medicine[]) => {
    const updated = [...medicines, ...newMeds];
    setMedicines(updated);
    await persist(updated, doseLogs);
  };

  const removeMedicine = async (id: string) => {
    const updatedMeds = medicines.filter(m => m.id !== id);
    const updatedLogs = doseLogs.filter(l => l.medicineId !== id);
    setMedicines(updatedMeds);
    setDoseLogs(updatedLogs);
    await persist(updatedMeds, updatedLogs);
  };

  const toggleBought = async (id: string) => {
    const updated = medicines.map(m => m.id === id ? { ...m, bought: !m.bought } : m);
    setMedicines(updated);
    await persist(updated, doseLogs);
  };

  const toggleDose = async (medicineId: string, date: string, timing: string) => {
    const existing = doseLogs.find(
      l => l.medicineId === medicineId && l.date === date && l.timing === timing
    );
    let updatedLogs: DoseLog[];
    if (existing) {
      updatedLogs = doseLogs.map(l =>
        l.medicineId === medicineId && l.date === date && l.timing === timing
          ? { ...l, taken: !l.taken }
          : l
      );
    } else {
      updatedLogs = [...doseLogs, { medicineId, date, timing, taken: true }];
    }
    setDoseLogs(updatedLogs);
    await persist(medicines, updatedLogs);
  };

  const isDoseTaken = (medicineId: string, date: string, timing: string): boolean => {
    const log = doseLogs.find(
      l => l.medicineId === medicineId && l.date === date && l.timing === timing
    );
    return log?.taken ?? false;
  };

  const streak = computeStreak(doseLogs, medicines);
  const adherencePercent = computeAdherence(doseLogs);

  return (
    <MedContext.Provider value={{
      medicines, doseLogs, loading, dataResetOccurred,
      addMedicines, removeMedicine, toggleBought, toggleDose, isDoseTaken,
      streak, adherencePercent,
    }}>
      {children}
    </MedContext.Provider>
  );
}
