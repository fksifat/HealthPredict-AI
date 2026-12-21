import { api } from "../api";
import React, { useState } from "react";
import {
  Stethoscope,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  FileCheck,
  Printer,
  MessageSquare,
  Heart,
  Thermometer,
  Activity,
  ShieldAlert,
  Clock,
  ChevronDown,
  ChevronUp,
  Info,
  HelpCircle,
  FlaskConical,
  Flame,
  ArrowRight,
} from "lucide-react";

const COMMON_SYMPTOMS = [
  "Fever",
  "Dry Cough",
  "Productive Cough",
  "Shortness of Breath",
  "Chest Tightness",
  "Headache",
  "Dizziness",
  "Fatigue / Weakness",
  "Nausea / Vomiting",
  "Abdominal Pain",
  "Sore Throat",
  "Loss of Appetite",
  "Joint / Muscle Pain",
  "Frequent Urination",
  "Excessive Thirst",
  "Palpitations",
  "Skin Rash / Itching",
  "Diarrhea",
  "Back Pain",
];

const COMMON_CONDITIONS = [
  "Hypertension",
  "Type 2 Diabetes",
  "Asthma",
  "Heart Disease",
  "Kidney Disease",
  "Thyroid Disorder",
  "High Cholesterol",
  "Migraine",
];

