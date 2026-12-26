import { api } from "../api";
import React, { useState } from "react";
import {
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Printer,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Flame,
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
  onMedicines,
  onHospitals,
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
    name = name.trim();
    if (!name) return;
    setResult(null);
    setError(null);
    if (symptoms.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      setError("This symptom is already on the list.");
      return;
    }
    setSymptoms([
      ...symptoms,
      { name: name.trim(), severity: 5, duration: "", details: "" },
    ]);
    setCustomSymptom("");
  };

  const removeSymptom = (index) => {
    setResult(null);
    setSymptoms(symptoms.filter((_, i) => i !== index));
  };

  const updateSymptom = (index, field, value) => {
    const updated = [...symptoms];
    updated[index] = { ...updated[index], [field]: value };
    setSymptoms(updated);
  };

  const toggleCondition = (condition) => {
    if (medicalHistory.includes(condition)) {
      setResult(null);
      setMedicalHistory(medicalHistory.filter((c) => c !== condition));
    } else {
      setResult(null);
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
    if (customSymptom.trim()) {
      setError("Add your typed symptom or clear the input before submitting.");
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
        severity: Number(s.severity),
        duration: s.duration.trim() || "Unknown",
        details: s.details,
      })),
      vitals: {
        systolic_bp: systolicBp ? Number(systolicBp) : null,
        diastolic_bp: diastolicBp ? Number(diastolicBp) : null,
        heart_rate: heartRate ? Number(heartRate) : null,
        temperature: temperature ? Number(temperature) : null,
        blood_glucose: bloodGlucose ? Number(bloodGlucose) : null,
        oxygen_saturation: oxygenSaturation ? Number(oxygenSaturation) : null,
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
      setError(err.message || "Could not reach the server. Try again.");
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
      <div className="mb-6">
        <h1>Check symptoms</h1>
        <p className="subtitle">
          Enter the symptoms you want to discuss. For emergencies, call local
          emergency services now.
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left / Top Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6 no-print">
          <form
            onSubmit={handleSubmitAssessment}
            onChange={() => {
              setResult(null);
              setError(null);
            }}
          >
            <fieldset disabled={loading} className="space-y-5 min-w-0">
              {/* Step 1: About you & Demographics */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                  <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 text-xs flex items-center justify-center font-bold">
                    1
                  </span>
                  <span>About you</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="patient-name"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Name (optional)
                    </label>
                    <input
                      id="patient-name"
                      type="text"
                      aria-label="Patient name"
                      maxLength={100}
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g. Alex"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="age"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Age <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="age"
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
                    <label
                      htmlFor="sex"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Sex (optional)
                    </label>
                    <select
                      id="sex"
                      aria-label="Sex"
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
                  <label
                    htmlFor="main-concern"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Main concern
                  </label>
                  <input
                    id="main-concern"
                    type="text"
                    aria-label="Main concern"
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
                    <span>Symptoms</span>
                  </h2>
                  <span className="text-xs text-slate-500 font-medium">
                    {symptoms.length} symptom{symptoms.length > 1 ? "s" : ""}{" "}
                    added
                  </span>
                </div>

                {/* Quick Symptom Chips */}
                <div className="mb-5">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                    Choose all that apply.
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
                    maxLength={160}
                    value={customSymptom}
                    onChange={(e) => setCustomSymptom(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSymptom(customSymptom);
                      }
                    }}
                    placeholder="Add another symptom"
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
                            aria-label={symptom.name + " severity"}
                            value={symptom.severity}
                            onChange={(e) =>
                              updateSymptom(idx, "severity", e.target.value)
                            }
                            className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-brand-600"
                          />
                        </div>

                        {/* Duration */}
                        <div>
                          <label
                            htmlFor={"duration-" + idx}
                            className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                          >
                            Duration
                          </label>
                          <input
                            id={"duration-" + idx}
                            type="text"
                            aria-label={symptom.name + " duration"}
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
                <h2>
                  <button
                    type="button"
                    aria-expanded={showVitals}
                    className="w-full flex items-center justify-between cursor-pointer select-none"
                    onClick={() => setShowVitals(!showVitals)}
                  >
                    <span className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 text-xs flex items-center justify-center font-bold">
                        3
                      </span>
                      <span>Vitals and medical history</span>
                      <span className="text-xs font-normal text-slate-500">
                        (Optional)
                      </span>
                    </span>
                    <span className="text-slate-400">
                      {showVitals ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </span>
                  </button>
                </h2>

                {showVitals && (
                  <div className="mt-5 space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800 animate-fade-in">
                    {/* Vital Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <fieldset>
                        <legend className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Blood Pressure (mmHg)
                        </legend>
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
                      </fieldset>

                      <div>
                        <label
                          htmlFor="temperature"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                        >
                          Body Temp (°F)
                        </label>
                        <input
                          id="temperature"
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
                        <label
                          htmlFor="heart-rate"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                        >
                          Heart Rate (bpm)
                        </label>
                        <input
                          id="heart-rate"
                          type="number"
                          placeholder="75"
                          aria-label="Heart rate"
                          value={heartRate}
                          onChange={(e) => setHeartRate(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="glucose"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                        >
                          Blood Glucose (mg/dL)
                        </label>
                        <input
                          id="glucose"
                          type="number"
                          placeholder="100"
                          step="any"
                          aria-label="Blood glucose (mg/dL)"
                          value={bloodGlucose}
                          onChange={(e) => setBloodGlucose(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="oxygen"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                        >
                          Oxygen Saturation (SpO2 %)
                        </label>
                        <input
                          id="oxygen"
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
                        <label
                          htmlFor="smoking"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                        >
                          Smoking
                        </label>
                        <select
                          id="smoking"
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
                        <label
                          htmlFor="alcohol"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                        >
                          Alcohol
                        </label>
                        <select
                          id="alcohol"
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
                        <label
                          htmlFor="activity"
                          className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                        >
                          Physical Activity
                        </label>
                        <select
                          id="activity"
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

              <p className="caption">
                Checking symptoms sends your entries to Gemini and saves the
                result in your history.
              </p>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-6 rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white font-bold text-base shadow-lg  flex items-center justify-center gap-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Checking symptoms…</span>
                  </>
                ) : (
                  <>
                    <span>Check symptoms</span>
                  </>
                )}
              </button>
            </fieldset>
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
                  <div className="mb-5 p-4 rounded-xl bg-rose-600 text-white shadow-lg space-y-2 ">
                    <div className="flex items-center gap-2 font-bold text-base">
                      <AlertTriangle className="w-5 h-5" />
                      <span>Possible emergency</span>
                    </div>
                    <p className="text-xs leading-relaxed text-rose-100">
                      {result.emergency_reason ||
                        "Severe symptoms detected requiring immediate hospital triage."}
                    </p>
                  </div>
                )}

                {result.is_emergency && (
                  <button className="secondary mb-4" onClick={onHospitals}>
                    Find nearby hospitals
                  </button>
                )}
                <div className="space-y-3 mb-6">
                  {result.predicted_diseases?.length > 0 && (
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Possible causes
                    </h4>
                  )}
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
                      <span>Tests to discuss</span>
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
                      Next steps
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

                {!result.is_emergency && (
                  <button
                    type="button"
                    onClick={() => onMedicines({ assessment: result })}
                    className="mb-4 text-sm font-semibold text-brand-700 dark:text-brand-300 underline"
                  >
                    Check medicines
                  </button>
                )}
                <div className="flex flex-col sm:flex-row gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={() => onConsultInChat(result)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Discuss in chat</span>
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
            <aside className="surface p-5 space-y-3">
              <h2>Before you submit</h2>
              <p className="subtitle">
                Add each symptom, adjust its severity and enter how long it has
                lasted. Leave unknown measurements blank.
              </p>
              <p className="caption">
                Gemini receives your entries for analysis. This is an
                educational tool and cannot diagnose a condition.
              </p>
              <button className="action" onClick={onHospitals}>
                Find nearby hospitals →
              </button>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
