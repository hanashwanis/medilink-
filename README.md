# MedCare360

**MedCare360** is a unified, voice-first digital healthcare platform built to connect citizens (especially inter-state migrant workers), doctors, and public health authorities across India. It bridges regional language barriers with AI-powered multilingual symptom translation, portable QR-based health records, structured e-prescriptions, automated medication alarms, clinical dosage verification, and real-time SOS & disease surveillance.

---

## Key Features

### 1. Citizen Portal
- **Digital Health ID & Universal QR Code:** Register or sign in to get a portable Health ID (e.g., `MED-123456`) with a scannable QR code for instant clinic access, plus browser GPS location pinning (`latitude` / `longitude`).
- **Voice-First Multilingual Symptom Recording:** Record symptoms by voice (or typed text) in Indian languages such as Hindi, Tamil, Bengali, Telugu, Marathi, Gujarati, Kannada, and Malayalam. Server-side Gemini AI detects the language and translates it directly into clinical English for attending doctors.
- **Separate Clinical Prescription & Structured Medicine View:** Displays doctor examination notes/lifestyle advice separately from discrete prescribed medicines (medicine name, quantity, `Before Food` / `After Food`, `Morning` / `Afternoon` / `Evening` / `Night`, exact `AM` / `PM` time, and course duration).
- **One-Tap Medication Scheduling & Audio Alarms:** Click **Schedule to My Alarms** on any consultation to auto-populate daily schedules. Rings Web Audio API chimes and shows active dose alerts; unacknowledged doses are flagged as **Medicine Missed** and delayed intakes can be marked **Medicine Consumed**, with tablet inventory and dose history logs.
- **Dosage & Medicine Verifier:** Audits the doctor's prescription against clinical pharmacology standards—checking medicine-to-diagnosis appropriateness, single/daily dosage safety margins (flagging safe, overdose risk, or subtherapeutic doses), meal timing rationale, and drug-to-drug interactions. Includes an optional camera/image upload scanner to verify physical medicine strips/boxes and interactive test simulation modes.
- **Encrypted Lab Reports & Emergency SOS:** Upload/preview medical records (images/PDFs) and trigger an **SOS Emergency Signal** that broadcasts location, blood group, and emergency contacts to doctors and health authorities.

### 2. Doctor Workstation
- **Patient Lookup & Camera QR Scanner:** Search patients by Health ID, Aadhaar, or mobile number, or scan a citizen's Universal Patient QR code via camera (`html5-qrcode`).
- **Clinical Intake Review:** View patient demographics, translated voice symptom notes in medical English, and attached lab documents.
- **Consultation & Structured Medicine Timing Allocator:** Issue consultations with diagnosis, etiology/vitals notes, separate general clinical advice, and a structured medicine builder (medicine name, quantity, `Before Food` / `After Food`, parts of day, exact clock time with `AM`/`PM` toggle, and duration in days).
- **Real-Time SOS Dispatch Panel:** Receive active patient SOS alerts with one-click record lookup and resolution.

### 3. Public Health Authority Portal
- **KPI Surveillance Strip:** Live counts of registered citizens, active outbreak clusters, verified practitioners, and active SOS signals.
- **Outbreak Surveillance:** Monitor city/locality epidemiological clusters (`Critical Outbreak`, `Warning`, `Monitoring`) with confirmed case counts.
- **Citizen Registry & Medical Officers:** Search and filter registered citizens by state and view accredited doctors.
- **SOS Distress Broadcasts:** Real-time emergency alert registry.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide React, `qrcode.react`, `html5-qrcode`, Recharts
- **Backend:** Node.js, Express 5 (`server.ts` serving API routes + Vite middleware in dev / static `dist` in production)
- **AI & Data:** `@google/genai` (Gemini audio/text translation & clinical prescription verification), `@supabase/supabase-js` (medication & dose log sync with `localStorage` fallback)

---

## Getting Started

### Prerequisites
- Node.js 20+
- A Gemini API key (`GEMINI_API_KEY`) for live audio/text translation and AI prescription verification

### Environment Variables
Create a `.env` file based on `.env.example`:

```env
GEMINI_API_KEY=your_gemini_api_key

# Optional Supabase Credentials
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
# 1. Install dependencies
npm install

# 2. Start development server (runs Express + Vite on http://localhost:3000)
npm run dev

# 3. Build for production
npm run build

# 4. Start production server
npm start

├── App.tsx                        # Landing view, theme toggle, demo seeding & portal routing
├── server.ts                      # Express server, Gemini AI & Supabase API proxies
├── geminiService.ts               # Client helpers for translation & dosage verification
├── supabase.ts                    # Supabase client, schema SQL & medication/dose persistence
├── types.ts                       # Shared TypeScript interfaces
├── components/
│   ├── MigrantPortal.tsx          # Citizen Portal (QR, voice symptoms, prescriptions, SOS)
│   ├── DoctorPortal.tsx           # Doctor Workstation (QR scan, structured Rx allocator, SOS)
│   ├── GovernmentPortal.tsx       # Public Health Authority surveillance dashboard
│   ├── MedicationReminder.tsx     # Daily schedule, Web Audio alarms, missed/consumed tracking
│   ├── PrescriptionAudit.tsx      # Clinical Dosage & Medicine Verifier + strip camera scanner
│   ├── SharedUI.tsx               # Shared portal layout, AES-256 vault toggle & file previewer
│   ├── Logo.tsx                   # Brand wordmark
│   └── SupabaseStatusBadge.tsx    # Database connection indicator
└── .env.example                   # Environment variable template