export default function SymptomCheckerTab({
  apiKey,
  onConsultInChat,
  patientProfile,
}) {
  // Form State
  const [patientName, setPatientName] = useState(
    patientProfile?.name || "Patient",
  );
  const [age, setAge] = useState(patientProfile?.age ?? "");
  const [gender, setGender] = useState(patientProfile?.gender || "Unspecified");

  // Vitals
  const [systolicBp, setSystolicBp] = useState("");
  const [diastolicBp, setDiastolicBp] = useState("");
  const [heartRate, setHeartRate] = useState("");
  const [temperature, setTemperature] = useState("");
  const [bloodGlucose, setBloodGlucose] = useState("");
  const [oxygenSaturation, setOxygenSaturation] = useState("");
  const [showVitals, setShowVitals] = useState(false);

  // Medical History & Lifestyle
  const [medicalHistory, setMedicalHistory] = useState([]);
  const [smoking, setSmoking] = useState("unknown");
  const [alcohol, setAlcohol] = useState("unknown");
  const [activityLevel, setActivityLevel] = useState("unknown");

  // Symptoms
  const [symptoms, setSymptoms] = useState([]);
  const [customSymptom, setCustomSymptom] = useState("");
  const [primaryConcern, setPrimaryConcern] = useState("");

  // Results & UI states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  // Add symptom helper
  const addSymptom = (name) => {
    if (!name.trim()) return;
    if (symptoms.some((s) => s.name.toLowerCase() === name.toLowerCase()))
      return;
    setSymptoms([
      ...symptoms,
      { name: name.trim(), severity: 5, duration: "2-3 days", details: "" },
    ]);
    setCustomSymptom("");
  };

  const removeSymptom = (index) => {
    if (symptoms.length === 1) {
      alert("Please specify at least one symptom.");
      return;
    }
    setSymptoms(symptoms.filter((_, i) => i !== index));
  };

  const updateSymptom = (index, field, value) => {
    const updated = [...symptoms];
    updated[index][field] = value;
    setSymptoms(updated);
  };

  const toggleCondition = (condition) => {
    if (medicalHistory.includes(condition)) {
      setMedicalHistory(medicalHistory.filter((c) => c !== condition));
    } else {
      setMedicalHistory([...medicalHistory, condition]);
    }
  };

  // Submit assessment to API
  const handleSubmitAssessment = async (e) => {
    e?.preventDefault();
    setResult(null);
    if (age === "" || !Number.isInteger(Number(age)) || age < 0 || age > 125) {
      setError("Enter an age from 0 to 125.");
      return;
    }
    if (symptoms.length === 0) {
      setError("Please add at least one symptom.");
      return;
    }

    setLoading(true);
    setError(null);

    const payload = {
      patient_name: patientName || "Patient",
      age: Number(age),
      gender: gender,
      primary_concern: primaryConcern,
      symptoms: symptoms.map((s) => ({
        name: s.name,
        severity: parseInt(s.severity),
        duration: s.duration,
        details: s.details,
      })),
      vitals: {
        systolic_bp: systolicBp ? parseInt(systolicBp) : null,
        diastolic_bp: diastolicBp ? parseInt(diastolicBp) : null,
        heart_rate: heartRate ? parseInt(heartRate) : null,
        temperature: temperature ? parseFloat(temperature) : null,
        blood_glucose: bloodGlucose ? parseFloat(bloodGlucose) : null,
        oxygen_saturation: oxygenSaturation ? parseInt(oxygenSaturation) : null,
      },
      medical_history: medicalHistory,
      lifestyle: {
        smoking,
        alcohol,
        activity_level: activityLevel,
      },
    };

    try {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers["X-Gemini-Api-Key"] = apiKey;

      const res = await api("/api/symptoms/assess", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      setResult(data);
      // Scroll smoothly to results
      setTimeout(() => {
        document
          .getElementById("assessment-results-section")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError(
        err.message || "Error communicating with medical diagnostic server.",
      );
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk) => {
    switch (risk?.toLowerCase()) {
      case "critical":
        return "bg-rose-500 text-white border-rose-600";
      case "high":
        return "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800";
      case "moderate":
        return "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800";
      default:
        return "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2.5 text-brand-600 dark:text-brand-400 font-bold text-sm uppercase tracking-wider mb-1">
          <Stethoscope className="w-5 h-5" />
          <span>AI Clinical Triage & Disease Predictor</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Early Disease Risk Assessment & Test Recommendations
        </h1>
        <p className="text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
          Enter your current symptoms, vital statistics, and health profile.
          Explore possible explanations and questions to discuss with a
          clinician.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left / Top Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSubmitAssessment} className="space-y-6">
            {/* Step 1: Patient Profile & Demographics */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 text-xs flex items-center justify-center font-bold">
                  1
                </span>
                <span>Patient Profile</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Patient Name / Alias
                  </label>
                  <input
                    type="text"
                    aria-label="Patient name"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Alex"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Age <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="125"
                    required
                    aria-label="Age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Biological Sex <span className="text-rose-500">*</span>
                  </label>
                  <select
                    aria-label="Gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                  >
                    <option value="Unspecified">Unspecified</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Primary Concern */}
              <div className="mt-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Medical Concern / Chief Complaint
                </label>
                <input
                  type="text"
                  aria-label="Primary concern"
                  value={primaryConcern}
                  onChange={(e) => setPrimaryConcern(e.target.value)}
                  placeholder="e.g., Severe pounding headache for 3 days with dizziness"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
              </div>
            </div>

            {/* Step 2: Symptoms Specification */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 text-xs flex items-center justify-center font-bold">
                    2
                  </span>
                  <span>Reported Symptoms</span>
                </h2>
                <span className="text-xs text-slate-500 font-medium">
                  {symptoms.length} symptom{symptoms.length > 1 ? "s" : ""}{" "}
                  added
                </span>
              </div>

              {/* Quick Symptom Chips */}
              <div className="mb-5">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                  Tap to add common symptoms:
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                  {COMMON_SYMPTOMS.map((sym) => {
                    const isSelected = symptoms.some(
                      (s) => s.name.toLowerCase() === sym.toLowerCase(),
                    );
                    return (
                      <button
                        type="button"
                        key={sym}
                        onClick={() => addSymptom(sym)}
                        disabled={isSelected}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                          isSelected
                            ? "bg-brand-600 text-white border-brand-600 opacity-60 cursor-default"
                            : "bg-slate-100 hover:bg-brand-50 hover:text-brand-700 hover:border-brand-300 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700"
                        }`}
                      >
                        + {sym}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Symptom Adder */}
              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  aria-label="Other symptom"
                  value={customSymptom}
                  onChange={(e) => setCustomSymptom(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSymptom(customSymptom);
                    }
                  }}
                  placeholder="Or type another symptom (e.g. night sweats, skin itching)..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => addSymptom(customSymptom)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>

              {/* List of active symptoms with severity & duration */}
              <div className="space-y-4">
                {symptoms.map((symptom, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame
                          className={`w-4 h-4 ${symptom.severity >= 8 ? "text-rose-500" : symptom.severity >= 5 ? "text-amber-500" : "text-emerald-500"}`}
                        />
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {symptom.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSymptom(idx)}
                        className="text-slate-400 hover:text-rose-500 p-1 rounded-lg transition-colors"
                        title="Remove symptom"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Severity Slider */}
                      <div>
                        <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          <span>Severity</span>
                          <span
                            className={`font-bold ${symptom.severity >= 8 ? "text-rose-600" : symptom.severity >= 5 ? "text-amber-600" : "text-emerald-600"}`}
                          >
                            {symptom.severity}/10 (
                            {symptom.severity >= 8
                              ? "Severe"
                              : symptom.severity >= 5
                                ? "Moderate"
                                : "Mild"}
                            )
                          </span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          value={symptom.severity}
                          onChange={(e) =>
                            updateSymptom(idx, "severity", e.target.value)
                          }
                          className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-600"
                        />
                      </div>

                      {/* Duration */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Duration
                        </label>
                        <input
                          type="text"
                          value={symptom.duration}
                          onChange={(e) =>
                            updateSymptom(idx, "duration", e.target.value)
                          }
                          placeholder="e.g. 2 days, 1 week"
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step 3: Vitals & Medical History (Collapsible / Optional) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div
                className="flex items-center justify-between cursor-pointer select-none"
                onClick={() => setShowVitals(!showVitals)}
              >
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 text-xs flex items-center justify-center font-bold">
                    3
                  </span>
                  <span>Vitals, Chronic Conditions & Lifestyle</span>
                  <span className="text-xs font-normal text-slate-500">
                    (Optional)
                  </span>
                </h2>
                <button
                  type="button"
                  className="text-slate-400 hover:text-slate-600"
                >
                  {showVitals ? (
                    <ChevronUp className="w-5 h-5" />
                  ) : (
                    <ChevronDown className="w-5 h-5" />
                  )}
                </button>
              </div>

              {showVitals && (
                <div className="mt-5 space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800 animate-fade-in">
                  {/* Vital Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Blood Pressure (mmHg)
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="number"
                          placeholder="120 (Sys)"
                          aria-label="Systolic blood pressure"
                          value={systolicBp}
                          onChange={(e) => setSystolicBp(e.target.value)}
                          className="w-1/2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                        />
                        <input
                          type="number"
                          placeholder="80 (Dia)"
                          aria-label="Diastolic blood pressure"
                          value={diastolicBp}
                          onChange={(e) => setDiastolicBp(e.target.value)}
                          className="w-1/2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Body Temp (°F)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="98.6"
                        aria-label="Temperature (°F)"
                        value={temperature}
                        onChange={(e) => setTemperature(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Heart Rate (bpm)
                      </label>
                      <input
                        type="number"
                        placeholder="75"
                        aria-label="Heart rate"
                        value={heartRate}
                        onChange={(e) => setHeartRate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Blood Glucose (mg/dL)
                      </label>
                      <input
                        type="number"
                        placeholder="100"
                        aria-label="Blood glucose (mg/dL)"
                        value={bloodGlucose}
                        onChange={(e) => setBloodGlucose(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Oxygen Saturation (SpO2 %)
                      </label>
                      <input
                        type="number"
                        placeholder="98"
                        min="0"
                        max="100"
                        aria-label="Oxygen saturation (%)"
                        value={oxygenSaturation}
                        onChange={(e) => setOxygenSaturation(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      />
                    </div>
                  </div>

                  {/* Medical History Checklist */}
                  <div>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Known Chronic Conditions:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {COMMON_CONDITIONS.map((cond) => {
                        const active = medicalHistory.includes(cond);
                        return (
                          <button
                            type="button"
                            key={cond}
                            onClick={() => toggleCondition(cond)}
                            className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                              active
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                            }`}
                          >
                            {active ? "✓ " : "+ "}
                            {cond}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Lifestyle */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Smoking
                      </label>
                      <select
                        aria-label="Smoking"
                        value={smoking}
                        onChange={(e) => setSmoking(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      >
                        <option value="unknown">Unspecified</option>
                        <option value="never">Non-Smoker</option>
                        <option value="former">Former Smoker</option>
                        <option value="light">Light Smoker</option>
                        <option value="heavy">Heavy Smoker</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Alcohol
                      </label>
                      <select
                        aria-label="Alcohol"
                        value={alcohol}
                        onChange={(e) => setAlcohol(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      >
                        <option value="unknown">Unspecified</option>
                        <option value="never">Non-Drinker</option>
                        <option value="occasional">Occasional</option>
                        <option value="moderate">Moderate</option>
                        <option value="heavy">Regular/Heavy</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Physical Activity
                      </label>
                      <select
                        aria-label="Physical activity"
                        value={activityLevel}
                        onChange={(e) => setActivityLevel(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                      >
                        <option value="unknown">Unspecified</option>
                        <option value="sedentary">Sedentary</option>
                        <option value="light">Light (1-2 days)</option>
                        <option value="moderate">Moderate (3-4 days)</option>
                        <option value="active">Active (5+ days)</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <span role="alert">{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-brand-600 via-blue-600 to-medical-teal hover:from-brand-700 hover:to-medical-teal/90 active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>
                    Evaluating Symptoms with Gemini AI Diagnostic Engine...
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Analyze Symptoms & Predict Disease Risk</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Section: Results or Guidance (5 cols) */}
        <div className="lg:col-span-5" id="assessment-results-section">
          {result ? (
            <div className="space-y-6">
              {/* Main Risk Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-4">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Assessment Status
                    </span>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Assessment findings
                    </h3>
                  </div>
                  <div
                    className={`px-3 py-1 rounded-full text-xs font-bold border uppercase ${getRiskColor(result.overall_risk_level)}`}
                  >
                    {result.overall_risk_level} Risk
                  </div>
                </div>

                {/* Emergency Red Flag Notice */}
                {result.is_emergency && (
                  <div className="mb-5 p-4 rounded-xl bg-rose-600 text-white shadow-lg space-y-2 animate-pulse">
                    <div className="flex items-center gap-2 font-bold text-base">
                      <AlertTriangle className="w-5 h-5" />
                      <span>CRITICAL EMERGENCY ALERT</span>
                    </div>
                    <p className="text-xs leading-relaxed text-rose-100">
                      {result.emergency_reason ||
                        "Severe symptoms detected requiring immediate hospital triage."}
                    </p>
                  </div>
                )}

                {/* Predicted Candidate Diseases */}
                <div className="space-y-3 mb-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Candidate Diseases & Differential Risk
                  </h4>
                  {result.predicted_diseases?.map((dis, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {dis.name}
                        </span>
                        <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                          {dis.risk_level}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {dis.description}
                      </p>

                      {dis.why_suspected && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Why suspected:
                          </span>{" "}
                          {dis.why_suspected}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Recommended Diagnostic Lab Tests */}
                {result.recommended_tests?.length > 0 && (
                  <div className="space-y-3 mb-6 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <FlaskConical className="w-4 h-4 text-brand-600" />
                      <span>Recommended Diagnostic Tests</span>
                    </h4>
                    <div className="space-y-2">
                      {result.recommended_tests.map((test, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-xs flex items-start justify-between gap-3"
                        >
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {test.name}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                              {test.purpose}
                            </span>
                          </div>
                          <span className="flex-shrink-0 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            {test.urgency}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Immediate Actions */}
                {result.immediate_actions?.length > 0 && (
                  <div className="space-y-2 mb-6 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Immediate Clinical Actions
                    </h4>
                    <ul className="space-y-1.5">
                      {result.immediate_actions.map((act, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={() => onConsultInChat(result)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Ask AI assistant About This</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Summary</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Idle Information & Instructions */
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                  <Info className="w-5 h-5 text-brand-600" />
                  <span>How AI Early Disease Prediction Works</span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Gemini reviews your entries and suggests topics for
                  discussion. Results may be incomplete or incorrect.
                </p>
              </div>

              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-100 dark:border-brand-900">
                  <Thermometer className="w-5 h-5 text-brand-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      Vital Signs Matter
                    </span>
                    <span>
                      Use measured values with the units shown. Leave unknown
                      values blank.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-medical-teal/10 dark:bg-medical-teal/20 border border-medical-teal/20">
                  <FlaskConical className="w-5 h-5 text-medical-teal flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      Lab Test Recommendations
                    </span>
                    <span>
                      For every potential condition, specific confirmatory tests
                      (e.g. CBC, Lipid Profile, Chest X-Ray) are suggested with
                      urgency indicators.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900">
                  <ShieldAlert className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      Emergency Red Flags
                    </span>
                    <span>
                      Simple keyword checks can miss emergencies or give false
                      alerts. Never rely on this app for urgent care.
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed border border-slate-200 dark:border-slate-700">
                <p>
                  <strong>Disclaimer:</strong> This application is an
                  AI-assisted health decision-support tool. It does not provide
                  definitive medical diagnoses or replace a licensed medical
                  physician.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
