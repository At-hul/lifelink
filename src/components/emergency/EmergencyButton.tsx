"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Phone, X, ShieldAlert, Radio, Siren } from "lucide-react";

const EMERGENCY_NUMBER = "112";

const STAGES = [
  { label: "Activating Code Red...", icon: ShieldAlert, delay: 0 },
  { label: "Locating nearest emergency unit...", icon: Radio, delay: 1500 },
  { label: "Contacting emergency services...", icon: Phone, delay: 3000 },
  { label: "Dispatching ambulance...", icon: Siren, delay: 4800 },
];

export default function EmergencyButton() {
  const [active, setActive] = useState(false);
  const [stage, setStage] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active) return;
    setStage(0);
    setDone(false);

    const timers = STAGES.map(({ delay }, i) =>
      setTimeout(() => setStage(i), delay)
    );
    const doneTimer = setTimeout(() => setDone(true), 6500);

    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(doneTimer);
    };
  }, [active]);

  function handleActivate() {
    setActive(true);
    // In a real app: window.location.href = `tel:${EMERGENCY_NUMBER}`;
  }

  function handleClose() {
    setActive(false);
    setStage(0);
    setDone(false);
  }

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={handleActivate}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 active:scale-95"
        aria-label="Emergency"
      >
        <Phone className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-400 rounded-full animate-ping" />
      </button>

      {/* Overlay */}
      {active && (
        <div className="fixed inset-0 z-[9999] bg-black/90 flex flex-col items-center justify-center p-6">
          {/* Red pulse rings */}
          <div className="relative mb-8">
            <div className="absolute inset-0 rounded-full bg-red-500/20 animate-ping scale-150" />
            <div className="absolute inset-0 rounded-full bg-red-500/10 animate-ping scale-[2.5]" style={{ animationDelay: "300ms" }} />
            <div className="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center shadow-2xl shadow-red-500/50">
              <ShieldAlert className="w-12 h-12 text-white" />
            </div>
          </div>

          <h1 className="text-4xl font-black text-red-500 tracking-widest mb-2 animate-pulse">
            CODE RED
          </h1>
          <p className="text-slate-400 text-sm mb-8">Emergency services are being notified</p>

          {/* Stage progress */}
          <div className="w-full max-w-sm space-y-3 mb-8">
            {STAGES.map(({ label, icon: Icon }, i) => (
              <div
                key={i}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-500 ${
                  i <= stage
                    ? "bg-red-900/60 border border-red-700 opacity-100"
                    : "bg-white/5 border border-white/10 opacity-30"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    i < stage
                      ? "bg-green-500"
                      : i === stage
                      ? "bg-red-600 animate-pulse"
                      : "bg-white/10"
                  }`}
                >
                  {i < stage ? (
                    <span className="text-white text-xs font-bold">✓</span>
                  ) : (
                    <Icon className="w-4 h-4 text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-white font-medium">{label}</p>
                  {i === stage && !done && (
                    <div className="w-full h-1 bg-white/10 rounded-full mt-1 overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full animate-[progress_1.5s_ease-in-out_infinite]" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Final state */}
          {done ? (
            <div className="text-center space-y-3">
              <div className="text-5xl">🚑</div>
              <p className="text-green-400 font-bold text-lg">Emergency Services Contacted</p>
              <p className="text-slate-400 text-sm">
                Calling <span className="text-white font-mono font-bold">{EMERGENCY_NUMBER}</span>
              </p>
              <p className="text-slate-500 text-xs">Stay calm. Help is on the way.</p>
              <Button
                variant="outline"
                className="mt-4 border-slate-600 text-slate-300 hover:bg-slate-800"
                onClick={handleClose}
              >
                <X className="w-4 h-4 mr-2" /> Dismiss
              </Button>
            </div>
          ) : (
            <button
              onClick={handleClose}
              className="text-slate-500 hover:text-slate-300 text-sm flex items-center gap-1.5 transition-colors"
            >
              <X className="w-4 h-4" /> Cancel
            </button>
          )}
        </div>
      )}
    </>
  );
}
