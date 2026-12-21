import React from "react";
import {
  Activity,
  Stethoscope,
  FileText,
  MessageSquare,
  LayoutDashboard,
  History,
  Settings,
  Sun,
  Moon,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

export default function Navbar({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  onOpenSettings,
  serverOnline,
}) {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    {
      id: "symptoms",
      label: "Symptom Checker & Prediction",
      icon: Stethoscope,
    },
    { id: "reports", label: "Report & Prescription Analyzer", icon: FileText },
    { id: "chat", label: "AI Medical Chat", icon: MessageSquare },
    { id: "history", label: "Medical History", icon: History },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div
            onClick={() => setActiveTab("dashboard")}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-medical-teal flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-brand-600 via-blue-600 to-medical-teal bg-clip-text text-transparent">
                  HealthPredict
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Clinical Diagnostics & Assistant
              </p>
            </div>
          </div>

          {/* Nav Items Desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? "bg-brand-50 text-brand-700 shadow-sm border border-brand-200/80 dark:bg-brand-950/70 dark:text-brand-300 dark:border-brand-800/80"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${isActive ? "text-brand-600 dark:text-brand-400" : "text-slate-400"}`}
                  />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls (Theme, Server Status, Settings) */}
          <div className="flex items-center gap-2.5">
            {/* Server Status Indicator */}
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                serverOnline
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800"
                  : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800"
              }`}
              title={
                serverOnline
                  ? "Backend API & Gemini Connected"
                  : "Backend Server Offline"
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${serverOnline ? "bg-emerald-500 animate-ping" : "bg-rose-500"}`}
              />
              <span>{serverOnline ? "API Active" : "API Offline"}</span>
            </div>

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              title="Toggle Theme"
              aria-label="Toggle Theme"
            >
              {darkMode ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>

            {/* Settings Modal Button */}
            <button
              onClick={onOpenSettings}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
              title="Settings & API Key"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="md:hidden flex items-center justify-between border-t border-slate-200 dark:border-slate-800 py-2 overflow-x-auto gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/50"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
