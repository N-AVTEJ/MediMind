export const SCHEMA_VERSION = 1;

export type MedicineCategory =
  | 'tablet'
  | 'capsule'
  | 'syrup'
  | 'injection'
  | 'drops'
  | 'cream'
  | 'inhaler'
  | 'other';

export interface Medicine {
  id: string;
  schemaVersion: number;
  name: string;
  schedule: string;
  timing: string[];
  days: number;
  daysLeft: number;
  instruction: string;
  category: MedicineCategory;
  bought: boolean;
  createdAt: string;
  notificationIds?: string[];
}

export interface DoseLog {
  medicineId: string;
  date: string; // YYYY-MM-DD
  timing: string;
  taken: boolean;
}

export interface StoredData {
  medicines: Medicine[];
  doseLogs: DoseLog[];
}
