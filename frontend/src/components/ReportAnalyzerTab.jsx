import { api } from "../api";
import React, { useState, useRef, useEffect } from "react";
import {
  FileText,
  UploadCloud,
  FileCheck,
  AlertCircle,
  Pill,
  FlaskConical,
  CheckCircle2,
  MessageSquare,
  Printer,
  Trash2,
  Sparkles,
  Activity,
  FileSearch,
  Eye,
  AlertTriangle,
  Building2,
  Calendar,
  User,
} from "lucide-react";

export default function ReportAnalyzerTab({ apiKey, onConsultInChat }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [reportType, setReportType] = useState("lab_report");
  const [customTitle, setCustomTitle] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const fileInputRef = useRef(null);

  const [preview, setPreview] = useState(null);
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const selectFile = (selected) => {
    if (!selected || loading) return;
    setPreview(null);
    setPreviewUrl(null);
    setAnalysisResult(null);
    setCustomTitle("");
    setFile(null);
    if (selected.size > 15 * 1024 * 1024) {
      setError("File size exceeds 15 MB.");
      return;
    }
    setFile(selected);
    setError(null);
    if (selected.type.startsWith("image/"))
      setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleAnalyze = async (local) => {
    setAnalysisResult(null);
    if (!file) {
      setError("Please select or drag a medical report/prescription file.");
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", customTitle.trim());
    formData.append("report_type", reportType);

    try {
      const headers = {};
      if (!local && apiKey) headers["X-Gemini-Api-Key"] = apiKey;

      const res = await api(
        local ? "/api/reports/preview" : "/api/reports/analyze",
        {
          method: "POST",
          headers,
          body: formData,
        },
      );

      const data = await res.json();
      if (local) setPreview(data);
      else setAnalysisResult(data);
      setTimeout(() => {
        document
          .getElementById("report-analysis-results")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError(err.message || "Error communicating with analysis service.");
    } finally {
      setLoading(false);
    }
  };

  const loadSampleReport = async (type) => {
    setLoading(true);
    try {
      const res = await fetch(`/samples/${type}.pdf`);
      if (!res.ok) throw new Error("Demo PDF unavailable.");
      const title = type === "cbc" ? "Demo CBC" : "Demo prescription";
      selectFile(
        new File([await res.blob()], title + ".pdf", {
          type: "application/pdf",
        }),
      );
      setCustomTitle(title);
      setReportType(type === "cbc" ? "lab_report" : "prescription");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case "critical":
        return "bg-rose-500 text-white font-bold";
      case "high":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold border border-amber-300";
      case "low":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold border border-blue-300";
      default:
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-medium";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2.5 text-medical-teal dark:text-teal-400 font-bold text-sm uppercase tracking-wider mb-1">
          <FileSearch className="w-5 h-5" />
          <span>Multimodal Lab Report & Prescription AI</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Medical Report & Prescription Analyzer
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
          Upload PDF test reports, blood work results, or doctor prescriptions.
          Gemini AI performs OCR, extracts clinical parameters, highlights
          abnormal values, explains diagnoses, and itemizes medication
          schedules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Upload & Config (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-brand-600" />
              <span>Upload Medical Document</span>
            </h2>

            {/* Document Type Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Document Category
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "lab_report", label: "🩸 Blood / Lab Report" },
                  { id: "prescription", label: "💊 Doctor Prescription" },
                  { id: "imaging", label: "🩻 Imaging / X-Ray" },
                  { id: "discharge_summary", label: "🏥 Hospital Summary" },
                ].map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    disabled={loading}
                    onClick={() => {
                      setReportType(t.id);
                      setAnalysisResult(null);
                    }}
                    className={`text-xs px-3 py-2 rounded-xl border text-left font-medium transition-all ${
                      reportType === t.id
                        ? "bg-brand-50 border-brand-500 text-brand-700 dark:bg-brand-950 dark:border-brand-600 dark:text-brand-300 shadow-sm"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Document Title (Optional)
              </label>
              <input
                type="text"
                aria-label="Document title"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Complete Blood Count - Sept 2026"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Drag & Drop Area */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                selectFile(e.dataTransfer.files[0]);
              }}
              role="button"
              tabIndex={0}
              aria-label="Choose a document"
              onKeyDown={(e) => {
                if (["Enter", " "].includes(e.key)) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/30 transition-colors group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  selectFile(e.target.files[0]);
                  e.target.value = "";
                }}
                className="hidden"
              />

              {file ? (
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <FileCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate max-w-[240px] mx-auto">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {(file.size / 1024).toFixed(1)} KB • Click or drop to
                      replace
                    </p>
                  </div>
                  {previewUrl && (
                    <div className="mt-2 rounded-lg overflow-hidden max-h-36 max-w-[200px] mx-auto border border-slate-200 dark:border-slate-700">
                      <img
                        src={previewUrl}
                        alt="Preview"
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white">
                      Drop lab report or prescription here
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Supports PDF, PNG, JPG, JPEG, WEBP (Max 15MB)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Demo Sample Loaders */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Don't have a report right now? Try demo sample:
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => loadSampleReport("cbc")}
                  className="flex-1 py-1.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-brand-50 hover:text-brand-700 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors"
                >
                  🧪 Demo CBC Blood Report
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => loadSampleReport("rx")}
                  className="flex-1 py-1.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-brand-50 hover:text-brand-700 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors"
                >
                  💊 Demo Prescription
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span role="alert">{error}</span>
              </div>
            )}

            <button
              disabled={loading || !file}
              onClick={() => handleAnalyze(true)}
              className="w-full border border-brand-600 text-brand-700 dark:text-brand-300 rounded-xl py-3 font-semibold disabled:opacity-50"
            >
              Preview text locally
            </button>
            <p className="text-xs">
              Local preview does not save the file. Gemini analysis sends the
              original document to Google and saves successful results and files
              on this server.
            </p>
            <button
              onClick={() => handleAnalyze(false)}
              disabled={loading || !file}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-medical-teal via-teal-600 to-brand-600 hover:from-teal-700 hover:to-brand-700 text-white font-bold text-sm shadow-md shadow-teal-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing document…</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze with Gemini</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Analysis Results (7 cols) */}
        <div className="lg:col-span-7" id="report-analysis-results">
          {preview && (
            <section className="p-5 mb-4 bg-white dark:bg-slate-900 rounded-xl border dark:border-slate-700">
              <h3 className="font-bold">Local extraction</h3>
              <div className="grid grid-cols-2 gap-3 my-3">
                {Object.entries(preview.stages).map(([label, data]) => (
                  <figure key={label}>
                    <img src={"data:image/png;base64," + data} alt={label} />
                    <figcaption className="text-xs">{label}</figcaption>
                  </figure>
                ))}
              </div>
              <pre className="text-xs whitespace-pre-wrap break-words max-h-96 overflow-auto">
                {preview.text ||
                  "No text extracted. Use a text PDF or a clear image with English Tesseract installed."}
              </pre>
              <p className="mt-3 text-xs">
                Check the original for reading errors, especially numbers and
                decimals.
              </p>
            </section>
          )}
          {analysisResult ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-md space-y-6">
              {/* Header & Meta */}
              <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                    {analysisResult.title || "Clinical Document Analysis"}
                  </h3>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      analysisResult.overall_risk_level === "Critical"
                        ? "bg-rose-500 text-white"
                        : analysisResult.overall_risk_level === "High"
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                          : analysisResult.overall_risk_level === "Moderate"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    }`}
                  >
                    {analysisResult.overall_risk_level} Risk
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  {analysisResult.patient_extracted_name && (
                    <div className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-brand-600" />
                      <span>
                        Patient:{" "}
                        <strong>{analysisResult.patient_extracted_name}</strong>
                      </span>
                    </div>
                  )}
                  {analysisResult.doctor_or_facility && (
                    <div className="flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-medical-teal" />
                      <span>
                        Provider:{" "}
                        <strong>{analysisResult.doctor_or_facility}</strong>
                      </span>
                    </div>
                  )}
                  {analysisResult.report_date && (
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Date: {analysisResult.report_date}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Detected Diagnoses */}
              {analysisResult.detected_diagnoses?.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Detected Clinical Diagnoses & Findings
                  </h4>
                  <div className="space-y-2">
                    {analysisResult.detected_diagnoses.map((diag, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-start justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white text-sm block">
                            {diag.condition}
                          </span>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                            {diag.detail}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 flex-shrink-0">
                          {diag.confidence} Confidence
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Abnormal Lab Values Table */}
              {analysisResult.abnormal_values?.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <FlaskConical className="w-4 h-4 text-brand-600" />
                    <span>Abnormal / Key Lab Parameters</span>
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-semibold">
                        <tr>
                          <th className="p-2.5">Parameter</th>
                          <th className="p-2.5">Observed</th>
                          <th className="p-2.5">Normal Range</th>
                          <th className="p-2.5">Status</th>
                          <th className="p-2.5">Clinical Significance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {analysisResult.abnormal_values.map((val, idx) => (
                          <tr
                            key={idx}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          >
                            <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                              {val.parameter}
                            </td>
                            <td className="p-2.5 font-extrabold">
                              {val.observed_value}
                            </td>
                            <td className="p-2.5 text-slate-500 dark:text-slate-400">
                              {val.normal_range}
                            </td>
                            <td className="p-2.5">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] ${getStatusBadge(val.status)}`}
                              >
                                {val.status}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-600 dark:text-slate-300 text-[11px]">
                              {val.clinical_significance ||
                                "Requires clinical review"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Prescriptions Breakdown */}
              {analysisResult.prescriptions?.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Pill className="w-4 h-4 text-medical-teal" />
                    <span>Prescribed Medications & Schedule</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {analysisResult.prescriptions.map((med, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 shadow-sm space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 dark:text-white text-sm">
                            {med.medicine}
                          </span>
                          <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-400">
                            {med.dosage}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">
                          <strong>Frequency:</strong>{" "}
                          {med.frequency || "As directed"}
                        </p>
                        {med.instructions && (
                          <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                            <strong>Instructions:</strong> {med.instructions}
                          </p>
                        )}
                        {med.purpose && (
                          <p className="text-emerald-700 dark:text-emerald-400 text-[11px] font-medium">
                            <strong>Purpose:</strong> {med.purpose}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AI Clinical Summary */}
              {analysisResult.ai_summary && (
                <div className="p-4 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-100 dark:border-brand-900 space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand-800 dark:text-brand-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Clinical Interpretation</span>
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {analysisResult.ai_summary}
                  </p>
                </div>
              )}

              {/* Follow-ups */}
              {analysisResult.recommended_followups?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Recommended Follow-up Actions
                  </h4>
                  <ul className="space-y-1">
                    {analysisResult.recommended_followups.map((fol, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="w-4 h-4 text-medical-teal flex-shrink-0 mt-0.5" />
                        <span>{fol}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onConsultInChat(analysisResult, "report")}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Discuss Report with AI assistant</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Report Analysis</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileSearch className="w-5 h-5 text-brand-600" />
                <span>How Medical Document OCR & AI Analysis Works</span>
              </h3>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <p className="font-bold text-slate-900 dark:text-white mb-1">
                    1. Multimodal OCR & Parameter Extraction
                  </p>
                  <p>
                    Our pipeline parses scanned PDFs and clinical images to
                    extract blood parameters (Hb, WBC, Platelets, TSH, Lipid
                    panel, Electrolytes, Creatinine, etc.) against age/gender
                    reference ranges.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <p className="font-bold text-slate-900 dark:text-white mb-1">
                    2. Prescription Deciphering & Timing
                  </p>
                  <p>
                    Check all extracted medicine names and instructions against
                    the original with a pharmacist.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <p className="font-bold text-slate-900 dark:text-white mb-1">
                    3. Clinical Significance & Action Plan
                  </p>
                  <p>
                    Explains in plain English what abnormal numbers signify and
                    lists actionable next steps or repeat tests to request from
                    your doctor.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
