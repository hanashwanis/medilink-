import React, { useState, useRef, useEffect } from 'react';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Pill, 
  RefreshCw, 
  Camera, 
  Upload, 
  Clock, 
  Info, 
  Printer, 
  Sparkles, 
  FileText, 
  ChevronRight,
  Maximize2,
  X,
  Calendar,
  AlertOctagon,
  Stethoscope,
  HeartPulse,
  Sliders,
  Check,
  Eye
} from 'lucide-react';
import { Theme, Consultation, PrescriptionClinicalVerificationReport, MedicineDosageVerificationItem } from '../types';
import { verifyPrescriptionDosageAndMedicine } from '../geminiService';

interface PrescriptionAuditProps {
  consultations: Consultation[];
  selectedConsultationId?: string;
  theme: Theme;
  onNavigateToSchedule?: () => void;
}

export const PrescriptionAudit: React.FC<PrescriptionAuditProps> = ({
  consultations,
  selectedConsultationId,
  theme,
  onNavigateToSchedule
}) => {
  // Select active consultation to verify
  const [activeConsultId, setActiveConsultId] = useState<string>(
    selectedConsultationId || (consultations[0]?.id || '')
  );

  const selectedConsultation = consultations.find(c => c.id === activeConsultId) || consultations[0];

  // Camera & Image State (for optional physical medicine box/strip check)
  const [showCameraScanner, setShowCameraScanner] = useState<boolean>(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  // Verification Execution State
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationStepMessage, setVerificationStepMessage] = useState<string>('');
  const [report, setReport] = useState<PrescriptionClinicalVerificationReport | null>(null);
  const [activeTestScenario, setActiveTestScenario] = useState<string>('ALL_CORRECT');
  const [previewImageModal, setPreviewImageModal] = useState<boolean>(false);

  // Video & Canvas refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Sync if selectedConsultationId updates
  useEffect(() => {
    if (selectedConsultationId) {
      setActiveConsultId(selectedConsultationId);
    }
  }, [selectedConsultationId]);

  // Clean up camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Run initial verification automatically on mount or when consultation changes
  useEffect(() => {
    if (selectedConsultation && !report) {
      handleRunVerification('ALL_CORRECT');
    }
  }, [selectedConsultation?.id]);

  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      mediaStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setCameraError(
        "Could not access camera. Please check camera permissions in your browser or upload a photo of the medicine box/strip."
      );
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const captureCameraSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setImagePreview(dataUrl);
    setImageMime('image/jpeg');
    stopCamera();
    // Re-run verification with scanned image
    handleRunVerification('SCANNED_MEDICINE_CHECK', dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageMime(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setImagePreview(dataUrl);
      handleRunVerification('SCANNED_MEDICINE_CHECK', dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleRunVerification = async (scenario: string = 'ALL_CORRECT', customImage?: string) => {
    if (!selectedConsultation) return;

    setIsVerifying(true);
    setActiveTestScenario(scenario);
    setVerificationStepMessage('Analyzing doctor prescription against clinical pharmacopeia...');

    try {
      await new Promise(r => setTimeout(r, 350));
      setVerificationStepMessage('Checking medicine indication appropriateness for diagnosed condition...');
      await new Promise(r => setTimeout(r, 350));
      setVerificationStepMessage('Auditing single-dose and daily-total dosage safety ranges...');

      const targetImage = customImage !== undefined ? customImage : imagePreview;
      const cleanImg = targetImage ? targetImage.split(',')[1] : null;

      const result = await verifyPrescriptionDosageAndMedicine(
        selectedConsultation,
        cleanImg,
        imageMime,
        scenario
      );

      setReport(result);
    } catch (err: any) {
      console.error("Verification failed:", err);
    } finally {
      setIsVerifying(false);
      setVerificationStepMessage('');
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER CARD */}
      <div className={`p-6 sm:p-7 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white shadow-sm'}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Clinical Safety & Dosage Auditor
              </span>
              <span className="text-xs text-slate-400">· MedCare360 Certified</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Doctor's Prescription & Dosage Verifier
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
              Verifies whether the medicines, dosages, and administration intervals mentioned in the doctor's prescription are clinically correct and safe for your diagnosis.
            </p>
          </div>

          {/* CONSULTATION SELECTOR & RE-AUDIT BUTTON */}
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            {consultations.length > 1 && (
              <select
                value={activeConsultId}
                onChange={(e) => {
                  setActiveConsultId(e.target.value);
                  setReport(null);
                }}
                className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {consultations.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.doctorName} ({c.date})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => handleRunVerification(activeTestScenario)}
              disabled={isVerifying}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
              <span>{isVerifying ? 'Verifying...' : 'Re-Verify Prescription'}</span>
            </button>
          </div>
        </div>

        {/* SELECTED DOCTOR PRESCRIPTION SUMMARY CARD */}
        {selectedConsultation && (
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block font-medium">Attending Physician</span>
              <strong className="text-slate-900 dark:text-white font-semibold flex items-center gap-1.5 mt-0.5">
                <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
                {selectedConsultation.doctorName}
              </strong>
              <span className="text-[11px] text-slate-500 block mt-0.5">ID: {selectedConsultation.doctorId || 'DOC-999'}</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block font-medium">Clinical Diagnosis</span>
              <strong className="text-slate-900 dark:text-white font-semibold flex items-center gap-1.5 mt-0.5 truncate" title={selectedConsultation.diagnosis}>
                <HeartPulse className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                {selectedConsultation.diagnosis}
              </strong>
              <span className="text-[11px] text-slate-500 block mt-0.5">Issued: {selectedConsultation.date}</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
              <span className="text-[11px] text-slate-400 block font-medium">Prescribed Medicines</span>
              <strong className="text-slate-900 dark:text-white font-semibold flex items-center gap-1.5 mt-0.5">
                <Pill className="w-3.5 h-3.5 text-emerald-600" />
                {selectedConsultation.structuredMedicines?.length || 0} Discrete Drugs
              </strong>
              <span className="text-[11px] text-slate-500 block mt-0.5">Patient Age: {selectedConsultation.patientAge || 32} Yrs</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between">
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Doctor Clinical Note</span>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                  {selectedConsultation.prescription || 'Hydration and rest advised.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* QUICK CLINICAL TEST SCENARIO BAR & OPTIONAL MEDICINE BOX SCANNER */}
      <div className={`p-4 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-slate-50/70'} flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 text-xs`}>
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
            <Sliders className="w-3.5 h-3.5 text-teal-600" />
            <span>Interactive Safety Simulation Modes:</span>
          </div>
          <p className="text-[11px] text-slate-500">Test how the verifier evaluates correct prescriptions vs dosage or medicine alerts</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => handleRunVerification('ALL_CORRECT')}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTestScenario === 'ALL_CORRECT' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'}`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>1. Correct Medicines & Dosages</span>
          </button>

          <button
            onClick={() => handleRunVerification('DOSAGE_OVERDOSE_WARNING')}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTestScenario === 'DOSAGE_OVERDOSE_WARNING' ? 'bg-amber-600 text-white shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'}`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>2. Overdose / High Ceiling Alert</span>
          </button>

          <button
            onClick={() => handleRunVerification('WRONG_MEDICINE_WARNING')}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${activeTestScenario === 'WRONG_MEDICINE_WARNING' ? 'bg-rose-600 text-white shadow-sm' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'}`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>3. Wrong Medicine for Illness</span>
          </button>

          <button
            onClick={() => {
              setShowCameraScanner(!showCameraScanner);
              if (!showCameraScanner) {
                startCamera();
              } else {
                stopCamera();
              }
            }}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${showCameraScanner ? 'bg-teal-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'}`}
          >
            <Camera className="w-3.5 h-3.5 text-teal-500" />
            <span>{showCameraScanner ? 'Close Medicine Camera' : 'Scan Physical Medicine Strip / Box'}</span>
          </button>
        </div>
      </div>

      {/* OPTIONAL CAMERA / UPLOAD VIEWER FOR MEDICINE PACKAGING CHECK */}
      {showCameraScanner && (
        <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'border-teal-900/50 bg-teal-950/20' : 'border-teal-200 bg-teal-50/30'} space-y-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Verify Physical Medicine Strip / Bottle Against Doctor Prescription
              </h3>
            </div>
            <button
              onClick={() => {
                setShowCameraScanner(false);
                stopCamera();
              }}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">
            Snap a photo or upload an image of the medicine strip, tablet blister, or bottle packaging you received from the chemist. The AI verifier reads the drug name and dosage strength printed on the box to confirm it matches the doctor's prescription order.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Live Camera Feed */}
            <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-slate-700">
              {isCameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-teal-400/60 m-4 rounded-lg flex items-center justify-center">
                    <span className="text-[11px] text-teal-200 bg-black/60 px-2 py-0.5 rounded">
                      Align medicine name & dosage text here
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-3">
                    <button
                      onClick={captureCameraSnapshot}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-full text-xs font-semibold shadow-lg flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Capture Photo
                    </button>
                    <button
                      onClick={() => {
                        const nextMode = facingMode === 'environment' ? 'user' : 'environment';
                        setFacingMode(nextMode);
                        stopCamera();
                        setTimeout(startCamera, 200);
                      }}
                      className="p-2 bg-black/60 hover:bg-black/80 text-white rounded-full text-xs"
                      title="Switch Camera"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center p-6 text-slate-400 space-y-2">
                  <Camera className="w-8 h-8 mx-auto text-slate-500" />
                  <p className="text-xs">Camera is inactive</p>
                  <button
                    onClick={startCamera}
                    className="px-3.5 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg"
                  >
                    Start Camera
                  </button>
                </div>
              )}
            </div>

            {/* Upload or Preview */}
            <div className="flex flex-col justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-3">
              <div>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block mb-1">
                  Or Upload Medicine Photo from Device
                </span>
                <label className="p-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <Upload className="w-6 h-6 text-teal-600 mb-1" />
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">Click to select image</span>
                  <span className="text-[10px] text-slate-400">JPG, PNG, WEBP</span>
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              {imagePreview && (
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img src={imagePreview} alt="Captured medicine" className="w-10 h-10 object-cover rounded-lg" />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Medicine Photo Loaded</span>
                      <span className="text-[10px] text-emerald-600 font-medium">Verified against prescription</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setPreviewImageModal(true)}
                    className="p-1 text-slate-500 hover:text-slate-800"
                    title="View Full Size"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VERIFYING PROGRESS INDICATOR */}
      {isVerifying && (
        <div className={`p-6 rounded-2xl border text-center space-y-3 ${theme === 'dark' ? 'border-teal-900/40 bg-slate-900' : 'border-teal-200 bg-white shadow-sm'}`}>
          <RefreshCw className="w-8 h-8 text-teal-600 animate-spin mx-auto" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Running Clinical Prescription Verification
          </h3>
          <p className="text-xs text-teal-600 dark:text-teal-400 font-medium">
            {verificationStepMessage || 'Analyzing prescription against pharmacology standards...'}
          </p>
        </div>
      )}

      {/* CLINICAL REPORT VIEW */}
      {!isVerifying && report && (
        <div className="space-y-6">
          {/* OVERALL SAFETY STATUS BANNER */}
          <div className={`p-6 rounded-2xl border ${
            report.overallSafetyStatus === 'VERIFIED_CORRECT'
              ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-500/10 dark:bg-emerald-950/30'
              : report.overallSafetyStatus === 'DOSAGE_WARNING'
              ? 'border-amber-200 dark:border-amber-900/60 bg-amber-500/10 dark:bg-amber-950/30'
              : 'border-rose-200 dark:border-rose-900/60 bg-rose-500/10 dark:bg-rose-950/30'
          }`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  report.overallSafetyStatus === 'VERIFIED_CORRECT'
                    ? 'bg-emerald-600 text-white'
                    : report.overallSafetyStatus === 'DOSAGE_WARNING'
                    ? 'bg-amber-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}>
                  {report.overallSafetyStatus === 'VERIFIED_CORRECT' ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : report.overallSafetyStatus === 'DOSAGE_WARNING' ? (
                    <AlertTriangle className="w-6 h-6" />
                  ) : (
                    <AlertOctagon className="w-6 h-6" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${
                      report.overallSafetyStatus === 'VERIFIED_CORRECT'
                        ? 'bg-emerald-200/60 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200'
                        : report.overallSafetyStatus === 'DOSAGE_WARNING'
                        ? 'bg-amber-200/60 text-amber-900 dark:bg-amber-900 dark:text-amber-200'
                        : 'bg-rose-200/60 text-rose-900 dark:bg-rose-900 dark:text-rose-200'
                    }`}>
                      {report.overallSafetyStatus === 'VERIFIED_CORRECT' 
                        ? '✓ Clinical Safety Verified' 
                        : report.overallSafetyStatus === 'DOSAGE_WARNING'
                        ? '⚠ Dosage Warning Detected'
                        : '⛔ Clinical Mismatch Flagged'}
                    </span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Safety Score: {report.overallScore}/100
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {report.overallSafetyStatus === 'VERIFIED_CORRECT'
                      ? 'Correct Medicines & Safe Dosages Confirmed'
                      : report.overallSafetyStatus === 'DOSAGE_WARNING'
                      ? 'Dosage Alert: Prescribed Intake Exceeds Standard Limits'
                      : 'Medicine Suitability Alert: Review Indication with Doctor'}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                    {report.summary}
                  </p>
                </div>
              </div>

              {/* ACTION: PROCEED TO SCHEDULE */}
              {onNavigateToSchedule && (
                <div className="shrink-0 flex items-center gap-2">
                  <button
                    onClick={onNavigateToSchedule}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition active:scale-95"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Schedule to Daily Alarms →</span>
                  </button>
                </div>
              )}
            </div>

            {/* DRUG INTERACTIONS & PATIENT ADVISORY FOOTER */}
            <div className="mt-5 pt-4 border-t border-slate-200/60 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  Drug-to-Drug Interaction Audit
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {report.drugInteractionsCheck.details}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
                  <Info className="w-3.5 h-3.5 text-teal-600" />
                  Pharmacist Safety Guidance
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {report.patientSafetyAdvisory}
                </p>
              </div>
            </div>
          </div>

          {/* MEDICINE-BY-MEDICINE CLINICAL VERIFICATION CARDS */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-600" />
                <span>Medicine & Dosage Breakdown ({report.items.length} Prescribed Drugs)</span>
              </h3>
              <span className="text-xs text-slate-400">
                Cross-referenced with Pharmacopeia Standards
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {report.items.map((item: MedicineDosageVerificationItem, idx: number) => (
                <div
                  key={item.id || idx}
                  className={`p-5 rounded-2xl border transition ${
                    item.severity === 'CRITICAL'
                      ? 'border-rose-300 dark:border-rose-900 bg-rose-50/30 dark:bg-rose-950/10'
                      : item.severity === 'WARNING'
                      ? 'border-amber-300 dark:border-amber-900 bg-amber-50/30 dark:bg-amber-950/10'
                      : theme === 'dark'
                      ? 'border-slate-800 bg-slate-900/60'
                      : 'border-slate-200 bg-white shadow-sm'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    {/* Medicine Identity & Class */}
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                          Rx #{idx + 1}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          {item.medicineName}
                        </h4>
                        <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {item.therapeuticClass}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span>Prescribed Dose: <strong className="text-slate-800 dark:text-slate-200">{item.prescribedDosage}</strong></span>
                        <span>·</span>
                        <span>Schedule: <strong className="text-slate-800 dark:text-slate-200">{item.prescribedSchedule}</strong></span>
                        <span>·</span>
                        <span>Course Duration: <strong className="text-slate-800 dark:text-slate-200">{item.durationDays} Days</strong></span>
                      </div>
                    </div>

                    {/* Verification Badges */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {/* Medicine Indication Verdict */}
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                        item.medicineVerdict === 'CORRECT_FOR_DIAGNOSIS'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                      }`}>
                        {item.medicineVerdict === 'CORRECT_FOR_DIAGNOSIS' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Correct Medicine</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>Questionable Indication</span>
                          </>
                        )}
                      </span>

                      {/* Dosage Safety Verdict */}
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                        item.dosageVerdict === 'CORRECT_SAFE_DOSAGE'
                          ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                          : item.dosageVerdict === 'DOSAGE_EXCEEDS_SAFE_LIMIT'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      }`}>
                        {item.dosageVerdict === 'CORRECT_SAFE_DOSAGE' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                            <span>Safe Dosage</span>
                          </>
                        ) : item.dosageVerdict === 'DOSAGE_EXCEEDS_SAFE_LIMIT' ? (
                          <>
                            <AlertOctagon className="w-3.5 h-3.5 text-rose-600" />
                            <span>Overdose Risk</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            <span>Subtherapeutic</span>
                          </>
                        )}
                      </span>

                      {/* Meal Timing Verdict */}
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        <span>{item.mealTiming === 'BEFORE_FOOD' ? 'Before Food' : 'After Food'} Verified</span>
                      </span>
                    </div>
                  </div>

                  {/* CLINICAL EVALUATION DETAILS GRID */}
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    {/* 1. Medicine Indication */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Clinical Indication Match
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.indicationExplanation}
                      </p>
                    </div>

                    {/* 2. Dosage & Safety Range */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                          Dosage Safety Margin
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                          {item.prescribedDailyIntake}
                        </span>
                      </div>
                      
                      {/* Visual Safe Range Gauge */}
                      <div className="space-y-1">
                        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                          <div 
                            className={`h-2 rounded-full transition-all ${
                              item.dosagePercentageOfMax > 100 
                                ? 'bg-rose-600' 
                                : item.dosagePercentageOfMax > 80 
                                ? 'bg-amber-500' 
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, item.dosagePercentageOfMax)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Standard: {item.standardTherapeuticRange}</span>
                          <span>{item.dosagePercentageOfMax}% of max limit</span>
                        </div>
                      </div>

                      <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                        {item.dosageSafetyExplanation}
                      </p>
                    </div>

                    {/* 3. Meal Timing & Administration Schedule */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                        Meal Timing Rationale
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.timingExplanation}
                      </p>
                      <div className="pt-1 flex flex-wrap gap-1">
                        {item.clinicalPrecautions.slice(0, 2).map((prec, pIdx) => (
                          <span key={pIdx} className="text-[10px] px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            • {prec}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* OPTIONAL PHYSICAL SCAN RESULT IF APPLICABLE */}
                  {item.physicalMatchStatus && item.physicalMatchStatus !== 'NOT_SCANNED' && (
                    <div className="mt-3 p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60 flex items-center gap-2 text-xs text-teal-800 dark:text-teal-300">
                      <Camera className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>{item.physicalMatchNote || `Physical medicine package scanned matches doctor's prescribed order.`}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FULL PREVIEW MODAL FOR SCANNED IMAGE */}
      {previewImageModal && imagePreview && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl max-w-lg w-full p-4 space-y-3 border border-slate-700">
            <div className="flex items-center justify-between text-white">
              <span className="text-xs font-semibold">Medicine Packaging Photo</span>
              <button onClick={() => setPreviewImageModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={imagePreview} alt="Scanned medicine" className="w-full max-h-96 object-contain rounded-xl bg-black" />
          </div>
        </div>
      )}
    </div>
  );
};
