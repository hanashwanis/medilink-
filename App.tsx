import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Stethoscope, 
  Activity,
  ArrowRight,
  Sun,
  Moon
} from 'lucide-react';
import { MigrantPortal } from './components/MigrantPortal';
import { DoctorPortal } from './components/DoctorPortal';
import { GovernmentPortal } from './components/GovernmentPortal';
import { Theme, UserRole, CitizenProfile } from './types';
import { Logo } from './components/Logo';

const App: React.FC = () => {
  const [activePortal, setActivePortal] = useState<UserRole | null>(null);
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    // 1. Theme sync
    const savedTheme = localStorage.getItem('theme') as Theme;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }

    // 2. Initialize default Demo Citizen account
    const citizens: CitizenProfile[] = JSON.parse(localStorage.getItem('mock_migrants') || '[]');
    const demoExists = citizens.some(c => c.id === 'MED-123456');
    
    if (!demoExists) {
      const demoCitizen: CitizenProfile = {
        id: 'MED-123456',
        name: 'Rajesh Kumar',
        age: 32,
        nativeState: 'Bihar',
        nativeCity: 'Patna',
        residingCity: 'Chennai',
        exactAddress: 'Apollo Hospital Rd, Thousand Lights West, Chennai 600006',
        latitude: 13.06042,
        longitude: 80.24958,
        aadharNo: '1234-5678-9012',
        dob: '1992-05-15',
        contactNumber: '9876543210',
        mobileNumber: '9876543210',
        emergencyMobileNumber: '9123456789',
        bloodGroup: 'O+',
        medicalReports: [],
        username: 'rajesh',
        password: 'password123',
        voiceNote: ''
      };
      localStorage.setItem('mock_migrants', JSON.stringify([...citizens, demoCitizen]));
    }

    // 3. Ensure Doctor mock exists
    const doctors = JSON.parse(localStorage.getItem('mock_doctors') || '[]');
    if (!doctors.some((d: any) => d.username === 'doc_demo')) {
      const demoDoctor = {
        id: 'DOC-999',
        name: 'Dr. Sarah Wilson',
        username: 'doc_demo',
        password: 'password123',
        specialization: 'General Physician & Critical Care',
        patientsTreated: 128,
        contactNumber: '9840123456',
        address: 'National Health Hub, Chennai'
      };
      localStorage.setItem('mock_doctors', JSON.stringify([...doctors, demoDoctor]));
    }

    // 4. Ensure sample Consultation with structured prescription exists for demo citizen
    const existingConsults = JSON.parse(localStorage.getItem('mock_consultations') || '[]');
    if (!existingConsults.some((c: any) => c.patientId === 'MED-123456')) {
      const todayStr = new Date().toISOString().split('T')[0];
      const sampleConsultation = {
        id: 'CON-882190',
        doctorId: 'DOC-999',
        doctorName: 'Dr. Sarah Wilson',
        patientId: 'MED-123456',
        patientName: 'Rajesh Kumar',
        patientAge: 32,
        date: todayStr,
        diagnosis: 'Acute Upper Respiratory Infection & Bronchospasm',
        causeOfIllness: 'Seasonal viral exposure with secondary bronchial inflammation. SpO2 98%, chest clear bilaterally with slight wheeze.',
        prescription: 'Hydration therapy: 2.5L warm water daily. Steam inhalation twice daily. Avoid cold food items and dust exposure. Follow up in 5 days if fever persists.',
        structuredMedicines: [
          {
            id: 'sm-101',
            medicineName: 'Amoxicillin 500mg',
            quantity: '1 Capsule',
            mealTiming: 'AFTER_FOOD',
            timeOfDay: ['MORNING', 'AFTERNOON', 'NIGHT'],
            exactTime: '08:00',
            amPm: 'AM',
            durationDays: 5,
            instructions: 'Take after meals with warm water'
          },
          {
            id: 'sm-102',
            medicineName: 'Paracetamol 650mg',
            quantity: '1 Tablet',
            mealTiming: 'AFTER_FOOD',
            timeOfDay: ['AFTERNOON', 'NIGHT'],
            exactTime: '13:00',
            amPm: 'PM',
            durationDays: 3,
            instructions: 'Take after food for fever or headache'
          },
          {
            id: 'sm-103',
            medicineName: 'Pantoprazole 40mg',
            quantity: '1 Tablet',
            mealTiming: 'BEFORE_FOOD',
            timeOfDay: ['MORNING'],
            exactTime: '07:30',
            amPm: 'AM',
            durationDays: 5,
            instructions: 'Take 30 minutes before breakfast'
          }
        ]
      };
      localStorage.setItem('mock_consultations', JSON.stringify([sampleConsultation, ...existingConsults]));
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const handleLogout = () => {
    setActivePortal(null);
  };

  if (activePortal === 'MIGRANT') {
    return <MigrantPortal theme={theme} toggleTheme={toggleTheme} onLogout={handleLogout} />;
  }

  if (activePortal === 'DOCTOR') {
    return <DoctorPortal theme={theme} toggleTheme={toggleTheme} onLogout={handleLogout} />;
  }

  if (activePortal === 'GOVERNMENT') {
    return <GovernmentPortal theme={theme} toggleTheme={toggleTheme} onLogout={handleLogout} />;
  }

  return (
    <div className={`min-h-screen transition-colors duration-150 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* SaaS Top Bar Contract: 3 Zones */}
      <header className={`sticky top-0 z-50 border-b backdrop-blur-md ${theme === 'dark' ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-white/95'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single brand wordmark */}
          <Logo size="sm" showTagline={false} />

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button 
              onClick={() => setActivePortal('MIGRANT')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Citizen Portal
            </button>
            <button 
              onClick={() => setActivePortal('DOCTOR')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Doctor Workstation
            </button>
            <button 
              onClick={() => setActivePortal('GOVERNMENT')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Public Health Authority
            </button>
          </nav>

          {/* Zone 3: Theme toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              title={`Toggle ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        {/* STREAMLINED HEADLINE */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            MedCare<span className="text-teal-600 dark:text-teal-400">360</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Unified digital healthcare platform connecting citizens, doctors, and public health authorities.
          </p>
        </div>

        {/* 3 CORE ACCESS PORTAL CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 1. CITIZEN PORTAL */}
          <div
            onClick={() => setActivePortal('MIGRANT')}
            className={`p-6 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
              theme === 'dark' 
                ? 'border-slate-800 bg-slate-900/60 hover:border-teal-500 hover:bg-slate-900' 
                : 'border-slate-200 bg-white hover:border-teal-500 hover:shadow-md'
            }`}
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800/60 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                <Users className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">Citizen Portal</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Access your portable Health ID QR, record multilingual symptoms, manage medicine schedules, and send SOS distress alerts.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs font-semibold text-teal-600 dark:text-teal-400">
              <span>Open Citizen Portal</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* 2. DOCTOR WORKSTATION */}
          <div
            onClick={() => setActivePortal('DOCTOR')}
            className={`p-6 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
              theme === 'dark' 
                ? 'border-slate-800 bg-slate-900/60 hover:border-teal-500 hover:bg-slate-900' 
                : 'border-slate-200 bg-white hover:border-teal-500 hover:shadow-md'
            }`}
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-800/60 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                <Stethoscope className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">Doctor Workstation</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Scan patient QR codes, review translated symptoms, inspect lab documents, issue e-prescriptions, and respond to SOS emergencies.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs font-semibold text-teal-600 dark:text-teal-400">
              <span>Open Workstation</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* 3. GOVERNMENT PORTAL */}
          <div
            onClick={() => setActivePortal('GOVERNMENT')}
            className={`p-6 rounded-2xl border transition-all cursor-pointer group flex flex-col justify-between ${
              theme === 'dark' 
                ? 'border-slate-800 bg-slate-900/60 hover:border-teal-500 hover:bg-slate-900' 
                : 'border-slate-200 bg-white hover:border-teal-500 hover:shadow-md'
            }`}
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                <Activity className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2">Public Health Authority</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Monitor real-time disease outbreak clusters, track national citizen registrations, and manage emergency incident broadcasts.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs font-semibold text-teal-600 dark:text-teal-400">
              <span>Open Surveillance</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className={`border-t py-6 px-4 sm:px-6 ${theme === 'dark' ? 'border-slate-800 bg-slate-950 text-slate-500' : 'border-slate-200 bg-white text-slate-500'}`}>
        <div className="max-w-5xl mx-auto flex items-center justify-between text-xs">
          <p>© MedCare360 · Universal Healthcare Network</p>
          <p className="text-[11px] text-slate-400">Encrypted Digital Health Platform</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
