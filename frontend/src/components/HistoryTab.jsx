import { api } from "../api";
import React, { useState, useEffect } from "react";
import {
  Stethoscope,
  FileText,
  Search,
  Trash2,
  Eye,
  X,
  Printer,
  MessageSquare,
} from "lucide-react";

export default function HistoryTab({ onConsultInChat, initialRecord }) {
  const [filterType, setFilterType] = useState("all"); // 'all', 'assessments', 'reports'
  const [searchQuery, setSearchQuery] = useState("");
  const [assessments, setAssessments] = useState([]);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Detail Modal State
  const [selectedItem, setSelectedItem] = useState(initialRecord);
  const [selectedType, setSelectedType] = useState(initialRecord?.itemCategory);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const [assRes, repRes] = await Promise.all([
        api("/api/symptoms/history"),
        api("/api/reports/all"),
      ]);

      if (assRes.ok) {
        const assData = await assRes.json();
        setAssessments(assData);
      }
      if (repRes.ok) {
        const repData = await repRes.json();
        setReports(repData);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDeleteReport = async (id) => {
    if (
      !confirm(
        "Delete this report and its uploaded file? This cannot be undone.",
      )
    )
      return;
    setError("");
    try {
      const res = await api(`/api/reports/${id}`, { method: "DELETE" });
      if (res.ok) {
        setReports((current) => current.filter((r) => r.id !== id));
        if (selectedType === "report" && selectedItem?.id === id)
          setSelectedItem(null);
      }
    } catch (e) {
      setError(e.message);
    }
  };

  // Combine items
  const combinedList = [];
  if (filterType === "all" || filterType === "assessments") {
    assessments.forEach((a) =>
      combinedList.push({ ...a, itemCategory: "assessment" }),
    );
  }
  if (filterType === "all" || filterType === "reports") {
    reports.forEach((r) => combinedList.push({ ...r, itemCategory: "report" }));
  }

  // Sort by date desc
  combinedList.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  // Filter by search
  const filteredList = combinedList.filter((item) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    if (item.itemCategory === "assessment") {
      const nameMatch = item.patient_name?.toLowerCase().includes(query);
      const disMatch = item.predicted_diseases?.some((d) =>
        d.name?.toLowerCase().includes(query),
      );
      const symMatch = item.symptoms?.some((s) =>
        s.name?.toLowerCase().includes(query),
      );
      return nameMatch || disMatch || symMatch;
    } else {
      const titleMatch = item.title?.toLowerCase().includes(query);
      const fileMatch = item.file_name?.toLowerCase().includes(query);
      const diagMatch = item.detected_diagnoses?.some((d) =>
        d.condition?.toLowerCase().includes(query),
      );
      const parameterMatch = item.abnormal_values?.some((v) =>
        v.parameter?.toLowerCase().includes(query),
      );
      return titleMatch || fileMatch || diagMatch || parameterMatch;
    }
  });

  const getRiskBadge = (risk) => {
    switch (risk?.toLowerCase()) {
      case "critical":
        return "bg-rose-500 text-white";
      case "high":
        return "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300";
      case "moderate":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
      default:
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1>History</h1>
        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {[
            { id: "all", label: "All" },
            { id: "assessments", label: "Symptoms" },
            { id: "reports", label: "Reports" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterType === tab.id
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          aria-label="Search records"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by disease, symptom, report name, or parameter..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Table / List View */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Loading records...
          </div>
        ) : filteredList.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredList.map((item, idx) => {
              const isAssessment = item.itemCategory === "assessment";
              return (
                <div
                  key={idx}
                  className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${
                        isAssessment ? "bg-brand-600" : "bg-medical-teal"
                      }`}
                    >
                      {isAssessment ? (
                        <Stethoscope className="w-5 h-5" />
                      ) : (
                        <FileText className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {isAssessment
                            ? `Symptoms · ${item.symptoms.map((s) => s.name).join(", ") || "Assessment"}`
                            : item.title}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getRiskBadge(item.overall_risk_level)}`}
                        >
                          {item.overall_risk_level}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {isAssessment
                          ? `Patient: ${item.patient_name || "Patient"} (${item.age}y, ${item.gender}) • ${item.symptoms?.length || 0} symptoms`
                          : `Type: ${item.report_type.replace("_", " ")} • ${item.abnormal_values?.length || 0} abnormal markers`}
                        {" • "}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => {
                        setSelectedItem(item);
                        setSelectedType(item.itemCategory);
                      }}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Details</span>
                    </button>

                    {!isAssessment && (
                      <button
                        onClick={() => handleDeleteReport(item.id)}
                        className="p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete Record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 text-xs">
            No medical records matching your filter.
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedItem && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          aria-label="Record details"
          onCancel={() => setSelectedItem(null)}
          className="max-w-2xl w-[94vw] rounded-2xl dark:text-white dark:bg-slate-900 backdrop:bg-slate-950/50"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 max-h-[85vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                {selectedType === "assessment" ? (
                  <Stethoscope className="w-5 h-5 text-brand-600" />
                ) : (
                  <FileText className="w-5 h-5 text-medical-teal" />
                )}
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {selectedType === "assessment"
                    ? "Symptom Assessment Record"
                    : selectedItem.title}
                </h3>
              </div>
              <button
                aria-label="Close details"
                onClick={() => setSelectedItem(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scroll Content */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-300">
              {selectedType === "assessment" ? (
                <>
                  {/* Assessment Details */}
                  <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <strong>Patient:</strong> {selectedItem.patient_name} (
                      {selectedItem.age}y, {selectedItem.gender})
                    </div>
                    <div>
                      <strong>Risk Level:</strong>{" "}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${getRiskBadge(selectedItem.overall_risk_level)}`}
                      >
                        {selectedItem.overall_risk_level}
                      </span>
                    </div>
                    <div>
                      <strong>Date:</strong>{" "}
                      {new Date(selectedItem.created_at).toLocaleString()}
                    </div>
                    <div>
                      <strong>Chief Concern:</strong>{" "}
                      {selectedItem.primary_concern || "General"}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Reported Symptoms
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedItem.symptoms?.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-medium"
                        >
                          {s.name} (Sev: {s.severity}/10, {s.duration})
                        </span>
                      ))}
                    </div>
                  </div>

                  {selectedItem.is_emergency && (
                    <p
                      role="alert"
                      className="font-bold text-rose-700 dark:text-rose-300"
                    >
                      {selectedItem.emergency_reason ||
                        selectedItem.summary_markdown}
                    </p>
                  )}
                  {selectedItem.predicted_diseases?.length > 0 && (
                    <div>
                      <h4 className="font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Possible causes
                      </h4>
                      <div className="space-y-2">
                        {selectedItem.predicted_diseases?.map((d, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1"
                          >
                            <div className="flex justify-between font-bold">
                              <span className="text-slate-900 dark:text-white">
                                {d.name}
                              </span>
                              <span className="text-brand-600">
                                {d.risk_level}
                              </span>
                            </div>
                            <p className="text-slate-600 dark:text-slate-400">
                              {d.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedItem.recommended_tests?.length > 0 && (
                    <div>
                      <h4 className="font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Recommended Tests
                      </h4>
                      <div className="space-y-1.5">
                        {selectedItem.recommended_tests.map((t, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 flex justify-between"
                          >
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {t.name}
                            </span>
                            <span className="text-slate-500 text-[11px]">
                              {t.purpose}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Medical Report Details */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                    <p>
                      <strong>Title:</strong> {selectedItem.title}
                    </p>
                    <p>
                      <strong>File Name:</strong> {selectedItem.file_name}
                      {selectedItem.file_size_kb != null &&
                        ` (${selectedItem.file_size_kb} KB)`}
                    </p>
                    <p>
                      <strong>Risk level:</strong>{" "}
                      {selectedItem.overall_risk_level}
                    </p>
                    <p>
                      <strong>Category:</strong>{" "}
                      {selectedItem.report_type.replace("_", " ")}
                    </p>
                    <p>
                      <strong>Date Analyzed:</strong>{" "}
                      {new Date(selectedItem.created_at).toLocaleString()}
                    </p>
                  </div>

                  {selectedItem.abnormal_values?.length > 0 && (
                    <div>
                      <h4 className="font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Abnormal Lab Values
                      </h4>
                      <table className="w-full text-left text-xs border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                        <thead className="bg-slate-100 dark:bg-slate-800">
                          <tr>
                            <th className="p-2">Param</th>
                            <th className="p-2">Value</th>
                            <th className="p-2">Normal Range</th>
                            <th className="p-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {selectedItem.abnormal_values.map((v, idx) => (
                            <tr key={idx}>
                              <td className="p-2 font-bold">{v.parameter}</td>
                              <td className="p-2">{v.observed_value}</td>
                              <td className="p-2 text-slate-500">
                                {v.normal_range}
                              </td>
                              <td className="p-2 font-bold">{v.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {selectedItem.prescriptions?.length > 0 && (
                    <div>
                      <h4 className="font-bold uppercase tracking-wider text-slate-500 mb-2">
                        Prescribed Medications
                      </h4>
                      <div className="space-y-1.5">
                        {selectedItem.prescriptions.map((m, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800"
                          >
                            <strong>{m.medicine}</strong> ({m.dosage}) •{" "}
                            {m.frequency}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedItem.ai_summary && (
                    <div className="p-3.5 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-100 dark:border-brand-900">
                      <h5 className="font-bold text-brand-800 dark:text-brand-300 mb-1">
                        Report summary
                      </h5>
                      <p className="leading-relaxed">
                        {selectedItem.ai_summary}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
              <button
                onClick={() => {
                  onConsultInChat(selectedItem, selectedType);
                  setSelectedItem(null);
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold shadow-xs"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Discuss in Chat</span>
              </button>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
