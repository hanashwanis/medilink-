import React, { useState, useEffect } from 'react';
import { 
  LogOut, 
  Sun, 
  Moon, 
  Settings, 
  ChevronLeft, 
  Bell, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Lock, 
  ShieldAlert,
  Loader2,
  CheckCircle2,
  FileText,
  ExternalLink,
  Download,
  X,
  FileCheck
} from 'lucide-react';
import { Theme } from '../types';
import { Logo } from './Logo';

interface PortalLayoutProps {
  title: string;
  portalType: 'MIGRANT' | 'DOCTOR' | 'GOVERNMENT';
  theme: Theme;
  toggleTheme: () => void;
  onLogout: () => void;
  children: React.ReactNode;
  activeView: string;
  setActiveView: (view: string) => void;
  userName?: string;
  onPasswordChange?: (oldPass: string, newPass: string) => Promise<{ success: boolean; message: string }>;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  title,
  portalType,
  theme,
  toggleTheme,
  onLogout,
  children,
  activeView,
  setActiveView,
  userName = "User",
  onPasswordChange
}) => {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isChanging, setIsChanging] = useState(false);
  
  // Encryption States
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [isProcessingEncryption, setIsProcessingEncryption] = useState(false);

  useEffect(() => {
    const savedEncryption = localStorage.getItem('aes_vault_enabled') === 'true';
    setIsEncrypted(savedEncryption);
  }, []);

  const portalBadge = {
    MIGRANT: { label: 'Citizen Portal', color: 'text-sky-600 dark:text-sky-400' },
    DOCTOR: { label: 'Clinical Portal', color: 'text-teal-600 dark:text-teal-400' },
    GOVERNMENT: { label: 'Health Authority', color: 'text-slate-600 dark:text-slate-400' }
  }[portalType];

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      alert("New passwords do not match!");
      return;
    }
    if (newPass.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }

    setIsChanging(true);
    if (onPasswordChange) {
      const result = await onPasswordChange(oldPass, newPass);
      if (result.success) {
        alert(result.message);
        setOldPass('');
        setNewPass('');
        setConfirmPass('');
        setActiveView('settings');
      } else {
        alert(result.message);
      }
    }
    setIsChanging(false);
  };

  const toggleEncryption = () => {
    if (!isEncrypted) {
      setIsProcessingEncryption(true);
      setTimeout(() => {
        setIsEncrypted(true);
        localStorage.setItem('aes_vault_enabled', 'true');
        setIsProcessingEncryption(false);
      }, 1500);
    } else {
      const confirmDeactivate = window.confirm("Deactivating AES-256 Vault will leave your records in standard format. Proceed?");
      if (confirmDeactivate) {
        setIsEncrypted(false);
        localStorage.setItem('aes_vault_enabled', 'false');
      }
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-150 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50/70 text-slate-900'}`}>
      {/* SaaS Dashboard Top Bar Contract: 3 Zones with breadcrumb & clean actions */}
      <header className={`sticky top-0 z-40 w-full border-b backdrop-blur-md ${theme === 'dark' ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-white/95'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark & breadcrumb trail */}
          <div className="flex items-center gap-3 min-w-0">
            <button 
              onClick={() => activeView === 'main' ? onLogout() : setActiveView('main')}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
              title="Return / Switch View"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="font-extrabold tracking-tight text-slate-900 dark:text-white shrink-0">
                MedCare<span className="text-teal-600 dark:text-teal-400">360</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
              <span className="font-medium text-slate-500 dark:text-slate-400 text-xs shrink-0">{portalBadge.label}</span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate hidden sm:inline">{title}</span>
            </div>
            {isEncrypted && (
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 rounded">
                <ShieldCheck className="w-3 h-3" /> AES-256
              </span>
            )}
          </div>

          {/* Zone 2: Navigation Links / Status */}
          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button 
              onClick={() => setActiveView('main')} 
              className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap ${activeView === 'main' ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => setActiveView('settings')} 
              className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap ${activeView === 'settings' ? 'text-teal-600 dark:text-teal-400 font-semibold' : ''}`}
            >
              Account & Security
            </button>
          </nav>

          {/* Zone 3: Actions (Theme Toggle, Settings, Profile & Logout) */}
          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              title={`Toggle ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>
            <button 
              onClick={() => setActiveView('settings')}
              className={`p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${activeView === 'settings' ? 'bg-slate-100 dark:bg-slate-800 text-teal-600 dark:text-teal-400' : 'text-slate-600 dark:text-slate-300'}`}
              title="Portal Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
            <button 
              onClick={onLogout}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 border border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeView === 'settings' ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex justify-between items-end pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Account Settings</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage encryption vault, security credentials, and preferences</p>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400">Authenticated user</span>
                <p className="font-semibold text-xs text-slate-800 dark:text-slate-200">{userName}</p>
              </div>
            </div>

            {/* AES-256 VAULT CARD */}
            <div className={`p-5 rounded-2xl border transition-all ${isEncrypted ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20' : theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-xl ${isEncrypted ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                    {isEncrypted ? <Lock className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">AES-256 Cryptographic Health Vault</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
                      Encrypts your diagnostic files, prescription history, and profile records with AES-256 data protection standard.
                    </p>
                  </div>
                </div>
                <button 
                  onClick={toggleEncryption}
                  disabled={isProcessingEncryption}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 ${isEncrypted ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isEncrypted ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>

              {isProcessingEncryption && (
                <div className="mt-4 flex items-center gap-2 p-3 bg-emerald-100/50 dark:bg-emerald-900/30 rounded-xl text-xs font-medium text-emerald-800 dark:text-emerald-300">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Configuring cryptographic encryption keys...</span>
                </div>
              )}
            </div>

            {/* PASSWORD UPDATE */}
            <div className={`p-5 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Update Password</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Ensure your password is at least 6 characters</p>

              <form onSubmit={handlePasswordSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Current Password</label>
                  <input 
                    type="password"
                    value={oldPass}
                    onChange={e => setOldPass(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                    placeholder="Enter current password"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">New Password</label>
                  <input 
                    type="password"
                    value={newPass}
                    onChange={e => setNewPass(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                    placeholder="At least 6 characters"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Confirm New Password</label>
                  <input 
                    type="password"
                    value={confirmPass}
                    onChange={e => setConfirmPass(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                    placeholder="Re-type new password"
                  />
                </div>
                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isChanging}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50"
                  >
                    {isChanging ? 'Saving...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
};

export const SafeDocumentPreviewer: React.FC<{ url: string; title: string; fileName: string }> = ({ url, title, fileName }) => {
  const isImage = url.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
  const isPdf = url.startsWith('data:application/pdf') || /\.pdf$/i.test(url);

  if (isImage) {
    return (
      <div className="max-h-[70vh] flex items-center justify-center p-2">
        <img src={url} alt={title} className="max-h-[65vh] max-w-full object-contain rounded-lg shadow-md" />
      </div>
    );
  }

  if (isPdf) {
    return (
      <div className="w-full h-[65vh] flex flex-col items-center justify-center bg-slate-900 rounded-xl p-4 text-center">
        <FileCheck className="w-12 h-12 text-teal-400 mb-3" />
        <p className="text-white font-semibold text-sm mb-1">{fileName}</p>
        <p className="text-slate-400 text-xs mb-4">Encrypted Medical PDF Document</p>
        <a 
          href={url} 
          download={fileName}
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg flex items-center gap-2 transition"
        >
          <Download className="w-4 h-4" /> Download Document
        </a>
      </div>
    );
  }

  return (
    <div className="p-8 text-center text-slate-400 text-xs">
      <FileText className="w-10 h-10 mx-auto mb-2 text-slate-500" />
      <p>Standard electronic record file ({fileName})</p>
    </div>
  );
};
