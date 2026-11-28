import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  MapPin, 
  Search, 
  ShieldAlert, 
  CheckCircle2, 
  AlertCircle,
  Phone,
  Building,
  User,
  Heart,
  FileText,
  Filter,
  Eye,
  Globe,
  Trash2,
  X,
  UserPlus,
  Mail,
  ShieldCheck,
  FileCheck,
  Download,
  Stethoscope,
  TrendingUp,
  AlertTriangle,
  BellRing
} from 'lucide-react';
import { PortalLayout, SafeDocumentPreviewer } from './SharedUI';
import { Theme, CitizenProfile, DoctorProfile, Consultation, DiseaseOutbreak, EmergencySOSAlert } from '../types';
import { Logo } from './Logo';

interface GovernmentPortalProps { 
  theme: Theme; 
  toggleTheme: () => void; 
  onLogout: () => void; 
}

const DEFAULT_CITIZENS: CitizenProfile[] = [
  {
    id: 'MED-884920',
    name: 'Ramesh Kumar',
    age: 32,
    nativeState: 'Bihar',
    nativeCity: 'Patna',
    residingCity: 'Kochi, Kerala',
    exactAddress: 'Marine Drive, Kochi, Kerala 682031',
    latitude: 9.981635,
    longitude: 76.275812,
    aadharNo: '8934-2901-4821',
    dob: '1992-04-12',
    contactNumber: '9876543210',
    mobileNumber: '9876543210',
    emergencyMobileNumber: '9876543219',
    bloodGroup: 'B+',
    medicalReports: [],
    username: 'ramesh',
    password: 'password123'
  },
  {
    id: 'MED-123456',
    name: 'Rajesh Kumar',
    age: 32,
    nativeState: 'Bihar',
    nativeCity: 'Patna',
    residingCity: 'Chennai, Tamil Nadu',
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
    password: 'password123'
  },
  {
    id: 'MED-771239',
    name: 'Pooja Verma',
    age: 27,
    nativeState: 'Uttar Pradesh',
    nativeCity: 'Varanasi',
    residingCity: 'Bengaluru, Karnataka',
    exactAddress: 'Indiranagar 100ft Rd, Bengaluru 560038',
    latitude: 12.978369,
    longitude: 77.640835,
    aadharNo: '4452-1923-8812',
    dob: '1997-09-21',
    contactNumber: '9811223344',
    mobileNumber: '9811223344',
    emergencyMobileNumber: '9811223300',
    bloodGroup: 'A+',
    medicalReports: [],
    username: 'pooja',
    password: 'password123'
  }
];

const DEFAULT_OUTBREAKS: DiseaseOutbreak[] = [
  {
    id: 'OUT-101',
    locality: 'Ernakulam Harbor & Marine Drive',
    city: 'Kochi',
    disease: 'Dengue Fever Serotype 2',
    affectedCount: 28,
    addressQuery: 'Kochi Marine Drive',
    status: 'CRITICAL_OUTBREAK',
    lastUpdated: 'Today'
  },
  {
    id: 'OUT-102',
    locality: 'Thousand Lights West',
    city: 'Chennai',
    disease: 'Seasonal Influenza (H3N2)',
    affectedCount: 19,
    addressQuery: 'Thousand Lights Chennai',
    status: 'WARNING',
    lastUpdated: 'Yesterday'
  },
  {
    id: 'OUT-103',
    locality: 'Whitefield Corridor',
    city: 'Bengaluru',
    disease: 'Gastroenteritis Cluster',
    affectedCount: 14,
    addressQuery: 'Whitefield Bengaluru',
    status: 'MONITORING',
    lastUpdated: '3 days ago'
  }
];

