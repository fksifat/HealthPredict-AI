import SignIn from "./components/SignIn";
import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import EmergencyBanner from "./components/EmergencyBanner";
import SettingsModal from "./components/SettingsModal";
import DashboardTab from "./components/DashboardTab";
import SymptomCheckerTab from "./components/SymptomCheckerTab";
import ReportAnalyzerTab from "./components/ReportAnalyzerTab";
import ChatbotTab from "./components/ChatbotTab";
import HistoryTab from "./components/HistoryTab";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("healthpredict_theme") === "dark";
  });

  const [owner, setOwner] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [patientProfile, setPatientProfile] = useState({
    name: "",
    age: "",
    gender: "Unspecified",
  });
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());

  useEffect(() => {
    localStorage.removeItem("healthpredict_api_key");
    localStorage.removeItem("healthpredict_profile");
    localStorage.removeItem("healthpredict_chat_session");
  }, []);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [serverOnline, setServerOnline] = useState(true);

  // Cross-tab context passing (e.g. from Symptom assessment to Chatbot)
  const [chatContext, setChatContext] = useState(null);
  const [chatContextType, setChatContextType] = useState(null);

  // Check backend health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok) {
          setServerOnline(true);
        } else {
          setServerOnline(false);
        }
      } catch {
        setServerOnline(false);
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 25000);
    return () => clearInterval(interval);
  }, []);

  // Sync dark mode class with html element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("healthpredict_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("healthpredict_theme", "light");
    }
  }, [darkMode]);

  // Handler to jump to Chat with context
  const handleConsultInChat = (item, type = "assessment") => {
    setChatContext(item);
    setChatContextType(type);
    setActiveTab("chat");
  };

  const handleClearChatContext = () => {
    setChatContext(null);
    setChatContextType(null);
  };

  if (!owner) return <SignIn onSuccess={setOwner} />;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Emergency Alert Banner */}
      <EmergencyBanner />

      {/* Main Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenSettings={() => setIsSettingsOpen(true)}
        serverOnline={serverOnline}
      />

      <div className="flex items-center gap-3 px-4 py-2 bg-brand-50 dark:bg-slate-900 text-xs no-print">
        <p className="flex-1">
          Educational demo · AI requests share inputs with Gemini. Verify all
          results. Older records may contain sample data.
        </p>
        <span>{owner}</span>
        <button
          className="font-semibold underline"
          onClick={() => window.location.reload()}
        >
          Sign out
        </button>
      </div>
      <main className="flex-1">
        {activeTab === "dashboard" && (
          <DashboardTab
            onNavigate={(tab) => setActiveTab(tab)}
            onViewAssessment={(ass) => handleConsultInChat(ass, "assessment")}
            onViewReport={(rep) => handleConsultInChat(rep, "report")}
          />
        )}

        {activeTab === "symptoms" && (
          <SymptomCheckerTab
            apiKey={apiKey}
            patientProfile={patientProfile}
            onConsultInChat={(result) =>
              handleConsultInChat(result, "assessment")
            }
          />
        )}

        {activeTab === "reports" && (
          <ReportAnalyzerTab
            apiKey={apiKey}
            onConsultInChat={(result) => handleConsultInChat(result, "report")}
          />
        )}

        {activeTab === "chat" && (
          <ChatbotTab
            sessionId={sessionId}
            setSessionId={setSessionId}
            apiKey={apiKey}
            contextItem={chatContext}
            contextType={chatContextType}
            onClearContext={handleClearChatContext}
          />
        )}

        {activeTab === "history" && (
          <HistoryTab
            onConsultInChat={(item, type) => handleConsultInChat(item, type)}
          />
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={apiKey}
        setApiKey={setApiKey}
        patientProfile={patientProfile}
        setPatientProfile={setPatientProfile}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-center text-xs text-slate-500 dark:text-slate-400 no-print transition-colors">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            © {new Date().getFullYear()} HealthPredict AI • Educational health
            assistant
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab("symptoms")}
              className="hover:text-brand-600"
            >
              Symptom Checker
            </button>
            <button
              onClick={() => setActiveTab("reports")}
              className="hover:text-brand-600"
            >
              Report OCR
            </button>
            <button
              onClick={() => setActiveTab("chat")}
              className="hover:text-brand-600"
            >
              AI assistant
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="hover:text-brand-600"
            >
              Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
