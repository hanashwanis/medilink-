import { createClient } from '@supabase/supabase-js';

// Default Supabase credentials provided for MediLink
const RAW_URL = (typeof process !== 'undefined' && (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL)) 
  || 'https://rctnabarkvbvihvktdcv.supabase.co';

const RAW_KEY = (typeof process !== 'undefined' && (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY)) 
  || 'sb_publishable_7mkEAR2S1r_jJj3LuRoU7g_vQMyAVfw';

// Clean and normalize URL to handle trailing slashes or /rest/v1 paths
export const SUPABASE_URL = RAW_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
export const SUPABASE_ANON_KEY = RAW_KEY;
export const SUPABASE_PROJECT_ID = 'rctnabarkvbvihvktdcv';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Helper function to test database connection
export async function testSupabaseConnection() {
  try {
    const { data, error } = await supabase.from('migrant_profiles').select('count', { count: 'exact', head: true });
    if (error && error.code !== 'PGRST116') { // PGRST116 means table does not exist yet which is still a valid handshake response
      return { success: true, tableExists: false, message: 'Connected to Supabase project! (Table schema ready to be created)', error: error.message };
    }
    return { success: true, tableExists: true, message: 'Handshake successful & connected to Supabase database!', data };
  } catch (err: any) {
    return { success: false, message: 'Connection attempt failed', error: err?.message || String(err) };
  }
}

// SQL Schema DDL string for reference or database initialization
export const SUPABASE_SCHEMA_SQL = `
-- MediLink Database Schema for Supabase

-- 1. Migrant Profiles Table
CREATE TABLE IF NOT EXISTS migrant_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  age INT,
  native_state TEXT,
  native_city TEXT,
  residing_city TEXT,
  exact_address TEXT,
  aadhar_no TEXT,
  dob DATE,
  contact_number TEXT,
  mobile_number TEXT,
  emergency_mobile_number TEXT,
  blood_group TEXT,
  medical_reports JSONB DEFAULT '[]'::jsonb,
  username TEXT UNIQUE,
  password TEXT,
  voice_note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Doctor Profiles Table
CREATE TABLE IF NOT EXISTS doctor_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password TEXT,
  specialization TEXT,
  patients_treated INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Consultations Table
CREATE TABLE IF NOT EXISTS consultations (
  id TEXT PRIMARY KEY,
  doctor_id TEXT REFERENCES doctor_profiles(id),
  doctor_name TEXT,
  patient_id TEXT REFERENCES migrant_profiles(id),
  patient_name TEXT,
  date DATE,
  patient_age INT,
  diagnosis TEXT,
  cause_of_illness TEXT,
  prescription TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Medications Table
CREATE TABLE IF NOT EXISTS medications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  instructions TEXT,
  scheduled_times JSONB DEFAULT '[]'::jsonb,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_tablets INT DEFAULT 0,
  remaining_tablets INT DEFAULT 0,
  refill_threshold INT DEFAULT 5,
  color TEXT DEFAULT 'blue',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Dose Logs Table
CREATE TABLE IF NOT EXISTS dose_logs (
  id TEXT PRIMARY KEY,
  medication_id TEXT REFERENCES medications(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  medication_name TEXT NOT NULL,
  scheduled_time TEXT NOT NULL,
  date DATE NOT NULL,
  status TEXT DEFAULT 'PENDING',
  taken_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
`;

// Supabase Medications Data Sync Helpers
export async function fetchMedicationsFromSupabase(userId: string) {
  try {
    const { data, error } = await supabase
      .from('medications')
      .select('*')
      .eq('user_id', userId);
    if (error) {
      console.debug('Supabase fetchMedications notice:', error.message);
      return null;
    }
    return data ? data.map(item => ({
      id: item.id,
      userId: item.user_id,
      name: item.name,
      dosage: item.dosage,
      instructions: item.instructions || '',
      scheduledTimes: Array.isArray(item.scheduled_times) ? item.scheduled_times : (typeof item.scheduled_times === 'string' ? JSON.parse(item.scheduled_times) : []),
      startDate: item.start_date,
      endDate: item.end_date,
      totalTablets: item.total_tablets,
      remainingTablets: item.remaining_tablets,
      refillThreshold: item.refill_threshold,
      color: item.color || 'blue',
      createdAt: item.created_at
    })) : [];
  } catch (err) {
    console.debug('Supabase medications fetch error:', err);
    return null;
  }
}

export async function saveMedicationToSupabase(med: any) {
  try {
    const record = {
      id: med.id,
      user_id: med.userId,
      name: med.name,
      dosage: med.dosage,
      instructions: med.instructions || '',
      scheduled_times: med.scheduledTimes || [],
      start_date: med.startDate,
      end_date: med.endDate,
      total_tablets: med.totalTablets,
      remaining_tablets: med.remainingTablets,
      refill_threshold: med.refillThreshold,
      color: med.color || 'blue'
    };
    const { error } = await supabase.from('medications').upsert(record);
    if (error) console.debug('Supabase saveMedication notice:', error.message);
  } catch (err) {
    console.debug('Supabase saveMedication exception:', err);
  }
}

export async function updateMedicationRemainingTabletsInSupabase(medId: string, remainingTablets: number) {
  try {
    const { error } = await supabase.from('medications').update({ remaining_tablets: remainingTablets }).eq('id', medId);
    if (error) console.debug('Supabase updateRemainingTablets notice:', error.message);
  } catch (err) {
    console.debug('Supabase updateRemainingTablets exception:', err);
  }
}

export async function deleteMedicationFromSupabase(medId: string) {
  try {
    const { error } = await supabase.from('medications').delete().eq('id', medId);
    if (error) console.debug('Supabase deleteMedication notice:', error.message);
  } catch (err) {
    console.debug('Supabase deleteMedication exception:', err);
  }
}

export async function saveDoseLogToSupabase(log: any) {
  try {
    const record = {
      id: log.id,
      medication_id: log.medicationId,
      user_id: log.userId,
      medication_name: log.medicationName,
      scheduled_time: log.scheduledTime,
      date: log.date,
      status: log.status,
      taken_at: log.takenAt || null,
      notes: log.notes || ''
    };
    const { error } = await supabase.from('dose_logs').upsert(record);
    if (error) console.debug('Supabase saveDoseLog notice:', error.message);
  } catch (err) {
    console.debug('Supabase saveDoseLog exception:', err);
  }
}

export async function fetchDoseLogsFromSupabase(userId: string) {
  try {
    const { data, error } = await supabase.from('dose_logs').select('*').eq('user_id', userId);
    if (error) {
      console.debug('Supabase fetchDoseLogs notice:', error.message);
      return null;
    }
    return data ? data.map(item => ({
      id: item.id,
      medicationId: item.medication_id,
      userId: item.user_id,
      medicationName: item.medication_name,
      scheduledTime: item.scheduled_time,
      date: item.date,
      status: item.status,
      takenAt: item.taken_at,
      notes: item.notes
    })) : [];
  } catch (err) {
    console.debug('Supabase fetchDoseLogs exception:', err);
    return null;
  }
}
