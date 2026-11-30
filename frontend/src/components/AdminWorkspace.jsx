import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BellRing,
  Brain,
  CheckCircle2,
  Database,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import { api } from '../api';
import AnimatedNumber from './AnimatedNumber';

const ROLE_OPTIONS = ['Admin', 'Kitchen Manager', 'Chef', 'NGO Coordinator'];

const ROLE_BADGE_STYLES = {
  Admin: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Kitchen Manager': 'bg-teal-50 text-teal-800 border-teal-200',
  Chef: 'bg-amber-50 text-amber-800 border-amber-200',
  'NGO Coordinator': 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const PORTAL_ISOLATION_SPEC = [
  {
    role: 'Admin',
    portal: 'Admin Control & Governance',
    scope: 'Role RBAC, User Directory, AI Retraining, System Telemetry & Audit',
  },
  {
    role: 'Kitchen Manager',
    portal: 'Kitchen Operations Portal',
    scope: 'Demand Forecast, Two-Stage Cooking, Customer Alerts & NGO Dispatch',
  },
  {
    role: 'Chef',
    portal: 'Kitchen Prep Display (KDS)',
    scope: 'Line Batch Execution, Dish-Shortage Escalations & Leftover Handover',
  },
  {
    role: 'NGO Coordinator',
    portal: 'Surplus Rescue Partner Portal',
    scope: 'Verified Food Safety Claims, Dispatch Tracking & Partner Hub Capacity',
  },
];

export default function AdminWorkspace({
  initialTab = 'system',
  currentUser,
  health,
  overview,
  alerts = [],
  onTabChange,
  onOpenKitchenAlerts,
  onResetDemo,
  resetting = false,
  onDataUpdated,
}) {
  const [subTab, setSubTab] = useState(initialTab);
  const [usersData, setUsersData] = useState({ users: [], total: 0, role_counts: {} });
  const [modelRuns, setModelRuns] = useState([]);
  const [emailStatus, setEmailStatus] = useState(null);
  const [redistributions, setRedistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [busyUserId, setBusyUserId] = useState('');
  const [retraining, setRetraining] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  const loadAdminConsole = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rRes, eRes, dRes] = await Promise.all([
        api.getAdminUsers(),
        api.getModelRuns(),
        api.emailStatus().catch(() => null),
        api.getRedistributions(),
      ]);
      setUsersData({
        users: uRes.users || [],
        total: uRes.total || 0,
        role_counts: uRes.role_counts || {},
      });
      setModelRuns(rRes.runs || []);
      setEmailStatus(eRes);
      setRedistributions(dRes.redistributions || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load Admin console data.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminConsole();
  }, [loadAdminConsole]);

  const handleRoleChange = async (user, nextRole) => {
    if (user.role === nextRole) return;
    setBusyUserId(user.user_id);
    setFeedback(null);
    try {
      const res = await api.updateAdminUserRole(user.user_id, nextRole);
      setUsersData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.user_id === user.user_id ? res.user : u)),
      }));
      setFeedback({
        type: 'success',
        text: `Updated ${user.name}'s access role to ${nextRole}.`,
      });
      await loadAdminConsole();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not update role.' });
    } finally {
      setBusyUserId('');
    }
  };

  const handleDeleteUser = async (user) => {
    setBusyUserId(user.user_id);
    setFeedback(null);
    try {
      await api.deleteAdminUser(user.user_id);
      setFeedback({ type: 'success', text: `Removed user account ${user.email}.` });
      await loadAdminConsole();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not remove user.' });
    } finally {
      setBusyUserId('');
    }
  };

  const handleRetrain = async () => {
    setRetraining(true);
    setFeedback(null);
    try {
      const res = await api.retrainModels();
      setFeedback({
        type: 'success',
        text: `Forecast model retrained cleanly (v${res.model_run?.model_version ?? ''}).`,
      });
      await loadAdminConsole();
      if (onDataUpdated) await onDataUpdated();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Model retraining failed.' });
    } finally {
      setRetraining(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (usersData.users || []).filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.organization?.toLowerCase().includes(q)
      );
    });
  }, [usersData.users, searchQuery, roleFilter]);

  const mlStats = health?.ml_engine || {};
  const kpis = overview?.kpis || {};
  const pendingAlertsCount = alerts.filter((a) => a.status === 'Pending Manager').length;

  return (
    <div className="space-y-6">
      {/* Admin Hero Governance Banner */}
      <section className="module-banner">
        <div className="absolute inset-0 hero-grid-overlay pointer-events-none opacity-65" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold uppercase tracking-wider text-teal-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              System Admin &amp; Governance Console
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Platform Access, AI Health &amp; Audit Control
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Dedicated administrator workspace isolated from kitchen floor operations. Manage institutional user roles,
              audit demand model performance, and monitor live compliance logs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadAdminConsole}
              disabled={loading}
              className="btn-secondary !bg-white/10 !text-white !border-white/20 hover:!bg-white/15"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Telemetry
            </button>
            <button
              type="button"
              onClick={handleRetrain}
              disabled={retraining}
              className="btn-primary !bg-teal-500 hover:!bg-teal-400 !text-slate-950 font-bold"
            >
              <Brain className={`w-4 h-4 ${retraining ? 'animate-pulse' : ''}`} />
              {retraining ? 'Retraining AI...' : 'Retrain AI Model'}
            </button>
            {onResetDemo && (
              <button
                type="button"
                onClick={onResetDemo}
                disabled={resetting}
                className="btn-secondary !bg-amber-500/15 !text-amber-200 !border-amber-400/30 hover:!bg-amber-500/25"
              >
                <RotateCcw className={`w-4 h-4 ${resetting ? 'animate-spin' : ''}`} />
                Reset Sandbox
              </button>
            )}
          </div>
        </div>

        {/* Sub-navigation strip inside console */}
        <div className="relative mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'system', label: 'System Console', icon: Activity },
              { id: 'users', label: `Users & Roles (${usersData.total || 0})`, icon: Users },
              { id: 'ml', label: `AI Engine (${modelRuns.length})`, icon: Brain },
              { id: 'audit', label: `Audit & Alerts (${alerts.length})`, icon: Shield },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = subTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSubTab(tab.id);
                    onTabChange?.(tab.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] text-slate-300 flex items-center gap-2">
            <span>Signed in as</span>
            <strong className="text-white">{currentUser?.name || 'Admin'}</strong>
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-300/30 text-indigo-100 font-semibold">
              {currentUser?.role}
            </span>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-teal-50 border-teal-200 text-teal-900'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SYSTEM CONSOLE */}
      {subTab === 'system' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="stat-card">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Verified Accounts</span>
                <Users className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 stat-value mt-2">
                <AnimatedNumber value={usersData.total || 0} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {usersData.role_counts?.Admin || 0} Admin &bull;{' '}
                {usersData.role_counts?.['Kitchen Manager'] || 0} Manager &bull;{' '}
                {usersData.role_counts?.Chef || 0} Chef &bull;{' '}
                {usersData.role_counts?.['NGO Coordinator'] || 0} NGO
              </p>
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>AI Forecast Model</span>
                <Brain className="w-4 h-4 text-teal-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 stat-value mt-2">
                v{mlStats.model_version ?? 1}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {mlStats.metrics?.ensemble?.mae
                  ? `MAE ${mlStats.metrics.ensemble.mae} meals`
                  : 'Trained & ready'}{' '}
                &bull;{' '}
                {mlStats.metrics?.ensemble?.r2
                  ? `R² ${mlStats.metrics.ensemble.r2}`
                  : 'XGBoost + RF'}
              </p>
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Data Store &amp; OTP Relay</span>
                <Database className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-lg font-extrabold text-slate-900 mt-2">
                {health?.database?.mode === 'mongodb' ? 'MongoDB Live' : 'Local JSON Store'}
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {emailStatus?.configured ? 'SMTP relay active' : 'SMTP demo fallback'}
              </p>
            </div>

            <div className="stat-card">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Compliance &amp; Surplus</span>
                <Truck className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900 stat-value mt-2">
                <AnimatedNumber value={kpis.active_ngo_partners ?? kpis.ngo_partners_count ?? 6} suffix=" NGOs" />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                <AnimatedNumber value={kpis.meals_redistributed ?? kpis.meals_rescued_total ?? 0} /> rescued &bull;{' '}
                {pendingAlertsCount} open alerts
              </p>
            </div>
          </div>

          {/* Dedicated Role Isolation Overview */}
          <div className="card-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Strict Four-Role Interface Architecture
                </h2>
                <p className="text-xs text-slate-500">
                  Every login session binds strictly to its own workspace and API RBAC guardrails.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-semibold">
                RBAC Enforced
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PORTAL_ISOLATION_SPEC.map((item) => (
                <div
                  key={item.role}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">{item.portal}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                        ROLE_BADGE_STYLES[item.role] || 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {item.role} ({usersData.role_counts?.[item.role] || 0})
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{item.scope}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* USERS & ROLES DIRECTORY */}
      {subTab === 'users' && (
        <div className="card-surface p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">User Accounts &amp; Role Assignment</h2>
              <p className="text-xs text-slate-500">
                Assign roles cleanly so each user lands in their dedicated portal upon sign-in.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, org..."
                  className="field-control pl-8 text-xs w-56"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="field-control text-xs w-40"
              >
                <option value="All">All Roles</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="pro-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Organization</th>
                  <th>Status</th>
                  <th>Assigned Role</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const isSelf = u.user_id === currentUser?.user_id;
                  const busy = busyUserId === u.user_id;
                  return (
                    <tr key={u.user_id}>
                      <td>
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          <span>{u.name}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="text-xs text-slate-600">{u.organization || 'Central Institutional Kitchen'}</td>
                      <td>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            u.verified
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {u.verified ? 'Verified' : 'Pending OTP'}
                        </span>
                      </td>
                      <td>
                        <select
                          value={u.role}
                          disabled={busy || isSelf}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                          title={isSelf ? 'Active Admin account cannot demote itself' : 'Change portal role'}
                          className="field-control text-xs w-44"
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          disabled={busy || isSelf}
                          onClick={() => handleDeleteUser(u)}
                          title={isSelf ? 'Cannot delete active self account' : 'Remove user account'}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-xs text-slate-500">
                      {loading ? 'Loading institutional user directory...' : 'No matching users found.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI ENGINE & TRAINING RUNS */}
      {subTab === 'ml' && (
        <div className="card-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">AI Forecast Model Versions &amp; Runs</h2>
              <p className="text-xs text-slate-500">
                Historical retraining telemetry across seasonal meal turnout datasets.
              </p>
            </div>
            <button type="button" onClick={handleRetrain} disabled={retraining} className="btn-primary text-xs">
              <Brain className="w-3.5 h-3.5" />
              {retraining ? 'Training...' : 'Trigger New Training Run'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="pro-table">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Trigger</th>
                  <th>Samples</th>
                  <th>MAE</th>
                  <th>R² Score</th>
                  <th>Trained At</th>
                </tr>
              </thead>
              <tbody>
                {modelRuns.map((run, idx) => {
                  const ens = run.metrics?.ensemble || {};
                  return (
                    <tr key={run.run_id || run._id || idx}>
                      <td className="font-bold text-slate-900 stat-value">
                        v{run.version ?? run.model_version ?? idx + 1}
                      </td>
                      <td className="text-xs text-slate-600">{run.reason || 'scheduled'}</td>
                      <td className="stat-value text-xs text-slate-700">
                        {run.training_samples ?? run.samples ?? '—'}
                      </td>
                      <td className="stat-value text-xs font-semibold text-teal-700">
                        {ens.mae ?? run.mae ?? '—'}
                      </td>
                      <td className="stat-value text-xs font-semibold text-indigo-700">
                        {ens.r2 ?? run.r2 ?? '—'}
                      </td>
                      <td className="text-xs text-slate-500">{run.trained_at || 'Recent'}</td>
                    </tr>
                  );
                })}
                {modelRuns.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-xs text-slate-500">
                      No training runs logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDIT & COMPLIANCE ALERTS */}
      {subTab === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-surface p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BellRing className="w-4 h-4 text-amber-600" />
                Chef &harr; Manager Escalation Audit
              </h2>
              {onOpenKitchenAlerts && (
                <button
                  type="button"
                  onClick={onOpenKitchenAlerts}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Open Live Drawer
                </button>
              )}
            </div>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {alerts.map((a) => (
                <div key={a.alert_id} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 text-xs">
                  <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                    <span>
                      {a.menu_item_name || a.dish_name || 'Dish Alert'} ({a.meal_slot})
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px]">
                      {a.status}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">
                    Remaining stock: <strong>{a.remaining_servings}</strong> servings &bull; Raised by{' '}
                    {a.reported_by || a.created_by || 'Chef'}
                  </p>
                  {a.remaining_customers != null && (
                    <p className="text-teal-800 mt-1 font-medium">
                      Manager response: {a.remaining_customers} diners remaining &bull; {a.decision}
                    </p>
                  )}
                </div>
              ))}
              {alerts.length === 0 && (
                <p className="text-xs text-slate-500 py-6 text-center">No kitchen shortage escalations recorded.</p>
              )}
            </div>
          </div>

          <div className="card-surface p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-teal-600" />
              Recent NGO Redistribution Ledger
            </h2>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {redistributions.slice(0, 12).map((r) => (
                <div
                  key={r.redistribution_id || r.dispatch_id}
                  className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold text-slate-900">
                    <span>{r.ngo_name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px]">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1">
                    {r.menu_item_name || r.dish_name || 'Surplus Batch'} &bull;{' '}
                    <strong>{r.servings_delivered ?? r.servings ?? 0}</strong> servings &bull;{' '}
                    {r.distance_km != null ? `${r.distance_km} km` : r.transport_mode || 'Dispatched'}
                  </p>
                </div>
              ))}
              {redistributions.length === 0 && (
                <p className="text-xs text-slate-500 py-6 text-center">No NGO dispatches logged yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
