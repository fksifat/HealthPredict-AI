import SignIn from "./components/SignIn";
import { lazy, Suspense, useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import SettingsModal from "./components/SettingsModal";
import DashboardTab from "./components/DashboardTab";
import SymptomCheckerTab from "./components/SymptomCheckerTab";
import ReportAnalyzerTab from "./components/ReportAnalyzerTab";
import ChatbotTab from "./components/ChatbotTab";
import MedicineTab from "./components/MedicineTab";
import HistoryTab from "./components/HistoryTab";

const Hospitals = lazy(() => import("./components/Hospitals"));

export default function App() {
  const [activeTab, navigate] = useState("dashboard");
  const [medicineContext, setMedicineContext] = useState(null);
  const setActiveTab = (tab) => {
    if (tab !== "chat") handleClearChatContext();
    setRecord(null);
    setMedicineContext(null);
    navigate(tab);
  };
  const openMedicines = (context) => {
    setMedicineContext(context);
    navigate("medicines");
  };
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
  const [record, setRecord] = useState(null);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  // Cross-tab context passing (e.g. from Symptom assessment to Chatbot)
  const [chatContext, setChatContext] = useState(null);
  const [chatContextType, setChatContextType] = useState(null);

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
    setSessionId(crypto.randomUUID());
    setChatContext(item);
    setChatContextType(type);
    setActiveTab("chat");
  };

  const handleClearChatContext = () => {
    setChatContext(null);
    setChatContextType(null);
  };

  const hospitals = (
    <Suspense
      fallback={
        <p className="page" role="status">
          Loading hospital finder…
        </p>
      }
    >
      <Hospitals />
    </Suspense>
  );
  if (!owner)
    return activeTab === "hospitals" ? (
      <main className="max-w-5xl mx-auto">
        <button
          className="action mt-6 ml-5"
          onClick={() => setActiveTab("dashboard")}
        >
          ← Back to sign in
        </button>
        {hospitals}
      </main>
    ) : (
      <SignIn
        onSuccess={setOwner}
        onHospitals={() => setActiveTab("hospitals")}
      />
    );
  return (
    <div className="workspace">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenSettings={() => setIsSettingsOpen(true)}
        owner={owner}
      />
      <main className="content">
        {activeTab === "hospitals" && hospitals}
        {activeTab === "dashboard" && (
          <DashboardTab
            onNavigate={(tab) => setActiveTab(tab)}
            onView={(item) => {
              setActiveTab("history");
              setRecord(item);
            }}
          />
        )}

        {activeTab === "symptoms" && (
          <SymptomCheckerTab
            onHospitals={() => setActiveTab("hospitals")}
            onMedicines={openMedicines}
            apiKey={apiKey}
            patientProfile={patientProfile}
            onConsultInChat={(result) =>
              handleConsultInChat(result, "assessment")
            }
          />
        )}

        {activeTab === "reports" && (
          <ReportAnalyzerTab
            onMedicines={openMedicines}
            apiKey={apiKey}
            onConsultInChat={(result) => handleConsultInChat(result, "report")}
          />
        )}

        {activeTab === "medicines" && (
          <MedicineTab
            apiKey={apiKey}
            context={medicineContext}
            profile={patientProfile}
          />
        )}

        {activeTab === "chat" && (
          <ChatbotTab
            onHospitals={() => setActiveTab("hospitals")}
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
            initialRecord={record}
            onConsultInChat={(item, type) => handleConsultInChat(item, type)}
          />
        )}
      </main>

      {isSettingsOpen && (
        <SettingsModal
          onClose={() => setIsSettingsOpen(false)}
          apiKey={apiKey}
          setApiKey={setApiKey}
          patientProfile={patientProfile}
          setPatientProfile={setPatientProfile}
        />
      )}
    </div>
  );
}
