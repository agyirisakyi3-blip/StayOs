
import React, { useState, useEffect } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Activity,
  AlertTriangle,
  Clock,
  Ban,
  Lock,
  Eye,
  EyeOff,
  RefreshCw,
  Search,
  Server,
  UserCheck,
  FileText,
  Globe,
  Terminal,
  Key,
} from 'lucide-react';
import { StaffMember, Language } from '../types';
import { authService } from '../services/authService';
import { dbService } from '../services/dbService';
import { TRANSLATIONS } from '../constants';

interface SecurityDashboardProps {
  currentUser: StaffMember;
  language: Language;
}

const SecurityDashboard: React.FC<SecurityDashboardProps> = ({ currentUser, language }) => {
  const t = (key: string) => TRANSLATIONS[language][key] || key;
  const [activeTab, setActiveTab] = useState<'overview' | 'events' | 'settings'>('overview');
  const [sessionInfo, setSessionInfo] = useState(authService.getLoginAttemptInfo());
  const [securityLogs, setSecurityLogs] = useState<any[]>([]);

  useEffect(() => {
    loadSecurityLogs();
    const interval = setInterval(() => {
      setSessionInfo(authService.getLoginAttemptInfo());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadSecurityLogs = async () => {
    const logs = await dbService.getAll<any>('security_logs', 'stayos');
    setSecurityLogs(logs);
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Shield },
    { id: 'events', label: 'Security Events', icon: Activity },
    { id: 'settings', label: 'Protection Status', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Tab Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap gap-1 shadow-sm">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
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

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Session Status', value: sessionInfo.locked ? 'Locked' : 'Active', icon: Lock, color: sessionInfo.locked ? 'from-rose-500 to-rose-600' : 'from-emerald-500 to-emerald-600' },
              { label: 'Failed Attempts', value: sessionInfo.recentAttempts.toString(), icon: AlertTriangle, color: sessionInfo.recentAttempts > 3 ? 'from-rose-500 to-rose-600' : 'from-amber-500 to-amber-600' },
              { label: 'CSRF Protection', value: 'Active', icon: ShieldCheck, color: 'from-indigo-500 to-indigo-600' },
              { label: 'Session Timeout', value: '8 hours', icon: Clock, color: 'from-blue-500 to-blue-600' },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all" style={{ animationDelay: `${i * 0.05}s` }}>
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
            {/* Protection Measures */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <ShieldCheck size={20} className="text-emerald-500" />
                Active Protections
              </h3>
              <div className="space-y-3">
                {[
                  { name: 'API Authentication', status: true, desc: 'Session token required for all API requests' },
                  { name: 'Brute Force Protection', status: true, desc: '5 max attempts, progressive delays, 15min lockout' },
                  { name: 'CSRF Tokens', status: true, desc: 'Cryptographically generated per-session tokens' },
                  { name: 'Content Security Policy', status: true, desc: 'CSP headers and meta tag restrict resource loading' },
                  { name: 'Rate Limiting', status: true, desc: '200 req/15min global, 10 req/15min for auth' },
                  { name: 'Input Sanitization', status: true, desc: 'XSS, SQL/NoSQL injection, dangerous protocol filtering' },
                  { name: 'CORS Lockdown', status: true, desc: 'Only localhost:3000 allowed' },
                  { name: 'Session Timeout', status: true, desc: '8-hour automatic session expiry' },
                  { name: 'Audit Logging', status: true, desc: 'All auth events logged to audit trail' },
                  { name: 'Data Classification', status: true, desc: 'PII masking based on role-based access' },
                ].map((p, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className={`p-1 rounded-lg ${p.status ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                      <ShieldCheck size={14} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-800">{p.name}</p>
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${p.status ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                          {p.status ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{p.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Security Events */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Activity size={20} className="text-indigo-500" />
                  Recent Security Events
                </h3>
                <button onClick={loadSecurityLogs} className="p-2 text-slate-400 hover:text-indigo-600 rounded-xl hover:bg-slate-50 transition-all">
                  <RefreshCw size={16} />
                </button>
              </div>
              {securityLogs.length > 0 ? (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {securityLogs.slice().reverse().slice(0, 20).map((log, i) => (
                    <div key={log.id || i} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className={`p-1.5 rounded-lg ${
                        log.severity === 'critical' ? 'bg-rose-100 text-rose-600' :
                        log.severity === 'warning' ? 'bg-amber-100 text-amber-600' :
                        'bg-slate-100 text-slate-500'
                      }`}>
                        <ShieldAlert size={12} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800">{log.event || log.action}</p>
                        {log.details && <p className="text-[10px] text-slate-500 truncate">{typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}</p>}
                        <p className="text-[9px] text-slate-400 mt-0.5">{log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-300">
                  <Shield size={40} className="mx-auto mb-3 opacity-20" />
                  <p className="text-xs font-bold text-slate-400">No security events logged yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Security Events */}
      {activeTab === 'events' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-lg font-black text-slate-900">Security Event Log</h3>
            <span className="text-[10px] font-bold text-slate-400">{securityLogs.length} events</span>
          </div>
          {securityLogs.length > 0 ? (
            <div className="divide-y divide-slate-50">
              {securityLogs.slice().reverse().map((log, i) => (
                <div key={log.id || i} className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                  <div className={`p-2 rounded-xl ${
                    log.severity === 'critical' ? 'bg-rose-50 text-rose-600' :
                    log.severity === 'warning' ? 'bg-amber-50 text-amber-600' :
                    'bg-slate-50 text-slate-500'
                  }`}>
                    <Activity size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                        log.severity === 'critical' ? 'bg-rose-50 text-rose-700' :
                        log.severity === 'warning' ? 'bg-amber-50 text-amber-700' :
                        'bg-slate-50 text-slate-600'
                      }`}>
                        {log.event || 'UNKNOWN'}
                      </span>
                      {log.severity && (
                        <span className="text-[9px] font-bold text-slate-400 uppercase">{log.severity}</span>
                      )}
                    </div>
                    {log.details && (
                      <p className="text-xs text-slate-500 mt-1 font-mono">
                        {typeof log.details === 'string' ? log.details.substring(0, 200) : JSON.stringify(log.details).substring(0, 200)}
                      </p>
                    )}
                    <p className="text-[10px] text-slate-400 mt-1">
                      {log.timestamp ? new Date(log.timestamp).toLocaleString() : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-300">
              <Terminal size={48} className="mx-auto mb-4 opacity-20" />
              <p className="font-bold text-slate-400">No security events recorded</p>
              <p className="text-xs text-slate-400 mt-2">Security events appear here as they occur</p>
            </div>
          )}
        </div>
      )}

      {/* Protection Status */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Server size={20} className="text-indigo-500" />
              Server Security
            </h3>
            <div className="space-y-3">
              {[
                { name: 'Helmet Headers', value: 'Configured', desc: 'CSP, X-Frame-Options, HSTS, X-Content-Type-Options' },
                { name: 'CORS', value: 'Restricted', desc: 'Only http://localhost:3000, http://127.0.0.1:3000' },
                { name: 'Rate Limiting', value: 'Active', desc: '200 requests/15min global, 10/15min for auth' },
                { name: 'Body Size Limit', value: '100KB', desc: 'Request body limited to prevent DOS attacks' },
                { name: 'Table Whitelist', value: 'Active', desc: 'Only predefined table names accepted in API' },
                { name: 'Auth Middleware', value: 'Active', desc: 'All API routes require valid session token' },
              ].map((s, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-sm font-bold text-slate-800">{s.name}</p>
                    <p className="text-[10px] text-slate-500">{s.desc}</p>
                  </div>
                  <span className="text-[10px] font-black px-2 py-1 bg-emerald-50 text-emerald-700 rounded-lg">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <UserCheck size={20} className="text-emerald-500" />
              Authentication Security
            </h3>
            <div className="space-y-3">
              {[
                { name: 'Password Hashing', value: 'SHA-256 + Salt', desc: 'Per-password random salt, v1 format' },
                { name: 'Brute Force Protection', value: '5 Strikes', desc: '5 failed attempts = 15min lockout, progressive delays' },
                { name: 'Session Management', value: '8h Timeout', desc: 'Auto-expire, stored in localStorage with expiry check' },
                { name: 'CSRF Protection', value: 'Active', desc: 'Per-session crypto-random tokens' },
                { name: 'Password Validation', value: '8+ chars', desc: 'Uppercase, lowercase, digit, special char required' },
                { name: 'Password Reset', value: 'Secure', desc: 'Crypto-random tokens, 15min expiry, no email enumeration' },
              ].map((s, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-sm font-bold text-slate-800">{s.name}</p>
                    <p className="text-[10px] text-slate-500">{s.desc}</p>
                  </div>
                  <span className="text-[10px] font-black px-2 py-1 bg-emerald-50 text-emerald-700 rounded-lg">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm lg:col-span-2">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Key size={20} className="text-amber-500" />
              Data Protection
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { name: 'Input Sanitization', desc: 'XSS, SQL injection, NoSQL injection, dangerous protocol filtering, prototype pollution prevention' },
                { name: 'Data Classification', desc: 'PII fields classified as RESTRICTED, SENSITIVE, INTERNAL, or PUBLIC with access level enforcement' },
                { name: 'Audit Trail', desc: 'All CREATE, UPDATE, DELETE, LOGIN, LOGOUT, and ACCESS events logged with user attribution' },
                { name: 'Right to Erasure', desc: 'Guest data anonymization with full audit trail of erasure requests' },
                { name: 'Consent Management', desc: 'Granular opt-in/opt-out tracking for marketing, data processing, and service communications' },
                { name: 'Data Retention', desc: 'Configurable retention policies with auto-purge and overdue data alerts' },
              ].map((d, i) => (
                <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-sm font-bold text-slate-800 mb-1">{d.name}</p>
                  <p className="text-[11px] text-slate-500">{d.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SecurityDashboard;