export const GovernmentPortal: React.FC<GovernmentPortalProps> = ({ theme, toggleTheme, onLogout }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeView, setActiveView] = useState('main');
  const [activeTab, setActiveTab] = useState<'surveillance' | 'citizens' | 'doctors' | 'emergency'>('surveillance');
  
  const [citizens, setCitizens] = useState<CitizenProfile[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [outbreaks, setOutbreaks] = useState<DiseaseOutbreak[]>(DEFAULT_OUTBREAKS);
  const [sosAlerts, setSosAlerts] = useState<EmergencySOSAlert[]>([]);
  
  const [searchCitizen, setSearchCitizen] = useState('');
  const [filterState, setFilterState] = useState('ALL');

  useEffect(() => {
    // 1. Initialize citizens
    const stored = JSON.parse(localStorage.getItem('mock_migrants') || '[]');
    if (stored.length === 0) {
      localStorage.setItem('mock_migrants', JSON.stringify(DEFAULT_CITIZENS));
      setCitizens(DEFAULT_CITIZENS);
    } else {
      setCitizens(stored);
    }

    // 2. Initialize doctors
    const storedDocs = JSON.parse(localStorage.getItem('mock_doctors') || '[]');
    setDoctors(storedDocs);

    // 3. Load SOS alerts
    loadAlerts();
  }, []);

  const loadAlerts = () => {
    const alerts: EmergencySOSAlert[] = JSON.parse(localStorage.getItem('medcare360_sos_alerts') || '[]');
    setSosAlerts(alerts);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pass = (e.currentTarget as any).password?.value?.trim();
    if (pass === 'admin123' || pass === 'password123') {
      setIsLoggedIn(true);
    } else {
      alert("Invalid administrative password. Try 'admin123' for demo access.");
    }
  };

  const filteredCitizens = citizens.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchCitizen.toLowerCase()) ||
                          c.id.toLowerCase().includes(searchCitizen.toLowerCase()) ||
                          c.residingCity.toLowerCase().includes(searchCitizen.toLowerCase());
    const matchesState = filterState === 'ALL' || c.nativeState === filterState;
    return matchesSearch && matchesState;
  });

  const uniqueStates = Array.from(new Set(citizens.map(c => c.nativeState))).filter(Boolean);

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
            <span className="text-xs font-semibold text-slate-500">Ministry of Health & Public Surveillance</span>
          </div>
        </header>

        <div className="max-w-md mx-auto px-4 py-16">
          <div className={`p-6 sm:p-8 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white shadow-sm'}`}>
            <div className="mb-6">
              <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">Health Surveillance Console</span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">Public Health Authority</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Epidemic heatmaps, disease clusters, and national practitioner oversight</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Administrative Credential</label>
                <input
                  name="adminId"
                  type="text"
                  required
                  defaultValue="gov_director"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Security Token / Password</label>
                <input
                  name="password"
                  type="password"
                  required
                  defaultValue="admin123"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold rounded-lg transition"
              >
                Enter Health Surveillance Console
              </button>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-slate-500">
                  Demo Pass: <span className="font-mono text-teal-600 dark:text-teal-400 font-semibold">admin123</span>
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
      title="Public Health Authority"
      portalType="GOVERNMENT"
      theme={theme}
      toggleTheme={toggleTheme}
      onLogout={() => setIsLoggedIn(false)}
      activeView={activeView}
      setActiveView={setActiveView}
      userName="Dir. Public Health"
    >
      {/* KPI METRIC STRIP (Anti-Slop: single flat row, tabular numbers) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <span className="text-[11px] text-slate-500 block">Registered Citizens</span>
          <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">{citizens.length}</p>
          <span className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">National Health IDs</span>
        </div>

        <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <span className="text-[11px] text-slate-500 block">Active Outbreak Clusters</span>
          <p className="text-xl font-bold text-red-600 dark:text-red-400 tabular-nums mt-1">{outbreaks.length}</p>
          <span className="text-[10px] text-slate-500">Monitored Localities</span>
        </div>

        <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <span className="text-[11px] text-slate-500 block">Verified Practitioners</span>
          <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">{doctors.length}</p>
          <span className="text-[10px] text-slate-500">Board Registered</span>
        </div>

        <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <span className="text-[11px] text-slate-500 block">Active SOS Signals</span>
          <p className="text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {sosAlerts.filter(a => a.status === 'ACTIVE').length}
          </p>
          <span className="text-[10px] text-slate-500">Realtime Distress Calls</span>
        </div>
      </div>

      {/* TABS */}
      <div className="flex items-center gap-1 p-1 mb-6 bg-slate-200/60 dark:bg-slate-900 rounded-xl w-fit border border-slate-200 dark:border-slate-800 text-xs font-medium">
        <button
          onClick={() => setActiveTab('surveillance')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'surveillance' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Outbreak Surveillance
        </button>
        <button
          onClick={() => setActiveTab('citizens')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'citizens' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Citizen Registry ({citizens.length})
        </button>
        <button
          onClick={() => setActiveTab('doctors')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'doctors' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Medical Officers ({doctors.length})
        </button>
        <button
          onClick={() => setActiveTab('emergency')}
          className={`px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${activeTab === 'emergency' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          SOS Distress Broadcasts ({sosAlerts.length})
        </button>
      </div>

      {/* TAB 1: OUTBREAK SURVEILLANCE */}
      {activeTab === 'surveillance' && (
        <div className="space-y-6">
          <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Active Epidemiological Clusters</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">High-density surveillance for vector-borne and communicable illnesses</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="pb-2.5 font-semibold">Cluster Code</th>
                    <th className="pb-2.5 font-semibold">City / Locality</th>
                    <th className="pb-2.5 font-semibold">Condition</th>
                    <th className="pb-2.5 font-semibold text-right">Confirmed Cases</th>
                    <th className="pb-2.5 font-semibold text-right">Risk Level</th>
                    <th className="pb-2.5 font-semibold text-right">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {outbreaks.map(o => (
                    <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 font-mono font-medium text-slate-700 dark:text-slate-300">{o.id}</td>
                      <td className="py-3 font-semibold text-slate-900 dark:text-white">{o.locality}, {o.city}</td>
                      <td className="py-3 text-slate-700 dark:text-slate-300">{o.disease}</td>
                      <td className="py-3 font-mono font-bold text-slate-900 dark:text-white text-right tabular-nums">{o.affectedCount}</td>
                      <td className="py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          o.status === 'CRITICAL_OUTBREAK' 
                            ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/60'
                            : o.status === 'WARNING'
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          {o.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 text-slate-500 text-right">{o.lastUpdated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CITIZEN REGISTRY */}
      {activeTab === 'citizens' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">National Citizen Health Registry</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Comprehensive citizen roster with portable health cards</p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search citizen or city..."
                value={searchCitizen}
                onChange={e => setSearchCitizen(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              />

              <select
                value={filterState}
                onChange={e => setFilterState(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              >
                <option value="ALL" className="bg-white dark:bg-slate-900">All States</option>
                {uniqueStates.map(s => (
                  <option key={s} value={s} className="bg-white dark:bg-slate-900">{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="pb-2.5 font-semibold">Health ID</th>
                  <th className="pb-2.5 font-semibold">Citizen Name</th>
                  <th className="pb-2.5 font-semibold">Age</th>
                  <th className="pb-2.5 font-semibold">Blood</th>
                  <th className="pb-2.5 font-semibold">Jurisdiction</th>
                  <th className="pb-2.5 font-semibold">Contact</th>
                  <th className="pb-2.5 font-semibold">Emergency SOS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredCitizens.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 font-mono font-medium text-teal-600 dark:text-teal-400">{c.id}</td>
                    <td className="py-3 font-semibold text-slate-900 dark:text-white">{c.name}</td>
                    <td className="py-3 tabular-nums">{c.age}</td>
                    <td className="py-3 font-bold text-red-600 dark:text-red-400">{c.bloodGroup}</td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">{c.residingCity}</td>
                    <td className="py-3 font-mono text-slate-600 dark:text-slate-400">{c.contactNumber || c.mobileNumber}</td>
                    <td className="py-3 font-mono text-red-600 dark:text-red-400 font-semibold">{c.emergencyMobileNumber}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DOCTORS */}
      {activeTab === 'doctors' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Registered Healthcare Practitioners</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Physicians accredited to issue electronic prescriptions</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {doctors.map(d => (
              <div key={d.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{d.name}</h4>
                    <p className="text-[11px] text-teal-600 dark:text-teal-400 font-medium">{d.specialization}</p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{d.id}</span>
                </div>
                <div className="text-[11px] text-slate-500 space-y-1 pt-1 border-t border-slate-200 dark:border-slate-700/60">
                  <p>Consultations Conducted: <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{d.patientsTreated || 0}</strong></p>
                  <p>Contact: <span className="font-mono">{d.contactNumber || 'N/A'}</span></p>
                  <p className="truncate">Facility: {d.address || 'Apollo / Government General'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SOS DISTRESS BROADCASTS */}
      {activeTab === 'emergency' && (
        <div className={`p-6 rounded-2xl border space-y-4 ${theme === 'dark' ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-white'}`}>
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Emergency SOS Distress Broadcast Registry</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Real-time alerts triggered by citizens requiring immediate emergency intervention</p>
          </div>

          {sosAlerts.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
              <p>No active SOS alerts. All emergency calls resolved.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sosAlerts.map(alert => (
                <div 
                  key={alert.id}
                  className="p-4 rounded-xl border border-red-200 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-red-600 dark:text-red-400 font-mono">{alert.id}</span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{alert.patientName}</span>
                      <span className="text-[10px] bg-red-200 dark:bg-red-900/60 text-red-800 dark:text-red-200 px-1.5 py-0.2 rounded font-bold">
                        {alert.bloodGroup}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Location: <strong className="text-slate-800 dark:text-slate-200">{alert.location}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      Patient Phone: {alert.patientPhone} · Emergency Line: {alert.emergencyPhone}
                    </p>
                  </div>

                  <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                    {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
};
