import React, { useState, useRef, useEffect } from 'react';
import { 
  UserPlus, 
  LogIn, 
  Mic, 
  Square, 
  QrCode, 
  FileText, 
  Upload, 
  CheckCircle2, 
  Copy, 
  FileIcon, 
  X, 
  Eye, 
  Trash2, 
  AlertTriangle, 
  ShieldAlert, 
  BellRing, 
  Type, 
  Send, 
  Languages, 
  Loader2, 
  Pill,
  MapPin,
  Clock,
  Check,
  Activity,
  Heart,
  User,
  ShieldCheck,
  PhoneCall,
  Search,
  Calendar,
  Camera
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PortalLayout, SafeDocumentPreviewer } from './SharedUI';
import { Theme, CitizenProfile, Consultation, EmergencySOSAlert, Medication, StructuredPrescriptionItem } from '../types';
import { translateAudioToEnglish, translateTextToEnglish } from '../geminiService';
import { Logo } from './Logo';
import { MedicationReminder } from './MedicationReminder';
import { PrescriptionAudit } from './PrescriptionAudit';
import { saveMedicationToSupabase } from '../supabase';

interface CitizenPortalProps {
  theme: Theme;
  toggleTheme: () => void;
  onLogout: () => void;
}

export const MigrantPortal: React.FC<CitizenPortalProps> = ({ theme, toggleTheme, onLogout }) => {
  const [activeView, setActiveView] = useState('landing');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<CitizenProfile | null>(null);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [sosActive, setSosActive] = useState(false);
  const [sosDoctorBroadcast, setSosDoctorBroadcast] = useState(false);
  const [previewReportModal, setPreviewReportModal] = useState<{ url: string; title: string; fileName: string } | null>(null);
  
  // Registration and edit state
  const [regForm, setRegForm] = useState<Partial<CitizenProfile>>({});
  const [isRecording, setIsRecording] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [tempAddress, setTempAddress] = useState('');

  // Symptom submission state
  const [inputMode, setInputMode] = useState<'voice' | 'text'>('voice');
  const [textSymptom, setTextSymptom] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Audio recording refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecognitionRef = useRef<any>(null);
  const speechTranscriptRef = useRef<string>('');

  // Active tab within citizen portal
  const [activeTab, setActiveTab] = useState<'overview' | 'symptoms' | 'prescriptions' | 'audit' | 'records' | 'medications'>('overview');
  const [auditTargetConsultId, setAuditTargetConsultId] = useState<string>('');

  useEffect(() => {
    if (user) {
      setTempAddress(user.exactAddress || '');
      loadConsultations(user.id);
    }
  }, [user]);

  const loadConsultations = (patientId: string) => {
    const allConsults = JSON.parse(localStorage.getItem('mock_consultations') || '[]');
    const userConsults = allConsults.filter((c: Consultation) => c.patientId === patientId);
    setConsultations(userConsults);
  };

  const [scheduledConsultationIds, setScheduledConsultationIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('medcare_scheduled_consults');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [scheduleSuccessModal, setScheduleSuccessModal] = useState<{
    consultationId: string;
    doctorName: string;
    medicines: { name: string; times: string[]; quantity: string; meal: string }[];
  } | null>(null);

  const isConsultationScheduled = (id: string) => scheduledConsultationIds.includes(id);

  const handleSchedulePrescription = (c: Consultation) => {
    if (!user) return;

    const currentMeds: Medication[] = JSON.parse(localStorage.getItem(`meds_${user.id}`) || '[]');
    const todayStr = new Date().toISOString().split('T')[0];

    const newMedsToAdd: Medication[] = [];

    if (c.structuredMedicines && c.structuredMedicines.length > 0) {
      c.structuredMedicines.forEach((sm, idx) => {
        const timesSet = new Set<string>();

        // Map time of day to realistic standard clock times
        if (sm.timeOfDay && sm.timeOfDay.length > 0) {
          sm.timeOfDay.forEach(period => {
            if (period === 'MORNING') timesSet.add('08:00');
            else if (period === 'AFTERNOON') timesSet.add('13:00');
            else if (period === 'EVENING') timesSet.add('18:00');
            else if (period === 'NIGHT') timesSet.add('21:00');
          });
        }

        // Include doctor's exact clock time
        if (sm.exactTime) {
          timesSet.add(sm.exactTime);
        }

        if (timesSet.size === 0) {
          timesSet.add('09:00');
        }

        const scheduledTimes = Array.from(timesSet).sort();
        const durationDays = sm.durationDays || 5;
        const endDateObj = new Date();
        endDateObj.setDate(endDateObj.getDate() + durationDays);
        const endDateStr = endDateObj.toISOString().split('T')[0];
        const totalTablets = durationDays * scheduledTimes.length;

        const colors = ['teal', 'blue', 'purple', 'emerald', 'amber', 'rose'];
        const color = colors[idx % colors.length];

        const medObj: Medication = {
          id: `MED-RX-${Date.now()}-${idx}`,
          userId: user.id,
          name: sm.medicineName,
          dosage: sm.quantity,
          instructions: `${sm.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food'}${sm.instructions ? ` · ${sm.instructions}` : ''} (${sm.timeOfDay.join(', ')})`,
          mealTiming: sm.mealTiming,
          timeOfDay: sm.timeOfDay,
          scheduledTimes,
          startDate: todayStr,
          endDate: endDateStr,
          totalTablets,
          remainingTablets: totalTablets,
          refillThreshold: Math.max(2, Math.floor(totalTablets * 0.2)),
          color,
          consultationId: c.id,
          createdAt: new Date().toISOString()
        };

        newMedsToAdd.push(medObj);
      });
    } else {
      // Fallback for general prescription text
      const medObj: Medication = {
        id: `MED-RX-${Date.now()}-0`,
        userId: user.id,
        name: `Prescribed Rx (${c.diagnosis})`,
        dosage: '1 Dose',
        instructions: c.prescription || 'Take as advised by physician',
        mealTiming: 'AFTER_FOOD',
        scheduledTimes: ['08:00', '20:00'],
        startDate: todayStr,
        endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        totalTablets: 10,
        remainingTablets: 10,
        refillThreshold: 2,
        color: 'teal',
        consultationId: c.id,
        createdAt: new Date().toISOString()
      };
      newMedsToAdd.push(medObj);
    }

    // Replace existing meds with matching names to avoid duplicate alarms
    const filteredCurrent = currentMeds.filter(
      cm => !newMedsToAdd.some(nm => nm.name.toLowerCase() === cm.name.toLowerCase())
    );
    const updatedMeds = [...filteredCurrent, ...newMedsToAdd];
    localStorage.setItem(`meds_${user.id}`, JSON.stringify(updatedMeds));

    // Save to Supabase
    for (const nm of newMedsToAdd) {
      saveMedicationToSupabase(nm);
    }

    // Mark consultation as scheduled
    const updatedScheduledIds = Array.from(new Set([...scheduledConsultationIds, c.id]));
    setScheduledConsultationIds(updatedScheduledIds);
    localStorage.setItem('medcare_scheduled_consults', JSON.stringify(updatedScheduledIds));

    // Open success modal
    setScheduleSuccessModal({
      consultationId: c.id,
      doctorName: c.doctorName,
      medicines: newMedsToAdd.map(m => ({
        name: m.name,
        times: m.scheduledTimes,
        quantity: m.dosage,
        meal: m.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food'
      }))
    });
  };

  const handleDetectGPSLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setRegForm(prev => ({
            ...prev,
            latitude,
            longitude,
            exactAddress: prev.exactAddress ? prev.exactAddress : `Geotag: ${latitude.toFixed(5)}° N, ${longitude.toFixed(5)}° E`
          }));
        },
        () => {
          alert("GPS permission unavailable. Please enter address manually.");
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const handleUpdateGPSForUser = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          if (user) {
            const updatedUser = { 
              ...user, 
              latitude, 
              longitude,
              exactAddress: tempAddress || `Geotag: ${latitude.toFixed(5)}° N, ${longitude.toFixed(5)}° E`
            };
            setUser(updatedUser);
            saveUserToStorage(updatedUser);
            setTempAddress(updatedUser.exactAddress);
          }
        },
        () => {
          alert("Location permission denied. Enter detailed address manually.");
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const saveUserToStorage = (updatedUser: CitizenProfile) => {
    const list = JSON.parse(localStorage.getItem('mock_migrants') || '[]');
    const idx = list.findIndex((m: any) => m.id === updatedUser.id);
    if (idx !== -1) {
      list[idx] = updatedUser;
    } else {
      list.push(updatedUser);
    }
    localStorage.setItem('mock_migrants', JSON.stringify(list));
  };

  // SOS Distress Signaling to Family and Doctors
  const handleSOS = () => {
    if (!user) return;
    setSosActive(true);
    setSosDoctorBroadcast(true);

    // Broadcast emergency signal to Doctors and Health Authorities via localStorage
    const existingAlerts: EmergencySOSAlert[] = JSON.parse(localStorage.getItem('medcare360_sos_alerts') || '[]');
    const doctorsList = JSON.parse(localStorage.getItem('mock_doctors') || '[]');
    
    const newAlert: EmergencySOSAlert = {
      id: `SOS-${Date.now().toString().slice(-6)}`,
      patientId: user.id,
      patientName: user.name,
      patientPhone: user.contactNumber || user.mobileNumber,
      emergencyPhone: user.emergencyMobileNumber,
      bloodGroup: user.bloodGroup,
      location: user.exactAddress || `${user.residingCity}, ${user.nativeState}`,
      latitude: user.latitude,
      longitude: user.longitude,
      timestamp: new Date().toISOString(),
      status: 'ACTIVE',
      notifiedDoctorsCount: doctorsList.length > 0 ? doctorsList.length : 1
    };

    localStorage.setItem('medcare360_sos_alerts', JSON.stringify([newAlert, ...existingAlerts]));

    // Sound alert
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(440, ctx.currentTime + 0.2);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.4);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
      }
    } catch (e) {
      // Audio fallback
    }

    setTimeout(() => {
      setSosActive(false);
    }, 10000);
  };

  const copyId = () => {
    if (user?.id) {
      navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Please upload medical documents under 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (user) {
        const updatedReports = [...(user.medicalReports || []), base64];
        const updatedUser = { ...user, medicalReports: updatedReports };
        setUser(updatedUser);
        saveUserToStorage(updatedUser);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeReport = (index: number) => {
    if (!user) return;
    const updatedReports = user.medicalReports.filter((_, i) => i !== index);
    const updatedUser = { ...user, medicalReports: updatedReports };
    setUser(updatedUser);
    saveUserToStorage(updatedUser);
  };

  // Voice recording & Web Speech API fallback
  const startRecording = async () => {
    try {
      setVoiceError(null);
      speechTranscriptRef.current = '';
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      // Realtime SpeechRecognition backup
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'hi-IN'; // Default Indian speech recognition
          recognition.onresult = (e: any) => {
            let transcript = '';
            for (let i = e.resultIndex; i < e.results.length; ++i) {
              transcript += e.results[i][0].transcript;
            }
            if (transcript.trim()) {
              speechTranscriptRef.current = transcript.trim();
            }
          };
          speechRecognitionRef.current = recognition;
          recognition.start();
        } catch (e) {
          // ignore recognition init error
        }
      }

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: any) {
      setVoiceError("Microphone permission denied or not available. Use the text tab to type symptoms.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch (e) {
          // ignore
        }
      }
      setIsRecording(false);

      mediaRecorderRef.current.onstop = async () => {
        setIsTranslating(true);
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const transcript = speechTranscriptRef.current;
          const result = await translateAudioToEnglish(audioBlob, transcript, 'audio/webm');
          
          if (result && result.translation) {
            setDetectedLang(result.detectedLanguage || 'Regional Language');
            if (user) {
              const updated = { ...user, voiceNote: result.translation };
              setUser(updated);
              saveUserToStorage(updated);
            }
          } else {
            setVoiceError("Could not translate audio. Please try typing your symptoms directly.");
          }
        } catch (err: any) {
          setVoiceError("Speech translation service error. Please type your symptoms.");
        } finally {
          setIsTranslating(false);
        }
      };
    }
  };

  const handleTextTranslate = async () => {
    if (!textSymptom.trim()) return;
    setIsTranslating(true);
    setVoiceError(null);
    try {
      const translation = await translateTextToEnglish(textSymptom);
      if (translation) {
        if (user) {
          const updated = { ...user, voiceNote: translation, textNote: textSymptom };
          setUser(updated);
          saveUserToStorage(updated);
        }
        setTextSymptom('');
      } else {
        setVoiceError("Could not process symptom text.");
      }
    } catch (err) {
      setVoiceError("Failed to translate text.");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const loginInput = (e.currentTarget as any).loginId?.value?.trim();
    const passInput = (e.currentTarget as any).password?.value?.trim();

    const citizens: CitizenProfile[] = JSON.parse(localStorage.getItem('mock_migrants') || '[]');
    const found = citizens.find(
      c => (c.id.toLowerCase() === loginInput.toLowerCase() || 
            c.username.toLowerCase() === loginInput.toLowerCase() ||
            c.mobileNumber === loginInput) &&
            (!c.password || c.password === passInput)
    );

    if (found) {
      setUser(found);
      setIsLoggedIn(true);
      setActiveView('portal');
    } else {
      alert("Invalid Citizen Health ID or Password. Try 'MED-123456' / 'password123' for the demo account.");
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `MED-${Math.floor(100000 + Math.random() * 900000)}`;
    const newCitizen: CitizenProfile = {
      id: newId,
      name: regForm.name || 'Citizen User',
      age: Number(regForm.age) || 28,
      nativeState: regForm.nativeState || 'Maharashtra',
      nativeCity: regForm.nativeCity || 'Mumbai',
      residingCity: regForm.residingCity || 'Mumbai',
      exactAddress: regForm.exactAddress || '',
      latitude: regForm.latitude,
      longitude: regForm.longitude,
      aadharNo: regForm.aadharNo || 'XXXX-XXXX-XXXX',
      dob: regForm.dob || '1995-01-01',
      contactNumber: regForm.contactNumber || '9876543210',
      mobileNumber: regForm.contactNumber || '9876543210',
      emergencyMobileNumber: regForm.emergencyMobileNumber || '9876543210',
      bloodGroup: regForm.bloodGroup || 'B+',
      medicalReports: [],
      username: (regForm.name || 'user').toLowerCase().replace(/\s+/g, '') + Math.floor(Math.random() * 100),
      password: regForm.password || 'password123',
      voiceNote: ''
    };

    saveUserToStorage(newCitizen);
    setUser(newCitizen);
    setIsLoggedIn(true);
    setActiveView('portal');
  };

  // If not in portal view, show login/register tabs
  if (!isLoggedIn || activeView !== 'portal') {
    return (
      <div className={`min-h-screen transition-colors duration-150 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
        {/* Top Header */}
        <header className={`sticky top-0 z-40 border-b backdrop-blur-md ${theme === 'dark' ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-white/95'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <div className="flex items-center gap-3">
              <button 
                onClick={onLogout}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                title="Return to Main Hub"
              >
                <X className="w-5 h-5" />
              </button>
              <Logo size="sm" showTagline={false} />
            </div>

            <nav className="flex items-center gap-2">
              <button
                onClick={() => setActiveView('landing')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${activeView === 'landing' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
              >
                Sign In
              </button>
              <button
                onClick={() => setActiveView('register')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${activeView === 'register' ? 'bg-teal-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
              >
                Create Health ID
              </button>
            </nav>
          </div>
        </header>

        <div className="max-w-md mx-auto px-4 py-12">
          {activeView === 'register' ? (
            /* REGISTRATION CARD */
            <div className={`p-6 sm:p-8 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'}`}>
              <div className="mb-6">
                <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">Universal Health Registration</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">Create Citizen Health Account</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Instant portable health record across hospitals and clinics</p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajesh Kumar"
                    value={regForm.name || ''}
                    onChange={e => setRegForm({ ...regForm, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Age</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 32"
                      value={regForm.age || ''}
                      onChange={e => setRegForm({ ...regForm, age: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Blood Group</label>
                    <select
                      value={regForm.bloodGroup || 'O+'}
                      onChange={e => setRegForm({ ...regForm, bloodGroup: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                    >
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(b => (
                        <option key={b} value={b} className="bg-white dark:bg-slate-900">{b}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Current City / District</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chennai"
                      value={regForm.residingCity || ''}
                      onChange={e => setRegForm({ ...regForm, residingCity: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">State</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tamil Nadu"
                      value={regForm.nativeState || ''}
                      onChange={e => setRegForm({ ...regForm, nativeState: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Residential Address</label>
                    <button
                      type="button"
                      onClick={handleDetectGPSLocation}
                      className="text-[11px] text-teal-600 dark:text-teal-400 font-medium hover:underline flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" /> Pin GPS
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Street, locality, postal code"
                    value={regForm.exactAddress || ''}
                    onChange={e => setRegForm({ ...regForm, exactAddress: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Mobile Number</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit number"
                      value={regForm.contactNumber || ''}
                      onChange={e => setRegForm({ ...regForm, contactNumber: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Emergency SOS Phone</label>
                    <input
                      type="tel"
                      required
                      placeholder="Doctor / Guardian"
                      value={regForm.emergencyMobileNumber || ''}
                      onChange={e => setRegForm({ ...regForm, emergencyMobileNumber: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500 tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Portal Password</label>
                  <input
                    type="password"
                    required
                    placeholder="Create access password"
                    value={regForm.password || ''}
                    onChange={e => setRegForm({ ...regForm, password: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition mt-4"
                >
                  Generate Digital Health ID
                </button>
              </form>
            </div>
          ) : (
            /* LOGIN CARD */
            <div className={`p-6 sm:p-8 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'}`}>
              <div className="mb-6">
                <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">Citizen Portal Access</span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">Sign In to Your Records</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Enter your MedCare Health ID or mobile number</p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Health ID / Mobile Number</label>
                  <input
                    name="loginId"
                    type="text"
                    required
                    defaultValue="MED-123456"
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
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold rounded-lg transition"
                >
                  Access Citizen Dashboard
                </button>

                <div className="pt-2 text-center">
                  <p className="text-[11px] text-slate-500">
                    Quick Demo Account: <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold">MED-123456</span> / <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold">password123</span>
                  </p>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    );
  }

  // LOGGED IN CITIZEN DASHBOARD
  return (
    <PortalLayout
      title="Citizen Health Portal"
      portalType="MIGRANT"
      theme={theme}
      toggleTheme={toggleTheme}
      onLogout={() => {
        setIsLoggedIn(false);
        setUser(null);
        setActiveView('landing');
      }}
      activeView={activeView}
      setActiveView={setActiveView}
      userName={user?.name}
    >
      {/* SOS NOTIFICATION BANNER */}
      {sosActive && (
        <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <BellRing className="w-5 h-5 shrink-0 animate-bounce text-red-600" />
            <div>
              <p className="font-bold text-xs uppercase tracking-wider">Emergency Distress Signal Broadcasted</p>
              <p className="text-xs text-red-700 dark:text-red-300">
                Transmitted to emergency contact <span className="font-mono font-semibold">{user?.emergencyMobileNumber}</span> and broadcast to on-duty doctors across the MedCare360 clinical registry.
              </p>
            </div>
          </div>
          <button onClick={() => setSosActive(false)} className="text-xs font-bold underline hover:no-underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TOP USER PROFILE STRIP */}
      <div className={`p-6 rounded-2xl border mb-6 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800/50 flex items-center justify-center font-bold text-xl shrink-0">
              {user?.name?.[0] || 'C'}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{user?.name}</h2>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                  {user?.id}
                </span>
                <button onClick={copyId} className="text-xs text-teal-600 hover:underline" title="Copy Health ID">
                  {copiedId ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>Age: <strong className="font-semibold text-slate-700 dark:text-slate-300 tabular-nums">{user?.age}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Blood: <strong className="font-semibold text-red-600 dark:text-red-400">{user?.bloodGroup}</strong></span>
                <span aria-hidden="true">·</span>
                <span>City: <strong className="font-semibold text-slate-700 dark:text-slate-300">{user?.residingCity}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Phone: <strong className="font-semibold text-slate-700 dark:text-slate-300 font-mono">{user?.contactNumber || user?.mobileNumber}</strong></span>
              </div>
            </div>
          </div>

          {/* SOS & QUICK ACTION BUTTONS */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleSOS}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition active:scale-95"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>SOS Emergency Signal</span>
            </button>
          </div>
        </div>
      </div>

      {/* DASHBOARD TAB NAVIGATION */}
      <div className="flex items-center gap-1 p-1 mb-6 bg-slate-200/60 dark:bg-slate-900 rounded-xl w-fit border border-slate-200 dark:border-slate-800 text-xs font-medium">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'overview' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Overview & QR
        </button>
        <button
          onClick={() => setActiveTab('symptoms')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'symptoms' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Record Symptoms
        </button>
        <button
          onClick={() => setActiveTab('prescriptions')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'prescriptions' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Consultations ({consultations.length})
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 ${activeTab === 'audit' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>Dosage & Medicine Verifier</span>
        </button>
        <button
          onClick={() => setActiveTab('records')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'records' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Lab Reports ({user?.medicalReports?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('medications')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'medications' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Medicine Schedule
        </button>
      </div>

      {/* TAB 1: OVERVIEW & QR */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* QR CODE CARD */}
          <div className={`p-6 rounded-2xl border flex flex-col items-center text-center ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Universal Patient QR</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Scan at any affiliated hospital or clinic</p>
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm mb-3">
              <QRCodeSVG value={user?.id || 'MED-123456'} size={150} level="M" />
            </div>
            <p className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">{user?.id}</p>
            <p className="text-[11px] text-slate-400 mt-1">Instant electronic consultation access</p>
          </div>

          {/* DETAILS & LOCATION */}
          <div className={`md:col-span-2 p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Health Profile Summary</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Portable medical credentials verified under MedCare360</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Primary Contact</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">{user?.contactNumber || user?.mobileNumber}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Emergency SOS Contact</span>
                <span className="font-semibold text-red-600 dark:text-red-400 font-mono">{user?.emergencyMobileNumber}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Permanent Domicile</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.nativeCity}, {user?.nativeState}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-400 block">Current Jurisdiction</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.residingCity}</span>
              </div>
            </div>

            {/* Address & GPS Pinning */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Exact Geographic Address</span>
                {!isEditingAddress ? (
                  <button onClick={() => setIsEditingAddress(true)} className="text-xs text-teal-600 hover:underline">
                    Edit Address
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (user) {
                          const updated = { ...user, exactAddress: tempAddress };
                          setUser(updated);
                          saveUserToStorage(updated);
                        }
                        setIsEditingAddress(false);
                      }}
                      className="text-xs text-teal-600 font-semibold hover:underline"
                    >
                      Save
                    </button>
                    <button onClick={() => setIsEditingAddress(false)} className="text-xs text-slate-400 hover:underline">
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {isEditingAddress ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={tempAddress}
                    onChange={e => setTempAddress(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={handleUpdateGPSForUser}
                    className="px-3 py-1.5 text-xs text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-lg flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Detect & Tag Current GPS
                  </button>
                </div>
              ) : (
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <p>{user?.exactAddress || "No exact street address pinned yet."}</p>
                  {user?.latitude && user?.longitude && (
                    <p className="font-mono text-[11px] text-teal-600 dark:text-teal-400 mt-0.5">
                      Coordinates: {user.latitude.toFixed(5)}° N, {user.longitude.toFixed(5)}° E
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Current Recorded Symptom Note if any */}
            {user?.voiceNote && (
              <div className="p-3 rounded-lg bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60">
                <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 uppercase tracking-wider block mb-1">
                  Latest Translated Symptom Note for Consulting Doctor
                </span>
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed italic">
                  "{user.voiceNote}"
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RECORD SYMPTOMS */}
      {activeTab === 'symptoms' && (
        <div className={`p-6 sm:p-8 rounded-2xl border max-w-3xl mx-auto space-y-6 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Multilingual Symptom Recording</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Speak or type in any language (Hindi, Tamil, Bengali, Telugu, Marathi, etc.) — our engine translates directly into clinical English for attending physicians.
              </p>
            </div>
            
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs shrink-0">
              <button
                onClick={() => setInputMode('voice')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${inputMode === 'voice' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
              >
                Voice Note
              </button>
              <button
                onClick={() => setInputMode('text')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${inputMode === 'text' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
              >
                Typed Text
              </button>
            </div>
          </div>

          {voiceError && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {voiceError}
            </div>
          )}

          {inputMode === 'voice' ? (
            <div className="text-center py-8 space-y-4">
              <div className="flex justify-center">
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isTranslating}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                    isRecording 
                      ? 'bg-red-600 text-white animate-pulse shadow-lg shadow-red-500/30' 
                      : 'bg-teal-600 hover:bg-teal-700 text-white shadow-md'
                  } disabled:opacity-50`}
                >
                  {isRecording ? <Square className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {isRecording ? 'Listening... Speak in any language' : 'Tap Microphone to Speak'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Tamil, Hindi, Telugu, Kannada, Bengali, Gujarati, Malayalam, English, etc.
                </p>
              </div>

              {isTranslating && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Translating symptoms to medical English...</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Describe your symptoms in your native language
              </label>
              <textarea
                rows={4}
                value={textSymptom}
                onChange={e => setTextSymptom(e.target.value)}
                placeholder="उदा. मुझे 3 दिनों से लगातार बुखार और सिरदर्द है... / எனக்கு கடந்த 3 நாட்களாக நெஞ்சு வலி உள்ளது..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <div className="flex justify-end">
                <button
                  onClick={handleTextTranslate}
                  disabled={isTranslating || !textSymptom.trim()}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50 flex items-center gap-2"
                >
                  {isTranslating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Translate & Save Symptoms</span>
                </button>
              </div>
            </div>
          )}

          {user?.voiceNote && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                Active Medical Symptom Translation
              </span>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60">
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                  "{user.voiceNote}"
                </p>
                {detectedLang && (
                  <p className="text-[10px] text-teal-600 dark:text-teal-400 mt-2 font-mono">
                    Source: {detectedLang}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CONSULTATIONS & PRESCRIPTIONS */}
      {activeTab === 'prescriptions' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Doctor Consultation History</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Official clinical diagnosis and e-prescriptions issued to you</p>
            </div>
            <span className="font-mono text-xs text-slate-400 tabular-nums">{consultations.length} records</span>
          </div>

          {consultations.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
              <p>No consultations logged yet. Your doctor will record diagnosis and prescriptions during clinical checkup.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {consultations.map((c) => (
                <div key={c.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-4">
                  {/* HEADER */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-slate-700/60">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-bold px-1.5 py-0.5 rounded">
                          {c.id}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{c.diagnosis}</h4>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Attending Physician: <span className="font-semibold text-slate-700 dark:text-slate-300">{c.doctorName}</span>
                      </p>
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                      📅 {c.date}
                    </span>
                  </div>

                  {/* CLINICAL ASSESSMENT */}
                  {c.causeOfIllness && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200/60 dark:border-slate-800">
                      <strong className="text-slate-700 dark:text-slate-200 block mb-0.5 font-semibold">
                        Clinical Assessment & Examination:
                      </strong>
                      <p className="leading-relaxed">{c.causeOfIllness}</p>
                    </div>
                  )}

                  {/* SEPARATE CLINICAL PRESCRIPTION SECTION */}
                  {c.prescription && (
                    <div className="p-3.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 text-xs text-teal-950 dark:text-teal-100 space-y-1">
                      <div className="flex items-center gap-1.5 text-teal-800 dark:text-teal-300 font-bold text-xs uppercase tracking-wider">
                        <FileText className="w-3.5 h-3.5" />
                        <span>Doctor's Prescription & Clinical Advice (Separate Notes)</span>
                      </div>
                      <p className="whitespace-pre-line leading-relaxed text-slate-800 dark:text-slate-200 font-medium">
                        {c.prescription}
                      </p>
                    </div>
                  )}

                  {/* STRUCTURED MEDICINES & TIMINGS SCHEDULE */}
                  {c.structuredMedicines && c.structuredMedicines.length > 0 && (
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/80 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <Pill className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                            Prescribed Medication & Timing Allocation ({c.structuredMedicines.length})
                          </h5>
                        </div>
                        <span className="text-[11px] text-teal-600 dark:text-teal-400 font-medium">
                          Auto-allocates to routine alarms
                        </span>
                      </div>

                      {/* MEDICINE CARDS */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {c.structuredMedicines.map((sm, mIdx) => (
                          <div 
                            key={sm.id || mIdx}
                            className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="font-bold text-slate-900 dark:text-white block">{sm.medicineName}</span>
                                <span className="text-[11px] text-teal-600 dark:text-teal-400 font-mono font-medium">
                                  {sm.quantity}
                                </span>
                              </div>
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                                sm.mealTiming === 'BEFORE_FOOD'
                                  ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                                  : 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                              }`}>
                                {sm.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food'}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
                              <span className="font-medium text-slate-700 dark:text-slate-300">Routine:</span>
                              {sm.timeOfDay.map(period => (
                                <span key={period} className="px-1.5 py-0.5 bg-slate-200/70 dark:bg-slate-700 rounded text-[10px] font-semibold">
                                  {period}
                                </span>
                              ))}
                              <span className="font-mono text-teal-600 dark:text-teal-400 ml-1">
                                ⏰ {sm.exactTime} ({sm.amPm})
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/50 dark:border-slate-800 font-mono">
                              <span>Duration: {sm.durationDays} Days</span>
                              {sm.instructions && <span className="truncate ml-2" title={sm.instructions}>{sm.instructions}</span>}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* SCHEDULE ACTION BAR */}
                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-xs text-slate-500">
                          {isConsultationScheduled(c.id) ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Scheduled! Alarms active for these timings.
                            </span>
                          ) : (
                            <span>Click <strong>Schedule</strong> to allocate alarms at these particular timings automatically.</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isConsultationScheduled(c.id) ? (
                            <>
                              <button
                                onClick={() => setActiveTab('medications')}
                                className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
                              >
                                <span>View in Schedule →</span>
                              </button>
                              <button
                                onClick={() => handleSchedulePrescription(c)}
                                className="px-2.5 py-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-medium"
                                title="Re-allocate schedule with updated timings"
                              >
                                Re-Schedule
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleSchedulePrescription(c)}
                              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition active:scale-95"
                            >
                              <Calendar className="w-4 h-4" />
                              <span>Schedule to My Alarms</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setAuditTargetConsultId(c.id);
                              setActiveTab('audit');
                            }}
                            className="px-3.5 py-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                            title="Verify correct dosage and medicine in doctor's prescription"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                            <span>Verify Dosage & Medicine</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* IF NO STRUCTURED MEDICINES BUT PRESCRIPTION NOTES EXIST: STILL PROVIDE SCHEDULE OPTION */}
                  {(!c.structuredMedicines || c.structuredMedicines.length === 0) && (
                    <div className="pt-2 flex justify-end gap-2 flex-wrap">
                      <button
                        onClick={() => {
                          setAuditTargetConsultId(c.id);
                          setActiveTab('audit');
                        }}
                        className="px-3.5 py-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                        <span>Verify Dosage & Medicine</span>
                      </button>

                      {isConsultationScheduled(c.id) ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Scheduled
                          </span>
                          <button
                            onClick={() => setActiveTab('medications')}
                            className="px-3.5 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg"
                          >
                            View in Schedule →
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleSchedulePrescription(c)}
                          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition"
                        >
                          <Calendar className="w-4 h-4" />
                          <span>Schedule Medication</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: PRESCRIPTION AUDIT & OCR SAFETY VERIFICATION */}
      {activeTab === 'audit' && (
        <PrescriptionAudit
          consultations={consultations}
          selectedConsultationId={auditTargetConsultId || (consultations[0]?.id || '')}
          theme={theme}
          onNavigateToSchedule={() => setActiveTab('medications')}
        />
      )}

      {/* TAB 4: LAB REPORTS */}
      {activeTab === 'records' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Encrypted Lab Documents</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Store X-rays, blood panels, discharge summaries under AES-256 vault</p>
            </div>

            <label className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 w-fit">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Record</span>
              <input type="file" onChange={handleFileUpload} accept="image/*,application/pdf" className="hidden" />
            </label>
          </div>

          {(!user?.medicalReports || user.medicalReports.length === 0) ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <FileIcon className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
              <p>No lab records uploaded yet. Click "Upload Record" to attach scans or PDF summaries.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {user.medicalReports.map((report, idx) => (
                <div key={idx} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      Document #{idx + 1}
                    </span>
                    <button onClick={() => removeReport(idx)} className="p-1 text-slate-400 hover:text-red-500 transition">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    onClick={() => setPreviewReportModal({
                      url: report,
                      title: `Medical Report #${idx + 1}`,
                      fileName: `Report_${idx + 1}.pdf`
                    })}
                    className="w-full py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500 transition flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> View File
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: MEDICATIONS */}
      {activeTab === 'medications' && (
        <MedicationReminder userId={user?.id || 'MED-123456'} theme={theme} />
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewReportModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-2xl border p-5 max-h-[90vh] flex flex-col ${theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
              <h4 className="font-bold text-sm">{previewReportModal.title}</h4>
              <button onClick={() => setPreviewReportModal(null)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto py-4">
              <SafeDocumentPreviewer
                url={previewReportModal.url}
                title={previewReportModal.title}
                fileName={previewReportModal.fileName}
              />
            </div>
          </div>
        </div>
      )}
      {/* SCHEDULE CONFIRMATION SUCCESS MODAL */}
      {scheduleSuccessModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4 ${theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex items-start justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">Prescription Scheduled Successfully!</h4>
                  <p className="text-xs text-slate-500">Allocated from {scheduleSuccessModal.doctorName}</p>
                </div>
              </div>
              <button 
                onClick={() => setScheduleSuccessModal(null)} 
                className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              The following medicines and alarm timings have been automatically allocated into your daily routine. Alarms will ring at these particular times!
            </p>

            {/* ALLOCATED LIST */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {scheduleSuccessModal.medicines.map((m, idx) => (
                <div key={idx} className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">{m.name}</span>
                    <span className="text-[11px] text-slate-500">{m.quantity} · <span className="text-teal-600 dark:text-teal-400 font-medium">{m.meal}</span></span>
                  </div>
                  <div className="flex flex-wrap gap-1 justify-end font-mono text-[11px] font-bold text-teal-700 dark:text-teal-300">
                    {m.times.map(t => (
                      <span key={t} className="px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800">
                        🔔 {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setScheduleSuccessModal(null)}
                className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setScheduleSuccessModal(null);
                  setActiveTab('medications');
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
              >
                <span>View My Daily Schedule & Alarms →</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
};
