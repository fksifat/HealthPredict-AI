import { api } from "../api";
import React, { useState, useEffect } from "react";
import {
  Activity,
  Stethoscope,
  FileText,
  MessageSquare,
  AlertTriangle,
  ShieldCheck,
  TrendingUp,
  Clock,
  Plus,
  ArrowRight,
  FlaskConical,
  HeartPulse,
  Sparkles,
  ChevronRight,
} from "lucide-react";

export default function DashboardTab({
  onNavigate,
  onViewAssessment,
  onViewReport,
}) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await api("/api/dashboard/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error("Error fetching stats:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (!loading && !stats)
    return (
      <p className="p-8" role="alert">
        Dashboard unavailable. Check your connection and sign in again.
      </p>
    );

  const getRiskColor = (risk) => {
    switch (risk?.toLowerCase()) {
      case "critical":
        return "text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950 dark:text-rose-400";
      case "high":
        return "text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950 dark:text-rose-400";
      case "moderate":
        return "text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950 dark:text-amber-400";
      default:
        return "text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-blue-700 to-medical-teal p-8 text-white shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
            <span>Health workspace</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Symptoms, reports and health questions
          </h1>
          <p className="text-blue-100 text-sm sm:text-base leading-relaxed">
            Review symptoms, decipher lab test reports & prescriptions with OCR,
            and consult your AI health assistant.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => onNavigate("symptoms")}
              className="px-5 py-2.5 rounded-xl bg-white text-brand-700 hover:bg-blue-50 font-bold text-xs sm:text-sm shadow-md transition-transform active:scale-95 flex items-center gap-2"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Start Symptom Check</span>
            </button>
            <button
              onClick={() => onNavigate("reports")}
              className="px-5 py-2.5 rounded-xl bg-brand-800/80 hover:bg-brand-800 border border-white/20 text-white font-bold text-xs sm:text-sm transition-transform active:scale-95 flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Upload Lab Report / Rx</span>
            </button>
            <button
              onClick={() => onNavigate("chat")}
              className="px-5 py-2.5 rounded-xl bg-teal-800/80 hover:bg-teal-800 border border-white/20 text-white font-bold text-xs sm:text-sm transition-transform active:scale-95 flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>AI Chatbot</span>
            </button>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/10 rounded-full blur-3xl transform translate-x-32 -translate-y-16" />
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Symptom Checks
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.total_assessments || 0}
            </h3>
            <span className="text-[11px] text-emerald-600 font-medium">
              Evaluated with AI
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-medical-teal/10 dark:bg-teal-950 text-medical-teal dark:text-teal-400">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Analyzed Documents
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.total_reports || 0}
            </h3>
            <span className="text-[11px] text-brand-600 font-medium">
              Lab & Rx Reports
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Chat messages
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.total_chats || 0}
            </h3>
            <span className="text-[11px] text-indigo-600 font-medium">
              AI Medical Chat
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Critical Red Flags
            </p>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.emergency_alerts_count || 0}
            </h3>
            <span className="text-[11px] text-rose-600 font-medium">
              Immediate Triage
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Top Predicted Conditions & Test Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Top Predicted Conditions & Risk breakdown (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Top Detected Diseases */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <HeartPulse className="w-5 h-5 text-brand-600" />
                <span>Top Predicted Candidate Diseases</span>
              </h3>
              <span className="text-xs text-slate-500">
                From symptom assessments
              </span>
            </div>

            {stats?.top_predicted_conditions?.length > 0 ? (
              <div className="space-y-3">
                {stats.top_predicted_conditions.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span>{item.name}</span>
                      <span className="text-slate-500">
                        {item.count} occurrences
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-brand-500 h-full rounded-full"
                        style={{
                          width: `${Math.min(100, (item.count / (stats.total_assessments || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-slate-500 dark:text-slate-400">
                <Stethoscope className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                <span>
                  No symptom assessments recorded yet. Run your first check!
                </span>
              </div>
            )}
          </div>

          {/* Recent Symptom Assessments Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-slate-500" />
                <span>Recent Symptom Assessments</span>
              </h3>
              <button
                onClick={() => onNavigate("history")}
                className="text-xs text-brand-600 hover:text-brand-700 font-semibold flex items-center gap-1"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {stats?.recent_assessments?.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recent_assessments.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => onViewAssessment(a)}
                    className="py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-xl cursor-pointer transition-colors"
                  >
                    <div>
                      <p className="font-bold text-xs text-slate-900 dark:text-white">
                        {a.patient_name || "Patient"} ({a.age}y, {a.gender})
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {a.predicted_diseases?.[0]?.name || "Assessment"} •{" "}
                        {new Date(a.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getRiskColor(a.overall_risk_level)}`}
                    >
                      {a.overall_risk_level} Risk
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                No recent checks.
              </p>
            )}
          </div>
        </div>

        {/* Right: Common Tests & Recent Reports (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Frequently Recommended Diagnostic Tests */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-medical-teal" />
              <span>Recommended Diagnostic Tests</span>
            </h3>

            {stats?.common_recommended_tests?.length > 0 ? (
              <div className="space-y-2.5">
                {stats.common_recommended_tests.map((t, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {t.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-bold text-[10px]">
                      {t.count}x
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                No test suggestions logged yet.
              </p>
            )}
          </div>

          {/* Recent Medical Reports */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <span>Recent Analyzed Documents</span>
              </h3>
              <button
                onClick={() => onNavigate("reports")}
                className="text-xs text-brand-600 hover:text-brand-700 font-semibold flex items-center gap-1"
              >
                <span>Upload</span>
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {stats?.recent_reports?.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recent_reports.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => onViewReport(r)}
                    className="py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-xl cursor-pointer transition-colors"
                  >
                    <div className="truncate max-w-[200px]">
                      <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                        {r.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {r.report_type.replace("_", " ")} •{" "}
                        {r.abnormal_values?.length || 0} abnormal markers
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getRiskColor(r.overall_risk_level)}`}
                    >
                      {r.overall_risk_level}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">
                No documents uploaded yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
