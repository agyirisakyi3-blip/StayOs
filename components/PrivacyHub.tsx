
import React, { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  FileText,
  Clock,
  Trash2,
  CheckCircle,
  XCircle,
  Download,
  Eye,
  EyeOff,
  AlertTriangle,
  Search,
  UserX,
  CheckSquare,
  Square,
  RefreshCw,
  BarChart3,
  ListChecks,
  Database,
  ShieldAlert,
  Activity
} from 'lucide-react';
import { Guest, AuditLog, ConsentRecord, PrivacyRequest, DataRetentionPolicy, RetentionReport, PrivacyMetrics, Language, StaffMember, UserRole } from '../types';
import { dbService } from '../services/dbService';
import { privacyService } from '../services/privacyService';
import { TRANSLATIONS } from '../constants';

interface PrivacyHubProps {
  guests: Guest[];
  staff: StaffMember[];
  currentUser: StaffMember;
  language: Language;
}

type Tab = 'overview' | 'guest-privacy' | 'consent' | 'audit' | 'retention';

const PrivacyHub: React.FC<PrivacyHubProps> = ({ guests, staff, currentUser, language }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [metrics, setMetrics] = useState<PrivacyMetrics | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [privacyRequests, setPrivacyRequests] = useState<PrivacyRequest[]>([]);
  const [retentionPolicies, setRetentionPolicies] = useState<DataRetentionPolicy[]>([]);
  const [retentionReport, setRetentionReport] = useState<RetentionReport[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMasked, setShowMasked] = useState(true);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [guestConsents, setGuestConsents] = useState<ConsentRecord[]>([]);
  const [anonymizing, setAnonymizing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const companyId = 'stayos';
    const [m, al, cr, pr, rp, rr] = await Promise.all([
      privacyService.getMetrics(companyId),
      dbService.getAll<AuditLog>('audit_logs', companyId),
      dbService.getAll<ConsentRecord>('consent_records', companyId),
      dbService.getAll<PrivacyRequest>('privacy_requests', companyId),
      dbService.getAll<DataRetentionPolicy>('retention_policies', companyId),
      privacyService.getRetentionReport(companyId),
    ]);
    setMetrics(m);
    setAuditLogs(al);
    setConsents(cr);
    setPrivacyRequests(pr);
    setRetentionPolicies(rp);
    setRetentionReport(rr);
  };

  const handleGuestSelect = async (guest: Guest) => {
    setSelectedGuest(guest);
    const gc = await privacyService.getConsentForGuest(guest.id, 'stayos');
    setGuestConsents(gc);
  };

  const handleAnonymize = async (guest: Guest) => {
    if (!window.confirm(t('confirmAnonymize'))) return;
    setAnonymizing(true);
    await privacyService.anonymizeGuest(guest.id, 'stayos', currentUser.id, currentUser.name);
    await loadData();
    setSelectedGuest(null);
    setAnonymizing(false);
  };

  const handleConsentToggle = async (consent: ConsentRecord) => {
    const updated = await dbService.update<ConsentRecord>('consent_records', consent.id, { granted: !consent.granted }, 'stayos');
    if (updated) {
      setGuestConsents(prev => prev.map(c => c.id === consent.id ? updated : c));
      setConsents(prev => prev.map(c => c.id === consent.id ? updated : c));
    }
  };

  const handleStatusChange = async (req: PrivacyRequest, status: PrivacyRequest['status']) => {
    const updated = await privacyService.updatePrivacyRequest(req.id, { status }, 'stayos');
    if (updated) {
      setPrivacyRequests(prev => prev.map(r => r.id === req.id ? updated : r));
      await loadData();
    }
  };

  const handlePolicyUpdate = async (policy: DataRetentionPolicy, updates: Partial<DataRetentionPolicy>) => {
    const updated = await privacyService.updateRetentionPolicy(policy.id, updates, 'stayos');
    if (updated) {
      setRetentionPolicies(prev => prev.map(p => p.id === policy.id ? updated : p));
    }
  };

  const tabItems: { id: Tab; label: string; icon: any }[] = [
    { id: 'overview', label: t('privacyOverview'), icon: Shield },
    { id: 'guest-privacy', label: t('guestPrivacy'), icon: Users },
    { id: 'consent', label: t('consentManagement'), icon: CheckSquare },
    { id: 'audit', label: t('auditLog'), icon: FileText },
    { id: 'retention', label: t('dataRetention'), icon: Clock },
  ];

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      open: 'bg-amber-50 text-amber-700 border-amber-200',
      in_progress: 'bg-blue-50 text-blue-700 border-blue-200',
      completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    };
    return styles[status] || 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const getActionColor = (action: string) => {
    const colors: Record<string, string> = {
      CREATE: 'text-emerald-500 bg-emerald-50',
      UPDATE: 'text-blue-500 bg-blue-50',
      DELETE: 'text-rose-500 bg-rose-50',
      LOGIN: 'text-indigo-500 bg-indigo-50',
      LOGOUT: 'text-slate-500 bg-slate-50',
      ACCESS: 'text-amber-500 bg-amber-50',
      PASSWORD_RESET: 'text-purple-500 bg-purple-50',
      ANONYMIZE: 'text-rose-500 bg-rose-50',
      CONSENT_CHANGE: 'text-teal-500 bg-teal-50',
    };
    return colors[action] || 'text-slate-500 bg-slate-50';
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap gap-1 shadow-sm">
        {tabItems.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fade-in-up">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: t('totalGuests'), value: metrics?.totalGuests || 0, icon: Users, color: 'from-indigo-500 to-indigo-600' },
              { label: t('consentRate'), value: `${metrics?.consentRate || 0}%`, icon: CheckCircle, color: 'from-emerald-500 to-emerald-600' },
              { label: t('openRequests'), value: metrics?.openRequests || 0, icon: AlertTriangle, color: 'from-amber-500 to-amber-600' },
              { label: t('expiringRecords'), value: metrics?.expiringRecords || 0, icon: Clock, color: 'from-blue-500 to-blue-600' },
              { label: t('pastRetention'), value: metrics?.pastRetention || 0, icon: Trash2, color: 'from-rose-500 to-rose-600' },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5" style={{ animationDelay: `${i * 0.05}s` }}>
                  <div className={`w-10 h-10 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center mb-3 shadow-lg`}>
                    <Icon size={20} className="text-white" />
                  </div>
                  <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">{stat.label}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Privacy Requests Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <ListChecks size={20} className="text-indigo-500" />
                Active Privacy Requests
              </h3>
              {privacyRequests.filter(r => r.status === 'open' || r.status === 'in_progress').length > 0 ? (
                <div className="space-y-3">
                  {privacyRequests.filter(r => r.status === 'open' || r.status === 'in_progress').map(req => (
                    <div key={req.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <p className="text-sm font-bold text-slate-800">{req.guestName}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border ${getStatusBadge(req.status)}">{req.type.replace('_', ' ')}</span>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border ${getStatusBadge(req.status)}`}>{req.status.replace('_', ' ')}</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">{new Date(req.requestedAt).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 text-center py-8">No active requests</p>
              )}
            </div>

            {/* Retention Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Database size={20} className="text-emerald-500" />
                Data Retention Overview
              </h3>
              {retentionReport.length > 0 ? (
                <div className="space-y-3">
                  {retentionReport.map(r => (
                    <div key={r.dataType} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <p className="text-sm font-bold text-slate-800 capitalize">{r.dataType}</p>
                        <p className="text-[10px] text-slate-400 font-medium">{r.retentionDays} day retention</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-800">{r.totalRecords}</p>
                        {r.pastRetention > 0 && (
                          <p className="text-[10px] font-bold text-rose-500">{r.pastRetention} overdue</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 text-center py-8">No data available</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Guest Privacy Tab */}
      {activeTab === 'guest-privacy' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up">
          {/* Guest List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm lg:col-span-1">
            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  placeholder="Search guests..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>
            <div className="overflow-y-auto max-h-[500px]">
              {guests
                .filter(g => g.name.toLowerCase().includes(searchQuery.toLowerCase()) || g.email.toLowerCase().includes(searchQuery.toLowerCase()))
                .map(guest => {
                  const masked = showMasked ? guest : privacyService.maskGuest(guest, currentUser.permissionRole);
                  return (
                    <button
                      key={guest.id}
                      onClick={() => handleGuestSelect(guest)}
                      className={`w-full p-4 flex items-center gap-3 border-b border-slate-50 hover:bg-slate-50 transition-all text-left ${
                        selectedGuest?.id === guest.id ? 'bg-indigo-50/50' : ''
                      }`}
                    >
                      <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold shrink-0">
                        {guest.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{masked.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{masked.email}</p>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Guest Details */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
            {selectedGuest ? (
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-slate-900">Guest Privacy Profile</h3>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setShowMasked(!showMasked)}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-all"
                    >
                      {showMasked ? <EyeOff size={14} /> : <Eye size={14} />}
                      {showMasked ? 'Masked View' : 'Full Data'}
                    </button>
                    <button
                      onClick={() => handleAnonymize(selectedGuest)}
                      disabled={anonymizing}
                      className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all disabled:opacity-50"
                    >
                      <UserX size={14} />
                      {t('anonymizeGuest')}
                    </button>
                  </div>
                </div>

                {/* PII Data Display */}
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Full Name', field: 'name', value: showMasked ? privacyService.maskGuest(selectedGuest, currentUser.permissionRole).name : selectedGuest.name },
                    { label: 'Email', field: 'email', value: showMasked ? privacyService.maskGuest(selectedGuest, currentUser.permissionRole).email : selectedGuest.email },
                    { label: 'Phone', field: 'phone', value: showMasked ? privacyService.maskGuest(selectedGuest, currentUser.permissionRole).phone : selectedGuest.phone },
                    { label: 'Location', field: 'location', value: showMasked ? privacyService.maskGuest(selectedGuest, currentUser.permissionRole).location : selectedGuest.location },
                    { label: 'Document ID', field: 'documentId', value: showMasked ? privacyService.maskGuest(selectedGuest, currentUser.permissionRole).documentId : selectedGuest.documentId },
                    { label: 'Nationality', field: 'nationality', value: showMasked ? privacyService.maskGuest(selectedGuest, currentUser.permissionRole).nationality : selectedGuest.nationality },
                  ].map(({ label, field, value }) => {
                    const classification = privacyService.classifyField(field);
                    const canView = privacyService.canViewField(currentUser.permissionRole, classification);
                    return (
                      <div key={field} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
                          <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                            classification === 'restricted' ? 'bg-rose-100 text-rose-600' :
                            classification === 'sensitive' ? 'bg-amber-100 text-amber-600' :
                            'bg-slate-100 text-slate-500'
                          }`}>{classification}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-800">{canView || !showMasked ? value : '***'}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Consents for this guest */}
                <div>
                  <h4 className="text-sm font-black text-slate-700 mb-3">Communication Consents</h4>
                  {guestConsents.length > 0 ? (
                    <div className="space-y-2">
                      {guestConsents.map(c => (
                        <div key={c.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <div className="flex items-center gap-3">
                            <button onClick={() => handleConsentToggle(c)} className="transition-all duration-200 hover:scale-110">
                              {c.granted ? <CheckSquare size={20} className="text-emerald-500" /> : <Square size={20} className="text-slate-300" />}
                            </button>
                            <div>
                              <p className="text-sm font-bold text-slate-800 capitalize">{c.type.replace(/_/g, ' ')}</p>
                              <p className="text-[10px] text-slate-400">Source: {c.source} • {new Date(c.timestamp).toLocaleDateString()}</p>
                            </div>
                          </div>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${c.granted ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                            {c.granted ? 'Granted' : 'Denied'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400 italic">No consent records found</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-slate-300">
                <Users size={48} className="mb-4 opacity-20" />
                <p className="font-bold text-slate-400">Select a guest to view privacy details</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Consent Management Tab */}
      {activeTab === 'consent' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm animate-fade-in-up">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900">{t('consentManagement')}</h3>
            <button onClick={loadData} className="p-2 text-slate-400 hover:text-indigo-600 rounded-xl hover:bg-slate-50 transition-all">
              <RefreshCw size={18} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="text-left p-4">Guest</th>
                  <th className="text-left p-4">Type</th>
                  <th className="text-left p-4">Status</th>
                  <th className="text-left p-4">Source</th>
                  <th className="text-left p-4">Date</th>
                </tr>
              </thead>
              <tbody>
                {consents.map(c => {
                  const guest = guests.find(g => g.id === c.guestId);
                  return (
                    <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center text-xs font-bold">
                            {guest?.name?.charAt(0) || '?'}
                          </div>
                          <span className="text-sm font-bold text-slate-800">{guest?.name || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-slate-700 capitalize">{c.type.replace(/_/g, ' ')}</td>
                      <td className="p-4">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${c.granted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                          {c.granted ? 'Granted' : 'Denied'}
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-600 capitalize">{c.source.replace(/_/g, ' ')}</td>
                      <td className="p-4 text-sm text-slate-500">{new Date(c.timestamp).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm animate-fade-in-up">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900">{t('auditLog')}</h3>
            <span className="text-[10px] font-bold text-slate-400">{auditLogs.length} events</span>
          </div>
          {auditLogs.length > 0 ? (
            <div className="divide-y divide-slate-50">
              {auditLogs.slice().reverse().map((log, i) => (
                <div key={log.id} className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors animate-fade-in" style={{ animationDelay: `${i * 0.02}s` }}>
                  <div className={`p-2 rounded-xl ${getActionColor(log.action)}`}>
                    <ShieldAlert size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded border ${getActionColor(log.action)}">{log.action}</span>
                      <span className="text-sm font-bold text-slate-800">{log.userName}</span>
                      <span className="text-xs text-slate-400">on {log.resource}</span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">{log.details}</p>
                    <p className="text-[9px] text-slate-400 mt-1">{new Date(log.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-300">
              <FileText size={48} className="mx-auto mb-4 opacity-20" />
              <p className="font-bold text-slate-400">{t('noAuditLogs')}</p>
            </div>
          )}
        </div>
      )}

      {/* Data Retention Tab */}
      {activeTab === 'retention' && (
        <div className="space-y-6 animate-fade-in-up">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Policies */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-black text-slate-900">{t('retentionPolicy')}</h3>
              </div>
              <div className="divide-y divide-slate-50">
                {retentionPolicies.map(policy => (
                  <div key={policy.id} className="p-5 space-y-3 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-800 capitalize">{policy.dataType.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{policy.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase">{t('retentionDays')}:</span>
                        <input
                          type="number"
                          value={policy.retentionDays}
                          onChange={e => handlePolicyUpdate(policy, { retentionDays: parseInt(e.target.value) || 0 })}
                          className="w-20 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 text-center focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={policy.autoPurge}
                          onChange={e => handlePolicyUpdate(policy, { autoPurge: e.target.checked })}
                          className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-[10px] font-black text-slate-400 uppercase">{t('autoPurge')}</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Retention Report */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-black text-slate-900">{t('recordsCount')}</h3>
              </div>
              <div className="divide-y divide-slate-50">
                {retentionReport.map(r => {
                  const maxTotal = Math.max(...retentionReport.map(x => x.totalRecords), 1);
                  return (
                    <div key={r.dataType} className="p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-800 capitalize">{r.dataType.replace(/_/g, ' ')}</p>
                        <p className="text-sm font-bold text-slate-900">{r.totalRecords} records</p>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-500" style={{ width: `${(r.totalRecords / maxTotal) * 100}%` }} />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-medium text-slate-400">
                        <span>{r.retentionDays} day retention</span>
                        {r.pastRetention > 0 && (
                          <span className="text-rose-500 font-bold">{r.pastRetention} overdue</span>
                        )}
                        {r.expiringSoon > 0 && (
                          <span className="text-amber-500 font-bold">{r.expiringSoon} expiring soon</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrivacyHub;
