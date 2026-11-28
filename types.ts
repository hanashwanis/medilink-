export type UserRole = 'MIGRANT' | 'DOCTOR' | 'GOVERNMENT';
export type Theme = 'light' | 'dark';

export interface CitizenProfile {
  id: string;
  name: string;
  age: number;
  nativeState: string;
  nativeCity: string;
  residingCity: string;
  exactAddress?: string;
  latitude?: number;
  longitude?: number;
  aadharNo: string;
  dob: string;
  contactNumber: string;
  mobileNumber: string;
  emergencyMobileNumber: string;
  bloodGroup: string;
  medicalReports: string[]; // Base64 or URLs
  username: string;
  password?: string;
  voiceNote?: string; // Translated text from last voice recording
  textNote?: string; // Translated text from last typed input
}

// Backward-compatible alias
export type MigrantProfile = CitizenProfile;

export interface StructuredPrescriptionItem {
  id: string;
  medicineName: string;
  quantity: string; // e.g. "1 Tablet", "2 Capsules", "5ml Syrup"
  mealTiming: 'BEFORE_FOOD' | 'AFTER_FOOD'; // Before food or after food
  timeOfDay: ('MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT')[]; // Which parts of the day
  exactTime: string; // e.g. "08:00", "13:00", "18:00", "21:00"
  amPm: 'AM' | 'PM';
  durationDays: number;
  instructions?: string;
}

export interface Consultation {
  id: string;
  doctorId: string;
  doctorName: string;
  patientId: string;
  patientName: string;
  date: string;
  patientAge: number;
  diagnosis: string;
  causeOfIllness: string;
  prescription: string; // General clinical notes / summary
  structuredMedicines?: StructuredPrescriptionItem[]; // Discrete schedule items
}

export interface DoctorProfile {
  id: string;
  name: string;
  username: string;
  password?: string;
  specialization: string;
  patientsTreated: number;
  email?: string;
  contactNumber?: string;
  address?: string;
  degreeCertificateName?: string;
  degreeCertificateUrl?: string;
  licenseCertificateName?: string;
  licenseCertificateUrl?: string;
  registrationDate?: string;
}

export interface Medication {
  id: string;
  userId: string;
  name: string;
  dosage: string;
  instructions?: string;
  mealTiming?: 'BEFORE_FOOD' | 'AFTER_FOOD';
  timeOfDay?: string[];
  scheduledTimes: string[]; // e.g. ["08:00", "14:00", "20:00"]
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalTablets: number;
  remainingTablets: number;
  refillThreshold: number;
  color?: string; // Tailwind color theme like "blue", "emerald", "amber", "rose", "purple"
  createdAt?: string;
  consultationId?: string;
}

export interface DoseLog {
  id: string;
  medicationId: string;
  userId: string;
  medicationName: string;
  scheduledTime: string; // HH:MM
  date: string; // YYYY-MM-DD
  status: 'TAKEN' | 'MISSED' | 'PENDING';
  takenAt?: string;
  notes?: string;
}

export interface DiseaseOutbreak {
  id: string;
  locality: string;
  city: string;
  disease: string;
  affectedCount: number;
  addressQuery: string;
  status: 'CRITICAL_OUTBREAK' | 'WARNING' | 'MONITORING';
  lastUpdated: string;
}

export interface EmergencySOSAlert {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  emergencyPhone: string;
  bloodGroup: string;
  location: string;
  latitude?: number;
  longitude?: number;
  timestamp: string;
  status: 'ACTIVE' | 'RESOLVED';
  notifiedDoctorsCount?: number;
}

export interface PrescriptionAuditComparisonItem {
  id: string;
  ePrescriptionMedicine: string;
  ePrescriptionDosage: string;
  ePrescriptionTiming?: string;
  paperPrescriptionMedicine?: string | null;
  paperPrescriptionDosage?: string | null;
  paperPrescriptionTiming?: string | null;
  matchStatus: 'MATCH' | 'DOSAGE_MISMATCH' | 'MEDICINE_MISMATCH' | 'MISSING_ON_PAPER' | 'UNEXPECTED_ON_PAPER';
  severity: 'NORMAL' | 'WARNING' | 'CRITICAL';
  discrepancyNote: string;
}

export type MedicineIndicationVerdict = 'CORRECT_FOR_DIAGNOSIS' | 'QUESTIONABLE_INDICATION' | 'CONTRAINDICATED' | 'OFF_LABEL';
export type DosageVerdict = 'CORRECT_SAFE_DOSAGE' | 'DOSAGE_EXCEEDS_SAFE_LIMIT' | 'SUBTHERAPEUTIC_LOW_DOSAGE' | 'NEEDS_PHYSICIAN_REVIEW';
export type MealTimingVerdict = 'CORRECT_TIMING' | 'SUBOPTIMAL_TIMING';

export interface MedicineDosageVerificationItem {
  id: string;
  medicineName: string;
  prescribedDosage: string; // e.g. "500mg", "1 Capsule (500mg)"
  prescribedSchedule: string; // e.g. "After Food · 08:00 AM, 01:00 PM, 08:00 PM"
  mealTiming: 'BEFORE_FOOD' | 'AFTER_FOOD';
  durationDays: number;
  
  // Medicine Appropriateness Verification
  isMedicineCorrect: boolean;
  medicineVerdict: MedicineIndicationVerdict;
  therapeuticClass: string; // e.g. "Broad-spectrum Beta-lactam Antibiotic"
  indicationExplanation: string; // Clinical justification
  
  // Dosage Correctness & Safety Window Verification
  dosageVerdict: DosageVerdict;
  standardTherapeuticRange: string; // e.g. "250mg - 500mg per dose (Max 2,000mg/day)"
  prescribedDailyIntake: string; // e.g. "1,500mg/day"
  dosageSafetyExplanation: string;
  dosagePercentageOfMax: number; // e.g. 75 for visual progress bar
  
  // Administration Timing & Meal Schedule
  timingVerdict: MealTimingVerdict;
  timingExplanation: string; // Clinical reason for meal timing
  
  severity: 'NORMAL' | 'WARNING' | 'CRITICAL';
  clinicalPrecautions: string[];
  
  // Physical Medicine Cross-Check (Optional Camera/Upload scan of medicine box/strip)
  scannedMedicineName?: string;
  scannedDosage?: string;
  physicalMatchStatus?: 'MATCH' | 'DOSAGE_MISMATCH' | 'MEDICINE_MISMATCH' | 'NOT_SCANNED';
  physicalMatchNote?: string;
}

export interface PrescriptionClinicalVerificationReport {
  id: string;
  consultationId?: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  doctorName: string;
  diagnosis: string;
  date: string;
  timestamp: string;
  
  overallSafetyStatus: 'VERIFIED_CORRECT' | 'DOSAGE_WARNING' | 'INAPPROPRIATE_MEDICINE' | 'CRITICAL_REVIEW_NEEDED';
  overallScore: number; // 0-100 score
  summary: string;
  verifiedMedicinesCount: number;
  flaggedIssuesCount: number;
  
  items: MedicineDosageVerificationItem[];
  drugInteractionsCheck: {
    status: 'NO_INTERACTIONS' | 'MODERATE_INTERACTION' | 'SEVERE_INTERACTION';
    summary: string;
    details: string;
  };
  patientSafetyAdvisory: string;
  scannedImageUrl?: string;
}

// Backward-compatible alias
export type PrescriptionAuditReport = PrescriptionClinicalVerificationReport;

