import React, { useState } from "react";
import { AlertTriangle, X, ChevronRight } from "lucide-react";

export default function EmergencyBanner() {
  const [isOpen, setIsOpen] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white shadow-md text-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 py-2.5 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="p-1.5 bg-white/20 rounded-lg flex-shrink-0 animate-bounce">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold">Medical Emergency Notice: </span>
            <span className="text-rose-100">
              If you have crushing chest pain, difficulty breathing, or stroke
              symptoms, call emergency services immediately.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs text-rose-100 hover:text-white underline underline-offset-2 px-2 py-1 flex items-center gap-0.5"
          >
            <span>{showDetails ? "Hide Red Flags" : "View Red Flags"}</span>
            <ChevronRight
              className={`w-3.5 h-3.5 transition-transform ${showDetails ? "rotate-90" : ""}`}
            />
          </button>

          <button
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-lg hover:bg-white/20 text-rose-100 hover:text-white transition-colors ml-1"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showDetails && (
        <div className="bg-rose-900/90 border-t border-rose-500/30 px-4 py-3 sm:px-6 lg:px-8 text-xs text-rose-100">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="font-semibold text-white mb-1">
                ❤️ Cardiac Emergencies
              </p>
              <p>
                Crushing chest pressure radiating to left arm/jaw, sudden cold
                sweats, extreme nausea with palpitations.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white mb-1">
                🧠 Neurological (FAST)
              </p>
              <p>
                Facial drooping, Arm weakness, Slurred speech, sudden loss of
                balance or unilateral paralysis.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white mb-1">
                🫁 Respiratory & Anaphylaxis
              </p>
              <p>
                Severe shortness of breath, bluish lips/face, severe allergic
                swelling of lips/throat, coughing blood.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
