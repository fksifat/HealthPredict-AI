import { signOut } from "../api";
import {
  LayoutDashboard,
  Stethoscope,
  Files,
  Pill,
  MessageCircle,
  History,
  MapPin,
  Settings,
  Sun,
  Moon,
  LogOut,
} from "lucide-react";

const items = [
  ["dashboard", "Overview", LayoutDashboard],
  ["symptoms", "Symptoms", Stethoscope],
  ["reports", "Reports", Files],
  ["medicines", "Medicines", Pill],
  ["chat", "Chat", MessageCircle],
  ["history", "History", History],
  ["hospitals", "Hospitals", MapPin],
];

export function Logo() {
  return (
    <span className="wordmark">
      <svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true">
        <rect width="36" height="36" rx="11" fill="#086455" />
        <path
          d="M18 7v22M7 18h22"
          stroke="#dbf7cf"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M5 18h9l3-6 3 12 3-6h8"
          stroke="#086455"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
        />
      </svg>
      HealthPredict
    </span>
  );
}

export default function Navbar({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  onOpenSettings,
  owner,
}) {
  const Theme = darkMode ? Sun : Moon;
  return (
    <header className="sidebar no-print">
      <button
        onClick={() => setActiveTab("dashboard")}
        aria-label="HealthPredict overview"
      >
        <Logo />
      </button>
      <nav aria-label="Health tools">
        {items.map(([id, title, Icon]) => (
          <button
            key={id}
            aria-current={activeTab === id ? "page" : undefined}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={18} />
            {title}
          </button>
        ))}
      </nav>
      <div className="tools">
        <button onClick={onOpenSettings} aria-label="Settings" title="Settings">
          <Settings size={18} />
          <span>Settings</span>
        </button>
        <button
          onClick={() => setDarkMode(!darkMode)}
          title={darkMode ? "Light mode" : "Dark mode"}
          aria-label={darkMode ? "Light mode" : "Dark mode"}
        >
          <Theme size={18} />
          <span>{darkMode ? "Light" : "Dark"} mode</span>
        </button>
        <div className="account">
          <span className="truncate">{owner}</span>
          <button aria-label="Sign out" title="Sign out" onClick={signOut}>
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
