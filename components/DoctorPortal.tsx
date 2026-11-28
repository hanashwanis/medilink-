import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Scan, 
  User, 
  FileEdit, 
  Send, 
  CheckCircle2, 
  AlertCircle,
  Activity,
  Stethoscope,
  FileIcon,
  Eye,
  QrCode,
  X,
  Camera,
  MapPin,
  Clock,
  ShieldAlert,
  BellRing,
  Pill,
  Sparkles,
  Phone,
  Plus,
  Trash2,
  Calendar,
  Utensils,
  Sun,
  Sunset,
  Moon
} from 'lucide-react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { PortalLayout, SafeDocumentPreviewer } from './SharedUI';
import { Theme, CitizenProfile, Consultation, DoctorProfile, EmergencySOSAlert, StructuredPrescriptionItem } from '../types';
import { Logo } from './Logo';

interface DoctorPortalProps {
  theme: Theme;
  toggleTheme: () => void;
  onLogout: () => void;
}

export const DoctorPortal: React.FC<DoctorPortalProps> = ({ theme, toggleTheme, onLogout }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeView, setActiveView] = useState('main');
  const [currentDoctor, setCurrentDoctor] = useState<DoctorProfile | null>(null);
  const [searchId, setSearchId] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<CitizenProfile | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<string | null>(null);
  
  // Active SOS Emergency Distress Alerts received from Patients
  const [sosAlerts, setSosAlerts] = useState<EmergencySOSAlert[]>([]);
  
  const [consultForm, setConsultForm] = useState<Partial<Consultation>>({
    date: new Date().toISOString().split('T')[0]
  });

  // Dedicated structured medicine builder state
  const [structuredMeds, setStructuredMeds] = useState<StructuredPrescriptionItem[]>([
    {
      id: 'med-item-1',
      medicineName: 'Paracetamol 650mg',
      quantity: '1 Tablet',
      mealTiming: 'AFTER_FOOD',
      timeOfDay: ['MORNING', 'NIGHT'],
      exactTime: '08:00',
      amPm: 'AM',
      durationDays: 5,
      instructions: 'Take with warm water after meals'
    }
  ]);

  // Form inputs for adding another structured medicine
  const [newMedName, setNewMedName] = useState('');
  const [newMedQty, setNewMedQty] = useState('1 Tablet');
  const [newMealTiming, setNewMealTiming] = useState<'BEFORE_FOOD' | 'AFTER_FOOD'>('AFTER_FOOD');
  const [newTimeOfDay, setNewTimeOfDay] = useState<('MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT')[]>(['MORNING', 'NIGHT']);
  const [newExactTime, setNewExactTime] = useState('08:00');
  const [newDurationDays, setNewDurationDays] = useState(5);
  const [newInstructions, setNewInstructions] = useState('');

  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    // 1. Initialize Doctor profile
    const existingDoctors: DoctorProfile[] = JSON.parse(localStorage.getItem('mock_doctors') || '[]');
    const demoExists = existingDoctors.some(d => d.username === 'doc_demo');
    if (!demoExists) {
      const demoDoctor: DoctorProfile = {
        id: 'DOC-999',
        name: 'Dr. Sarah Wilson',
        username: 'doc_demo',
        password: 'password123',
        specialization: 'General Physician & Critical Care',
        patientsTreated: 128,
        email: 'dr.wilson@medcare360.in',
        contactNumber: '9840123456',
        address: 'National Health Hub, Chennai'
      };
      localStorage.setItem('mock_doctors', JSON.stringify([...existingDoctors, demoDoctor]));
    }

    // 2. Poll for patient SOS alerts
    loadSosAlerts();
    const interval = setInterval(loadSosAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadSosAlerts = () => {
    const alerts: EmergencySOSAlert[] = JSON.parse(localStorage.getItem('medcare360_sos_alerts') || '[]');
    setSosAlerts(alerts.filter(a => a.status === 'ACTIVE'));
  };

  const dismissSosAlert = (id: string) => {
    const alerts: EmergencySOSAlert[] = JSON.parse(localStorage.getItem('medcare360_sos_alerts') || '[]');
    const updated = alerts.map(a => a.id === id ? { ...a, status: 'RESOLVED' as const } : a);
    localStorage.setItem('medcare360_sos_alerts', JSON.stringify(updated));
    setSosAlerts(updated.filter(a => a.status === 'ACTIVE'));
  };

  const handleSearchPatient = (idToSearch?: string) => {
    const targetId = idToSearch || searchId;
    if (!targetId.trim()) return;

    const citizens: CitizenProfile[] = JSON.parse(localStorage.getItem('mock_migrants') || '[]');
    const found = citizens.find(
      c => c.id.toLowerCase() === targetId.toLowerCase().trim() ||
           c.aadharNo === targetId.trim() ||
           c.mobileNumber === targetId.trim() ||
           c.username.toLowerCase() === targetId.toLowerCase().trim()
    );

    if (found) {
      setSelectedPatient(found);
      setConsultForm({
        patientId: found.id,
        patientName: found.name,
        patientAge: found.age,
        date: new Date().toISOString().split('T')[0],
        doctorId: currentDoctor?.id || 'DOC-999',
        doctorName: currentDoctor?.name || 'Dr. Sarah Wilson',
        diagnosis: '',
        causeOfIllness: '',
        prescription: ''
      });
    } else {
      alert("No patient found with ID: " + targetId);
    }
  };

  const startScanner = () => {
    setIsScannerOpen(true);
    setTimeout(() => {
      try {
        const scanner = new Html5QrcodeScanner(
          "qr-reader",
          { 
            fps: 10, 
            qrbox: { width: 250, height: 250 }
          },
          false
        );
        scannerRef.current = scanner;
        scanner.render(
          (decodedText) => {
            scanner.clear();
            setIsScannerOpen(false);
            setSearchId(decodedText);
            handleSearchPatient(decodedText);
          },
          () => {}
        );
      } catch (err) {
        console.error("Camera scanner error:", err);
      }
    }, 200);
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.clear();
      } catch (e) {
        // ignore
      }
      scannerRef.current = null;
    }
    setIsScannerOpen(false);
  };

  // Add structured medicine item to the list
  const handleAddMedicineItem = () => {
    if (!newMedName.trim()) {
      alert("Please enter the medicine name");
      return;
    }

    const hour = parseInt(newExactTime.split(':')[0], 10);
    const calculatedAmPm: 'AM' | 'PM' = hour < 12 ? 'AM' : 'PM';

    const item: StructuredPrescriptionItem = {
      id: `med-${Date.now()}`,
      medicineName: newMedName.trim(),
      quantity: newMedQty.trim() || '1 Tablet',
      mealTiming: newMealTiming,
      timeOfDay: newTimeOfDay.length > 0 ? newTimeOfDay : ['MORNING'],
      exactTime: newExactTime,
      amPm: calculatedAmPm,
      durationDays: newDurationDays,
      instructions: newInstructions.trim() || undefined
    };

    setStructuredMeds([...structuredMeds, item]);
    setNewMedName('');
    setNewInstructions('');
  };

  const handleRemoveMedicineItem = (id: string) => {
    setStructuredMeds(structuredMeds.filter(m => m.id !== id));
  };

  const toggleTimeOfDayOption = (option: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT') => {
    if (newTimeOfDay.includes(option)) {
      if (newTimeOfDay.length > 1) {
        setNewTimeOfDay(newTimeOfDay.filter(t => t !== option));
      }
    } else {
      setNewTimeOfDay([...newTimeOfDay, option]);
      if (option === 'MORNING') setNewExactTime('08:00');
      else if (option === 'AFTERNOON') setNewExactTime('13:00');
      else if (option === 'EVENING') setNewExactTime('18:00');
      else if (option === 'NIGHT') setNewExactTime('21:00');
    }
  };

  const handlePrescribeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;

    const consultationId = `CON-${Date.now().toString().slice(-6)}`;

    // Build human-readable prescription note if not typed
    let prescriptionText = consultForm.prescription?.trim() || '';
    if (structuredMeds.length > 0) {
      const summaryList = structuredMeds.map((m, idx) => {
        return `${idx + 1}. ${m.medicineName} - ${m.quantity} [${m.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food'}] at ${m.exactTime} (${m.amPm}) for ${m.durationDays} days (${m.timeOfDay.join(', ')})`;
      }).join('\n');

      if (!prescriptionText) {
        prescriptionText = summaryList;
      }
    }

    const newConsultation: Consultation = {
      id: consultationId,
      doctorId: currentDoctor?.id || 'DOC-999',
      doctorName: currentDoctor?.name || 'Dr. Sarah Wilson',
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      patientAge: selectedPatient.age,
      date: consultForm.date || new Date().toISOString().split('T')[0],
      diagnosis: consultForm.diagnosis || 'Clinical Checkup',
      causeOfIllness: consultForm.causeOfIllness || '',
      prescription: prescriptionText,
      structuredMedicines: structuredMeds
    };

    const existingConsults = JSON.parse(localStorage.getItem('mock_consultations') || '[]');
    localStorage.setItem('mock_consultations', JSON.stringify([newConsultation, ...existingConsults]));

    // Update doctor's treated count
    const doctors: DoctorProfile[] = JSON.parse(localStorage.getItem('mock_doctors') || '[]');
    const docIdx = doctors.findIndex(d => d.id === currentDoctor?.id);
    if (docIdx !== -1) {
      doctors[docIdx].patientsTreated = (doctors[docIdx].patientsTreated || 0) + 1;
      localStorage.setItem('mock_doctors', JSON.stringify(doctors));
      if (currentDoctor) {
        setCurrentDoctor({ ...currentDoctor, patientsTreated: doctors[docIdx].patientsTreated });
      }
    }

    alert(`Consultation and Structured Medication Schedule saved for ${selectedPatient.name}!\n\nThe prescription and dosage schedule are now available in the citizen's portal for one-click scheduling.`);
    
    setConsultForm({
      date: new Date().toISOString().split('T')[0],
      diagnosis: '',
      causeOfIllness: '',
      prescription: ''
    });
    setStructuredMeds([]);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const username = (e.currentTarget as any).username?.value?.trim();
    const password = (e.currentTarget as any).password?.value?.trim();

    const doctors: DoctorProfile[] = JSON.parse(localStorage.getItem('mock_doctors') || '[]');
    const found = doctors.find(
      d => (d.username.toLowerCase() === username.toLowerCase() || d.id === username) &&
           (!d.password || d.password === password)
    );

    if (found) {
      setCurrentDoctor(found);
      setIsLoggedIn(true);
    } else {
      alert("Invalid Doctor credentials. Use 'doc_demo' / 'password123' for demo access.");
    }
  };

  if (!isLoggedIn) {
    return (
      <div className={`min-h-screen transition-colors duration-150 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
        <header className={`sticky top-0 z-40 border-b backdrop-blur-md ${theme === 'dark' ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-white/95'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={onLogout} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300">
                <X className="w-5 h-5" />
              </button>
              <Logo size="sm" showTagline={false} />
            </div>
            <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">Clinical Verification Portal</span>
          </div>
        </header>

        <div className="max-w-md mx-auto px-4 py-16">
          <div className={`p-6 sm:p-8 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'}`}>
            <div className="mb-6">
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">Clinical Station Sign-in</span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">Practitioner Access</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Lookup patients, review translated symptoms, and generate e-prescriptions with structured timings</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Doctor ID / Username</label>
                <input
                  name="username"
                  type="text"
                  required
                  defaultValue="doc_demo"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
                <input
                  name="password"
                  type="password"
                  required
                  defaultValue="password123"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition"
              >
                Access Clinical Workstation
              </button>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-slate-500">
                  Demo Credentials: <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold">doc_demo</span> / <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold">password123</span>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <PortalLayout
      title="Clinical Workstation"
      portalType="DOCTOR"
      theme={theme}
      toggleTheme={toggleTheme}
      onLogout={() => {
        setIsLoggedIn(false);
        setCurrentDoctor(null);
      }}
      activeView={activeView}
      setActiveView={setActiveView}
      userName={currentDoctor?.name}
    >
      {/* REALTIME PATIENT SOS ALERTS DISPATCH PANEL */}
      {sosAlerts.length > 0 && (
        <div className="mb-6 space-y-2">
          {sosAlerts.map(alert => (
            <div 
              key={alert.id}
              className="p-4 rounded-xl border border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in"
            >
              <div className="flex items-start gap-3">
                <BellRing className="w-5 h-5 text-red-600 shrink-0 mt-0.5 animate-bounce" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs uppercase tracking-wider text-red-700 dark:text-red-400">
                      Emergency Patient SOS Signal
                    </span>
                    <span className="font-mono text-[11px] bg-red-200 dark:bg-red-900/60 text-red-800 dark:text-red-200 px-1.5 py-0.5 rounded">
                      {alert.bloodGroup}
                    </span>
                  </div>
                  <p className="text-xs font-semibold mt-0.5">
                    {alert.patientName} ({alert.patientId}) triggered emergency signal at {alert.location}
                  </p>
                  <p className="text-[11px] text-red-700 dark:text-red-300 font-mono mt-0.5">
                    Contact: {alert.patientPhone} · SOS Line: {alert.emergencyPhone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleSearchPatient(alert.patientId)}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition"
                >
                  Open Record
                </button>
                <button
                  onClick={() => dismissSosAlert(alert.id)}
                  className="px-3 py-1.5 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-lg text-xs font-semibold transition"
                >
                  Acknowledge
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SEARCH / SCAN PATIENT HEADER */}
      <div className={`p-6 rounded-2xl border mb-6 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Patient Record Retrieval</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Search by Universal Health ID or scan digital barcode</p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Health ID (e.g. MED-123456)"
                value={searchId}
                onChange={e => setSearchId(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearchPatient()}
                className="w-56 sm:w-64 pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
            </div>

            <button
              onClick={() => handleSearchPatient()}
              className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold transition"
            >
              Lookup
            </button>

            <button
              onClick={startScanner}
              className="px-3 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
            >
              <Scan className="w-3.5 h-3.5 text-teal-600" />
              <span className="hidden sm:inline">Camera QR</span>
            </button>
          </div>
        </div>
      </div>

      {/* QR SCANNER MODAL */}
      {isScannerOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-5 ${theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-teal-600" />
                <h4 className="font-bold text-sm">Scan Citizen QR Code</h4>
              </div>
              <button onClick={stopScanner} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="qr-reader" className="w-full rounded-xl overflow-hidden min-h-[260px] bg-black flex items-center justify-center"></div>

            <p className="text-center text-xs text-slate-500 mt-3">
              Align the patient's MedCare360 QR badge within camera view
            </p>
          </div>
        </div>
      )}

      {/* SELECTED PATIENT INTERFACE */}
      {selectedPatient ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* PATIENT DETAILS & SYMPTOMS COLUMN */}
          <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
            <div className="flex items-start justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">{selectedPatient.name}</h3>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {selectedPatient.id}
                </span>
              </div>
              <span className="px-2 py-0.5 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-bold text-xs rounded border border-red-200 dark:border-red-800/60">
                {selectedPatient.bloodGroup}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Age:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">{selectedPatient.age} yrs</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Contact:</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{selectedPatient.contactNumber || selectedPatient.mobileNumber}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Location:</span>
                <span className="text-slate-800 dark:text-slate-200">{selectedPatient.residingCity}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Emergency Phone:</span>
                <span className="font-mono text-red-600 dark:text-red-400 font-semibold">{selectedPatient.emergencyMobileNumber}</span>
              </div>
            </div>

            {/* TRANSLATED SYMPTOMS HIGHLIGHT */}
            <div className="p-3.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60 space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Direct Symptom Translation (Audio/Text)
              </span>
              <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                {selectedPatient.voiceNote ? `"${selectedPatient.voiceNote}"` : "No voice symptom note recorded by patient for this session."}
              </p>
            </div>

            {/* ATTACHED LAB REPORTS */}
            {selectedPatient.medicalReports && selectedPatient.medicalReports.length > 0 && (
              <div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2">
                  Uploaded Patient Records ({selectedPatient.medicalReports.length})
                </span>
                <div className="space-y-1.5">
                  {selectedPatient.medicalReports.map((report, idx) => (
                    <button
                      key={idx}
                      onClick={() => setPreviewFile(report)}
                      className="w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 hover:border-teal-500 flex items-center justify-between transition"
                    >
                      <span className="truncate">Document #{idx + 1}</span>
                      <Eye className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* PRESCRIPTION / CONSULTATION FORM WITH STRUCTURED MEDICINE BUILDER */}
          <div className={`lg:col-span-2 p-6 rounded-2xl border space-y-5 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Record Clinical Consultation</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Issue diagnosis notes and schedule structured medication intervals</p>
            </div>

            <form onSubmit={handlePrescribeSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Diagnosis / Clinical Impression</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acute Bronchitis, Essential Hypertension"
                    value={consultForm.diagnosis || ''}
                    onChange={e => setConsultForm({ ...consultForm, diagnosis: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date of Consultation</label>
                  <input
                    type="date"
                    required
                    value={consultForm.date || ''}
                    onChange={e => setConsultForm({ ...consultForm, date: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500 tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Etiology & Examination Findings</label>
                <textarea
                  rows={2}
                  placeholder="Clinical notes, vitals (BP, SpO2), underlying triggers, physical examination observations..."
                  value={consultForm.causeOfIllness || ''}
                  onChange={e => setConsultForm({ ...consultForm, causeOfIllness: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              {/* SEPARATE CLINICAL PRESCRIPTION SECTION */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  General Clinical Prescription & Advice (Separate Notes)
                </label>
                <textarea
                  rows={2}
                  placeholder="Doctor's general clinical instructions, lifestyle advice, diet restrictions, follow-up dates..."
                  value={consultForm.prescription || ''}
                  onChange={e => setConsultForm({ ...consultForm, prescription: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              {/* STRUCTURED MEDICINE & TIMINGS BUILDER */}
              <div className="p-4 rounded-xl border border-teal-200 dark:border-teal-900/60 bg-teal-50/30 dark:bg-teal-950/20 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-teal-200/60 dark:border-teal-900/40">
                  <div className="flex items-center gap-2">
                    <Pill className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                      Structured Medicine Timing & Dosage Allocator
                    </h4>
                  </div>
                  <span className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">
                    Auto-schedules alarms for citizen
                  </span>
                </div>

                {/* ADD MEDICINE INPUT GRID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Medicine Name</label>
                    <input 
                      type="text"
                      placeholder="e.g. Amoxicillin 500mg, Metformin"
                      value={newMedName}
                      onChange={e => setNewMedName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Quantity</label>
                    <input 
                      type="text"
                      placeholder="e.g. 1 Tablet, 5ml"
                      value={newMedQty}
                      onChange={e => setNewMedQty(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Food Timing</label>
                    <select
                      value={newMealTiming}
                      onChange={e => setNewMealTiming(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value="AFTER_FOOD">After Food</option>
                      <option value="BEFORE_FOOD">Before Food</option>
                    </select>
                  </div>
                </div>

                {/* TIME INTERVALS & EXACT CLOCK */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Day Schedule (Parts of Day)</label>
                    <div className="flex flex-wrap gap-1">
                      {(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT'] as const).map(period => (
                        <button
                          key={period}
                          type="button"
                          onClick={() => toggleTimeOfDayOption(period)}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border transition ${
                            newTimeOfDay.includes(period)
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                          }`}
                        >
                          {period}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Alarm Timing (Clock & AM/PM)</label>
                    <div className="flex items-center gap-1.5">
                      <input 
                        type="time"
                        value={newExactTime}
                        onChange={e => setNewExactTime(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono w-full"
                      />
                      <div className="flex border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const [h, m] = newExactTime.split(':').map(Number);
                            const newH = h >= 12 ? Math.max(0, h - 12) : h;
                            setNewExactTime(`${String(newH).padStart(2, '0')}:${String(m || '00').padStart(2, '0')}`);
                          }}
                          className={`px-2 py-1 text-[10px] font-bold transition ${
                            parseInt(newExactTime.split(':')[0], 10) < 12 
                              ? 'bg-teal-600 text-white' 
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          AM
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const [h, m] = newExactTime.split(':').map(Number);
                            const newH = h < 12 ? (h + 12) : h;
                            setNewExactTime(`${String(newH).padStart(2, '0')}:${String(m || '00').padStart(2, '0')}`);
                          }}
                          className={`px-2 py-1 text-[10px] font-bold transition ${
                            parseInt(newExactTime.split(':')[0], 10) >= 12 
                              ? 'bg-teal-600 text-white' 
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          PM
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Duration (Days)</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number"
                        min="1"
                        max="90"
                        value={newDurationDays}
                        onChange={e => setNewDurationDays(Number(e.target.value))}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white w-20 tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={handleAddMedicineItem}
                        className="flex-1 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Dose</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* ALLOCATED MEDICINES TABLE */}
                {structuredMeds.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider block mb-1.5">
                      Prescribed Schedule List ({structuredMeds.length})
                    </span>
                    <div className="space-y-1.5">
                      {structuredMeds.map((med, idx) => (
                        <div 
                          key={med.id}
                          className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white truncate">{med.medicineName}</span>
                              <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-mono">
                                {med.quantity}
                              </span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                med.mealTiming === 'BEFORE_FOOD' 
                                  ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300' 
                                  : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              }`}>
                                {med.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food'}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                              <span>Timing: <strong className="font-mono text-slate-700 dark:text-slate-300">{med.exactTime} {med.amPm}</strong></span>
                              <span>·</span>
                              <span>Schedule: {med.timeOfDay.join(', ')}</span>
                              <span>·</span>
                              <span>Duration: {med.durationDays} days</span>
                            </div>
                          </div>

                          <button 
                            type="button" 
                            onClick={() => handleRemoveMedicineItem(med.id)}
                            className="p-1 text-slate-400 hover:text-red-500 transition"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Clear Selection
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Sign & Save e-Prescription with Schedule</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* EMPTY STATE FOR CLINICAL WORKSTATION */
        <div className={`p-12 rounded-2xl border text-center ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <Stethoscope className="w-12 h-12 mx-auto mb-3 text-teal-600 dark:text-teal-400 opacity-80" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Ready for Patient Examination</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 mb-5">
            Search for an existing citizen health ID (e.g. <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold">MED-123456</span>) or tap "Camera QR" to scan the patient's card.
          </p>
          <button
            onClick={() => handleSearchPatient('MED-123456')}
            className="px-4 py-2 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded-lg text-xs font-semibold transition hover:bg-teal-100"
          >
            Load Demo Patient Record (Rajesh Kumar)
          </button>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewFile && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 max-h-[90vh] flex flex-col ${theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
              <h4 className="font-bold text-sm">Patient Lab Document</h4>
              <button onClick={() => setPreviewFile(null)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto py-4">
              <SafeDocumentPreviewer
                url={previewFile}
                title="Clinical Document"
                fileName="Patient_Record.pdf"
              />
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
};
