import React, { useState, useEffect, useRef } from 'react';
import { 
  Pill, 
  Clock, 
  Plus, 
  Check, 
  X, 
  AlertTriangle, 
  BellRing, 
  BellOff, 
  RefreshCw, 
  Calendar, 
  ChevronRight, 
  TrendingUp, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  PackageCheck,
  ShieldAlert,
  Info,
  Volume2
} from 'lucide-react';
import { Medication, DoseLog, Theme } from '../types';
import { 
  fetchMedicationsFromSupabase, 
  saveMedicationToSupabase, 
  updateMedicationRemainingTabletsInSupabase, 
  deleteMedicationFromSupabase, 
  saveDoseLogToSupabase, 
  fetchDoseLogsFromSupabase 
} from '../supabase';

interface MedicationReminderProps {
  userId: string;
  theme: Theme;
}

export const MedicationReminder: React.FC<MedicationReminderProps> = ({ userId, theme }) => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [refillModalMed, setRefillModalMed] = useState<Medication | null>(null);
  const [refillCount, setRefillCount] = useState<number>(30);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [activeTab, setActiveTab] = useState<'today' | 'all' | 'logs'>('today');
  const [alertBanner, setAlertBanner] = useState<{ 
    title: string; 
    message: string; 
    medName?: string; 
    dosage?: string;
    mealTiming?: string;
    time?: string;
    medication?: Medication;
  } | null>(null);

  const alertedDosesRef = useRef<Set<string>>(new Set());

  // Web Audio API Notification Alarm Synthesizer
  const playNotificationSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;
      
      // Repeating dual-pitch urgent medical chime (D5 -> A5 -> D6 -> A5)
      const notes = [
        { freq: 659.25, delay: 0, duration: 0.2 },
        { freq: 880.00, delay: 0.22, duration: 0.2 },
        { freq: 1174.66, delay: 0.44, duration: 0.35 },
        { freq: 880.00, delay: 0.82, duration: 0.2 },
        { freq: 1174.66, delay: 1.05, duration: 0.4 }
      ];

      notes.forEach(n => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.delay);

        gain.gain.setValueAtTime(0.4, now + n.delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.delay + n.duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + n.delay);
        osc.stop(now + n.delay + n.duration);
      });
    } catch (err) {
      console.warn("Audio Context playback unavailable:", err);
    }
  };

  // Form state for adding medicine
  const [form, setForm] = useState({
    name: '',
    dosage: '1 Tablet (500mg)',
    instructions: 'Take after meals with water',
    scheduledTimes: ['08:00', '20:00'],
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    totalTablets: 28,
    remainingTablets: 28,
    refillThreshold: 5,
    color: 'blue'
  });

  const [timeInput, setTimeInput] = useState('14:00');

  // Check notification permission on mount
  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  // Request browser notification permission
  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        new Notification('MedCare360 Medication Alarms Enabled', {
          body: 'You will receive alarm reminders for your scheduled doses at exact timings!',
          icon: '/favicon.ico'
        });
      }
    } else {
      alert('Browser notifications are not supported in this browser.');
    }
  };

  // Initial Data Load
  useEffect(() => {
    async function loadData() {
      setLoading(true);

      const localMedsRaw = localStorage.getItem(`meds_${userId}`);
      const localLogsRaw = localStorage.getItem(`logs_${userId}`);

      let initialMeds: Medication[] = localMedsRaw ? JSON.parse(localMedsRaw) : [];
      let initialLogs: DoseLog[] = localLogsRaw ? JSON.parse(localLogsRaw) : [];

      if (initialMeds.length === 0 && userId === 'MED-123456') {
        const todayStr = new Date().toISOString().split('T')[0];
        const nextWeekStr = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        initialMeds = [
          {
            id: 'MEDICINE-101',
            userId: 'MED-123456',
            name: 'Amoxicillin 500mg',
            dosage: '1 Capsule',
            instructions: 'Take after meals with warm water',
            mealTiming: 'AFTER_FOOD',
            scheduledTimes: ['08:00', '14:00', '20:00'],
            startDate: todayStr,
            endDate: nextWeekStr,
            totalTablets: 21,
            remainingTablets: 4,
            refillThreshold: 5,
            color: 'rose',
            createdAt: new Date().toISOString()
          },
          {
            id: 'MEDICINE-102',
            userId: 'MED-123456',
            name: 'Paracetamol 650mg',
            dosage: '1 Tablet',
            instructions: 'Take after meals for fever/pain',
            mealTiming: 'AFTER_FOOD',
            scheduledTimes: ['09:00', '21:00'],
            startDate: todayStr,
            endDate: nextWeekStr,
            totalTablets: 14,
            remainingTablets: 12,
            refillThreshold: 4,
            color: 'blue',
            createdAt: new Date().toISOString()
          }
        ];
        localStorage.setItem(`meds_${userId}`, JSON.stringify(initialMeds));
      }

      setMedications(initialMeds);
      setDoseLogs(initialLogs);

      // Supabase synchronization
      const supaMeds = await fetchMedicationsFromSupabase(userId);
      if (supaMeds && supaMeds.length > 0) {
        setMedications(supaMeds);
        localStorage.setItem(`meds_${userId}`, JSON.stringify(supaMeds));
      } else if (initialMeds.length > 0) {
        for (const m of initialMeds) {
          await saveMedicationToSupabase(m);
        }
      }

      const supaLogs = await fetchDoseLogsFromSupabase(userId);
      if (supaLogs && supaLogs.length > 0) {
        setDoseLogs(supaLogs);
        localStorage.setItem(`logs_${userId}`, JSON.stringify(supaLogs));
      }

      setLoading(false);
    }

    loadData();
  }, [userId]);

  // Sync to local storage
  useEffect(() => {
    if (!loading) {
      localStorage.setItem(`meds_${userId}`, JSON.stringify(medications));
    }
  }, [medications, userId, loading]);

  useEffect(() => {
    if (!loading) {
      localStorage.setItem(`logs_${userId}`, JSON.stringify(doseLogs));
    }
  }, [doseLogs, userId, loading]);

  // Periodic Reminder Ticker:
  // 1. Rings alarm chime at exact scheduled time.
  // 2. If time is passed by > 15 minutes and patient hasn't marked taken, marks as 'MISSED'.
  // 3. User can always mark as "Medicine Consumed" (Taken) later!
  useEffect(() => {
    const checkScheduleAndSoundAlerts = () => {
      const now = new Date();
      const currentHours = String(now.getHours()).padStart(2, '0');
      const currentMinutes = String(now.getMinutes()).padStart(2, '0');
      const currentTimeStr = `${currentHours}:${currentMinutes}`;
      const todayStr = now.toISOString().split('T')[0];

      let soundTriggered = false;
      let newDoseLogs = [...doseLogs];
      let logsChanged = false;

      medications.forEach(med => {
        if (todayStr >= med.startDate && todayStr <= med.endDate) {
          med.scheduledTimes.forEach(scheduledTime => {
            const doseKey = `${med.id}_${todayStr}_${scheduledTime}`;

            const existingLog = newDoseLogs.find(
              l => l.medicationId === med.id && l.date === todayStr && l.scheduledTime === scheduledTime
            );

            // Calculate minute differences
            const [schedH, schedM] = scheduledTime.split(':').map(Number);
            const [curH, curM] = [now.getHours(), now.getMinutes()];
            const schedTotalMinutes = schedH * 60 + schedM;
            const curTotalMinutes = curH * 60 + curM;
            const minutesDiff = curTotalMinutes - schedTotalMinutes;

            // 1. Time reached: Ring alarm
            if (currentTimeStr >= scheduledTime && !existingLog) {
              if (!alertedDosesRef.current.has(doseKey)) {
                alertedDosesRef.current.add(doseKey);

                if (!soundTriggered) {
                  playNotificationSound();
                  soundTriggered = true;
                }

                if (Notification.permission === 'granted') {
                  new Notification(`🔔 Medicine Alarm: Time for ${med.name}`, {
                    body: `Scheduled for ${scheduledTime}. Quantity: ${med.dosage}. Please consume now!`,
                    icon: '/favicon.ico'
                  });
                }

                setAlertBanner({
                  title: `🔔 Scheduled Alarm: Time for ${med.name}`,
                  message: `Scheduled at ${scheduledTime}. Time is now ${currentTimeStr}. Please consume your prescribed dose.`,
                  medName: med.name,
                  dosage: med.dosage,
                  mealTiming: med.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food',
                  time: scheduledTime,
                  medication: med
                });
              }
            }

            // 2. Overdue by > 15 minutes with no record: mark automatically as MISSED
            if (minutesDiff >= 15 && !existingLog) {
              const missedLog: DoseLog = {
                id: `LOG-MISSED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                medicationId: med.id,
                userId,
                medicationName: med.name,
                scheduledTime,
                date: todayStr,
                status: 'MISSED',
                notes: `Dose missed at ${scheduledTime} (exceeded 15 min window). Patient can mark as Medicine Consumed whenever taken.`
              };
              newDoseLogs.push(missedLog);
              logsChanged = true;
              saveDoseLogToSupabase(missedLog);
            }
          });
        }
      });

      if (logsChanged) {
        setDoseLogs(newDoseLogs);
      }
    };

    checkScheduleAndSoundAlerts();
    const timer = setInterval(checkScheduleAndSoundAlerts, 10000);

    return () => clearInterval(timer);
  }, [medications, doseLogs, userId]);

  const todayDateStr = new Date().toISOString().split('T')[0];

  // Build today's dose schedule
  const getTodaySchedule = () => {
    const schedule: {
      medication: Medication;
      time: string;
      log?: DoseLog;
    }[] = [];

    medications.forEach(med => {
      if (todayDateStr >= med.startDate && todayDateStr <= med.endDate) {
        med.scheduledTimes.forEach(time => {
          const log = doseLogs.find(
            l => l.medicationId === med.id && l.date === todayDateStr && l.scheduledTime === time
          );
          schedule.push({
            medication: med,
            time,
            log
          });
        });
      }
    });

    return schedule.sort((a, b) => a.time.localeCompare(b.time));
  };

  const todaySchedule = getTodaySchedule();
  const lowStockMeds = medications.filter(m => m.remainingTablets <= m.refillThreshold);

  // Mark Dose Status (Consumed / Missed)
  const handleMarkDose = async (med: Medication, time: string, status: 'TAKEN' | 'MISSED') => {
    const existingLogIndex = doseLogs.findIndex(
      l => l.medicationId === med.id && l.date === todayDateStr && l.scheduledTime === time
    );

    const logId = existingLogIndex !== -1 ? doseLogs[existingLogIndex].id : `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const wasMissed = existingLogIndex !== -1 && doseLogs[existingLogIndex].status === 'MISSED';

    const newLog: DoseLog = {
      id: logId,
      medicationId: med.id,
      userId,
      medicationName: med.name,
      scheduledTime: time,
      date: todayDateStr,
      status,
      takenAt: status === 'TAKEN' ? new Date().toISOString() : undefined,
      notes: status === 'TAKEN' 
        ? (wasMissed ? `Medicine Consumed (Taken later at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : 'Marked as Medicine Consumed')
        : 'Marked as Medicine Missed'
    };

    let updatedLogs = [...doseLogs];
    if (existingLogIndex !== -1) {
      updatedLogs[existingLogIndex] = newLog;
    } else {
      updatedLogs.push(newLog);
    }
    setDoseLogs(updatedLogs);
    saveDoseLogToSupabase(newLog);

    if (alertBanner && alertBanner.medName === med.name && alertBanner.time === time) {
      setAlertBanner(null);
    }

    // If marked as Consumed (Taken), deduct 1 remaining tablet
    if (status === 'TAKEN' && med.remainingTablets > 0) {
      const previousLogStatus = existingLogIndex !== -1 ? doseLogs[existingLogIndex].status : null;
      if (previousLogStatus !== 'TAKEN') {
        const newRemaining = Math.max(0, med.remainingTablets - 1);
        const updatedMeds = medications.map(m => m.id === med.id ? { ...m, remainingTablets: newRemaining } : m);
        setMedications(updatedMeds);
        updateMedicationRemainingTabletsInSupabase(med.id, newRemaining);

        if (newRemaining <= med.refillThreshold) {
          setAlertBanner({
            title: `⚠️ Low Stock Alert: ${med.name}`,
            message: `Only ${newRemaining} tablets remaining. Threshold is ${med.refillThreshold}. Please arrange a refill soon.`
          });
        }
      }
    }
  };

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      alert('Please enter a medication name');
      return;
    }

    const newMed: Medication = {
      id: `MED-${Date.now()}`,
      userId,
      name: form.name.trim(),
      dosage: form.dosage.trim(),
      instructions: form.instructions.trim(),
      scheduledTimes: form.scheduledTimes,
      startDate: form.startDate,
      endDate: form.endDate,
      totalTablets: Number(form.totalTablets) || 30,
      remainingTablets: Number(form.remainingTablets) || Number(form.totalTablets) || 30,
      refillThreshold: Number(form.refillThreshold) || 5,
      color: form.color,
      createdAt: new Date().toISOString()
    };

    const updated = [newMed, ...medications];
    setMedications(updated);
    await saveMedicationToSupabase(newMed);

    setShowAddModal(false);
    setForm({
      name: '',
      dosage: '1 Tablet (500mg)',
      instructions: 'Take after meals with water',
      scheduledTimes: ['08:00', '20:00'],
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      totalTablets: 28,
      remainingTablets: 28,
      refillThreshold: 5,
      color: 'blue'
    });
  };

  const handleRefillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refillModalMed) return;

    const added = Number(refillCount) || 0;
    const newTotal = refillModalMed.totalTablets + added;
    const newRemaining = refillModalMed.remainingTablets + added;

    const updatedMeds = medications.map(m => 
      m.id === refillModalMed.id ? { ...m, totalTablets: newTotal, remainingTablets: newRemaining } : m
    );

    setMedications(updatedMeds);
    updateMedicationRemainingTabletsInSupabase(refillModalMed.id, newRemaining);
    setRefillModalMed(null);
  };

  const handleDeleteMedication = async (medId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const updated = medications.filter(m => m.id !== medId);
    setMedications(updated);
    localStorage.setItem(`meds_${userId}`, JSON.stringify(updated));
    try {
      await deleteMedicationFromSupabase(medId);
    } catch (err) {
      console.warn('Failed to delete from Supabase, updated locally:', err);
    }
  };

  const getColorClasses = (colorName: string = 'blue') => {
    switch (colorName) {
      case 'rose':
        return {
          bg: 'bg-rose-50 dark:bg-rose-950/30',
          border: 'border-rose-200 dark:border-rose-800',
          badge: 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200'
        };
      case 'emerald':
        return {
          bg: 'bg-emerald-50 dark:bg-emerald-950/30',
          border: 'border-emerald-200 dark:border-emerald-800',
          badge: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
        };
      case 'amber':
        return {
          bg: 'bg-amber-50 dark:bg-amber-950/30',
          border: 'border-amber-200 dark:border-amber-800',
          badge: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'
        };
      default:
        return {
          bg: 'bg-teal-50 dark:bg-teal-950/30',
          border: 'border-teal-200 dark:border-teal-800',
          badge: 'bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200'
        };
    }
  };

  const totalTodayDoses = todaySchedule.length;
  const takenTodayDoses = todaySchedule.filter(s => s.log?.status === 'TAKEN').length;
  const missedTodayDoses = todaySchedule.filter(s => s.log?.status === 'MISSED').length;

  return (
    <div className="space-y-6">
      {/* Top Header & Alarm Controls */}
      <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 rounded-xl text-teal-600 dark:text-teal-400">
              <Pill className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Prescribed Medicine Schedule & Alarms</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Alarms chime at exact scheduled times. If delayed, doses are marked missed and can be marked as Consumed once taken.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playNotificationSound();
                if (medications.length > 0) {
                  const m = medications[0];
                  const t = m.scheduledTimes[0] || '08:00';
                  setAlertBanner({
                    title: `🔔 Scheduled Alarm: Time for ${m.name}`,
                    message: `Scheduled at ${t}. Please consume your prescribed medicine.`,
                    medName: m.name,
                    dosage: m.dosage,
                    mealTiming: m.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food',
                    time: t,
                    medication: m
                  });
                }
              }}
              className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
              title="Test Alarm Chime and Banner"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Test Alarm Chime
            </button>

            {notificationPermission !== 'granted' && (
              <button
                onClick={requestNotificationPermission}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
              >
                <BellRing className="w-3.5 h-3.5" /> Enable Alarms
              </button>
            )}

            <button
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" /> Add Medicine
            </button>
          </div>
        </div>

        {/* ALARM BANNER NOTIFICATION */}
        {alertBanner && (
          <div className="mt-4 p-4 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 animate-bounce">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-bold text-teal-950 dark:text-teal-100">{alertBanner.title}</p>
                  {alertBanner.time && (
                    <span className="font-mono text-[10px] bg-teal-200/70 dark:bg-teal-900 text-teal-800 dark:text-teal-200 px-1.5 py-0.5 rounded font-bold">
                      ⏰ {alertBanner.time}
                    </span>
                  )}
                </div>
                <p className="text-xs text-teal-800 dark:text-teal-300 mt-0.5">{alertBanner.message}</p>
                {alertBanner.dosage && (
                  <p className="text-[11px] text-teal-700 dark:text-teal-400 mt-1 font-medium">
                    Dosage: <strong className="font-mono">{alertBanner.dosage}</strong> {alertBanner.mealTiming && `· ${alertBanner.mealTiming}`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {alertBanner.medication && alertBanner.time && (
                <>
                  <button
                    onClick={() => {
                      handleMarkDose(alertBanner.medication!, alertBanner.time!, 'TAKEN');
                      setAlertBanner(null);
                    }}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" /> Medicine Consumed
                  </button>
                  <button
                    onClick={() => {
                      handleMarkDose(alertBanner.medication!, alertBanner.time!, 'MISSED');
                      setAlertBanner(null);
                    }}
                    className="px-2.5 py-1.5 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/40 rounded-lg text-xs font-medium transition"
                  >
                    Mark Missed
                  </button>
                </>
              )}
              <button
                onClick={() => playNotificationSound()}
                className="px-2.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                title="Ring Alarm Chime Again"
              >
                <Volume2 className="w-3.5 h-3.5" /> Ring
              </button>
              <button
                onClick={() => setAlertBanner(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* METRIC STRIP */}
        <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 block">Today's Doses</span>
            <span className="font-bold text-sm text-slate-900 dark:text-white tabular-nums">{totalTodayDoses}</span>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 block">Consumed</span>
            <span className="font-bold text-sm text-emerald-800 dark:text-emerald-300 tabular-nums">{takenTodayDoses}</span>
          </div>
          <div className="p-3 rounded-lg bg-rose-50/50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
            <span className="text-[11px] text-rose-700 dark:text-rose-400 block">Missed</span>
            <span className="font-bold text-sm text-rose-800 dark:text-rose-300 tabular-nums">{missedTodayDoses}</span>
          </div>
        </div>

        {/* TABS */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setActiveTab('today')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeTab === 'today' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
          >
            Today's Timeline ({totalTodayDoses})
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeTab === 'all' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
          >
            Active Medications ({medications.length})
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeTab === 'logs' ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
          >
            Consumption History ({doseLogs.length})
          </button>
        </div>
      </div>

      {/* TAB 1: TODAY'S SCHEDULE WITH ALARMS & MARK CONSUMED BUTTONS */}
      {activeTab === 'today' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-teal-600" /> Today's Dosing & Alarm Schedule
            </h4>
            <span className="text-xs text-slate-500 font-mono tabular-nums">{todayDateStr}</span>
          </div>

          {todaySchedule.length > 0 ? (
            <div className="space-y-3">
              {todaySchedule.map(({ medication, time, log }, idx) => {
                const color = getColorClasses(medication.color);
                const isTaken = log?.status === 'TAKEN';
                const isMissed = log?.status === 'MISSED';

                const now = new Date();
                const curTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                const isAlarmDue = curTimeStr >= time && !isTaken && !isMissed;

                return (
                  <div
                    key={`${medication.id}-${time}-${idx}`}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                      isTaken
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                        : isMissed
                        ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                        : isAlarmDue
                        ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 ring-2 ring-amber-500/20'
                        : `${color.bg} ${color.border}`
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`px-2.5 py-1.5 rounded-lg text-center font-mono font-bold text-xs shrink-0 ${
                        isAlarmDue ? 'bg-amber-500 text-white' : color.badge
                      }`}>
                        {time}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="font-bold text-xs text-slate-900 dark:text-white">{medication.name}</h5>
                          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-mono">
                            {medication.dosage}
                          </span>
                          {medication.mealTiming && (
                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              medication.mealTiming === 'BEFORE_FOOD' 
                                ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300' 
                                : 'bg-teal-100 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                            }`}>
                              {medication.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food'}
                            </span>
                          )}
                          {isAlarmDue && (
                            <span className="text-[10px] bg-amber-500 text-white font-bold px-1.5 py-0.5 rounded flex items-center gap-1 animate-pulse">
                              <BellRing className="w-3 h-3" /> Alarm Due
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-500 mt-1">
                          {medication.instructions || 'Standard dosage instructions apply'}
                        </p>

                        <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-1 font-mono">
                          <span>Remaining: {medication.remainingTablets} doses</span>
                          <span>·</span>
                          <span>Course ends: {medication.endDate}</span>
                        </div>
                      </div>
                    </div>

                    {/* STATUS BUTTONS */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isAlarmDue && (
                        <button
                          type="button"
                          onClick={playNotificationSound}
                          className="px-2.5 py-1.5 bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-amber-200 transition"
                          title="Ring Chime Alarm"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-amber-600" /> Ring
                        </button>
                      )}

                      {isTaken ? (
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1.5 bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs font-semibold rounded-lg flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Medicine Consumed
                          </span>
                          <button
                            onClick={() => handleMarkDose(medication, time, 'MISSED')}
                            className="text-[11px] text-slate-400 hover:text-rose-500"
                            title="Switch to Missed"
                          >
                            Mark Missed
                          </button>
                        </div>
                      ) : isMissed ? (
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1.5 bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 text-xs font-semibold rounded-lg flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Medicine Missed
                          </span>
                          <button
                            onClick={() => handleMarkDose(medication, time, 'TAKEN')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition"
                          >
                            Mark as Medicine Consumed
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleMarkDose(medication, time, 'TAKEN')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Medicine Consumed
                          </button>
                          <button
                            onClick={() => handleMarkDose(medication, time, 'MISSED')}
                            className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 rounded-lg text-xs font-semibold transition"
                          >
                            Missed
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">
              <Pill className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
              <p>No medication doses scheduled for today.</p>
              <p className="text-[11px] mt-0.5">Click "Schedule" under any doctor consultation or add a medicine manually above.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL MEDICINES */}
      {activeTab === 'all' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Active Medication Registry ({medications.length})
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {medications.map(med => (
              <div key={med.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h5 className="font-bold text-slate-900 dark:text-white">{med.name}</h5>
                      <span className="text-[11px] text-teal-600 dark:text-teal-400 font-mono">{med.dosage}</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteMedication(med.id)}
                      className="p-1 text-slate-400 hover:text-rose-500 transition"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{med.instructions}</p>
                  <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 mt-2">
                    Alarm Timings: {med.scheduledTimes.join(', ')}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Stock: {med.remainingTablets} left</span>
                  <button
                    onClick={() => setRefillModalMed(med)}
                    className="text-teal-600 dark:text-teal-400 font-semibold hover:underline"
                  >
                    + Refill Stock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CONSUMPTION HISTORY */}
      {activeTab === 'logs' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Dose Log History ({doseLogs.length})
            </h4>
          </div>

          {doseLogs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No dose consumption logs recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {doseLogs.slice().reverse().map(log => (
                <div key={log.id} className="p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{log.medicationName}</span>
                    <span className="text-slate-500 font-mono ml-2">{log.scheduledTime}</span>
                    {log.takenAt && (
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Consumed at: {new Date(log.takenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                    log.status === 'TAKEN' 
                      ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' 
                      : 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  }`}>
                    {log.status === 'TAKEN' ? 'Medicine Consumed' : 'Medicine Missed'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD MEDICATION MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-5 ${theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <h4 className="font-bold text-sm">Add New Medicine & Timings</h4>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddMedication} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Medicine Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Metformin 500mg"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Dosage / Quantity</label>
                  <input
                    type="text"
                    required
                    placeholder="1 Tablet"
                    value={form.dosage}
                    onChange={e => setForm({ ...form, dosage: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Total Stock (Pills)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.totalTablets}
                    onChange={e => setForm({ ...form, totalTablets: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">Alarm Clock Timings (HH:MM)</label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="time"
                    value={timeInput}
                    onChange={e => setTimeInput(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.scheduledTimes.includes(timeInput)) {
                        setForm({ ...form, scheduledTimes: [...form.scheduledTimes, timeInput].sort() });
                      }
                    }}
                    className="px-3 py-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg font-semibold"
                  >
                    + Add Time
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.scheduledTimes.map(t => (
                    <span key={t} className="px-2 py-0.5 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 rounded text-[11px] font-mono flex items-center gap-1">
                      {t}
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, scheduledTimes: form.scheduledTimes.filter(x => x !== t) })}
                        className="text-slate-400 hover:text-red-500"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">Instructions</label>
                <input
                  type="text"
                  placeholder="Take after food with water"
                  value={form.instructions}
                  onChange={e => setForm({ ...form, instructions: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold"
                >
                  Save Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REFILL MODAL */}
      {refillModalMed && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-2xl border p-5 ${theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <h4 className="font-bold text-sm mb-1">Refill Stock: {refillModalMed.name}</h4>
            <p className="text-xs text-slate-500 mb-4">Currently remaining: {refillModalMed.remainingTablets} tablets</p>

            <form onSubmit={handleRefillSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Tablets Added</label>
                <input
                  type="number"
                  min="1"
                  value={refillCount}
                  onChange={e => setRefillCount(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs tabular-nums"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefillModalMed(null)}
                  className="px-3 py-1.5 border rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-semibold"
                >
                  Confirm Refill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
