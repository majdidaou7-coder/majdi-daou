import React from "react";
import { Wifi, WifiOff, Shield, Activity, Radio, Cpu } from "lucide-react";
import { WifiStatus, NetworkInterface } from "../types";

interface NetworkRadarProps {
  wifi: WifiStatus | null;
  network: NetworkInterface | null;
  scanning: boolean;
  isSimulation: boolean;
}

export const NetworkRadar: React.FC<NetworkRadarProps> = ({
  wifi,
  network,
  scanning,
  isSimulation,
}) => {
  const signal = wifi?.signalStrength ?? 0;

  // Determine signal color and description
  const getSignalMeta = (strength: number) => {
    if (strength >= 80) return { color: "text-blue-500", bg: "bg-blue-500", text: "Excellent Connection", border: "border-blue-500/30", strokeColor: "text-blue-500" };
    if (strength >= 60) return { color: "text-emerald-400", bg: "bg-emerald-500", text: "Good Connection", border: "border-emerald-500/30", strokeColor: "text-emerald-400" };
    if (strength >= 40) return { color: "text-amber-400", bg: "bg-amber-500", text: "Fair Connection", border: "border-amber-500/30", strokeColor: "text-amber-400" };
    return { color: "text-rose-500", bg: "bg-rose-500", text: "Weak Connection", border: "border-rose-500/30", strokeColor: "text-rose-500" };
  };

  const meta = getSignalMeta(signal);

  // SVG dash offset calculation for r=70 (circumference is ~440)
  const strokeDashoffset = 440 - (440 * Math.max(0, Math.min(100, signal))) / 100;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden flex flex-col items-center justify-center min-h-[360px]" id="network-radar-container">
      {/* Simulation Watermark Badge */}
      <div className="absolute top-4 left-4 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-medium border border-slate-800 bg-slate-950/40" id="badge-mode-indicator">
        <span className={`w-1.5 h-1.5 rounded-full ${isSimulation ? "bg-blue-500 animate-pulse" : "bg-emerald-400 animate-pulse"}`}></span>
        <span className="text-slate-500">{isSimulation ? "SIMULATED MODE" : "PHYSICAL OS LIVE"}</span>
      </div>

      {/* Network Interface Indicator */}
      <div className="absolute top-4 right-4 text-[10px] font-mono text-slate-500 bg-slate-950/20 px-2 py-1 rounded border border-slate-800/60" id="adapter-info">
        ADAPTER: {network?.name || "NONE"}
      </div>

      {wifi ? (
        <div className="flex flex-col items-center w-full z-10 pt-4" id="radar-active-status">
          {/* Circular Geometric Progress ring */}
          <div className="relative w-40 h-40 flex items-center justify-center mb-6" id="radar-circle-outer">
            <svg className="w-full h-full transform -rotate-90">
              {/* Background circle */}
              <circle 
                cx="80" 
                cy="80" 
                r="70" 
                stroke="currentColor" 
                strokeWidth="8" 
                fill="transparent" 
                className="text-slate-800/60" 
              />
              {/* Foreground animated signal progress ring */}
              <circle 
                cx="80" 
                cy="80" 
                r="70" 
                stroke="currentColor" 
                strokeWidth="8" 
                fill="transparent" 
                strokeDasharray="440" 
                strokeDashoffset={strokeDashoffset} 
                className={`transition-all duration-1000 ease-out ${meta.strokeColor}`} 
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center" id="radar-center-data">
              <span className="text-4xl font-extrabold text-white font-display tracking-tight">{signal}</span>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-semibold">STRENGTH %</span>
            </div>
          </div>

          {/* SSID & Network Specifics */}
          <div className="text-center mb-5" id="ssid-block">
            <h3 className="text-lg font-bold text-slate-100 font-display tracking-tight mb-1" id="wifi-ssid-title">{wifi.ssid}</h3>
            <div className="flex items-center justify-center gap-4 text-[11px] text-slate-400 font-mono" id="wifi-attributes">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-slate-500" />
                {wifi.frequency || "5 GHz"}
              </span>
              <span className="h-3 w-px bg-slate-800"></span>
              <span className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-slate-500" />
                {wifi.security || "WPA2/WPA3"}
              </span>
            </div>
          </div>

          {/* Tech Grid Details */}
          <div className="grid grid-cols-3 gap-2 w-full border-t border-slate-800/80 pt-4" id="tech-metrics-grid">
            <div className="text-center p-2 rounded bg-slate-950/30 border border-slate-800/40" id="metric-channel">
              <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-0.5">Channel</div>
              <div className="text-xs font-semibold font-mono text-slate-200">{wifi.channel || "Auto"}</div>
            </div>
            <div className="text-center p-2 rounded bg-slate-950/30 border border-slate-800/40" id="metric-speed">
              <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-0.5">Link Rate</div>
              <div className="text-xs font-semibold font-mono text-slate-200">{wifi.speed ? `${wifi.speed} Mbps` : "N/A"}</div>
            </div>
            <div className="text-center p-2 rounded bg-slate-950/30 border border-slate-800/40" id="metric-standard">
              <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-0.5">Protocol</div>
              <div className="text-[10px] font-semibold font-mono text-slate-200 truncate">{wifi.standard ? wifi.standard.split(" ")[0] : "802.11"}</div>
            </div>
          </div>
          <p className={`mt-4 text-xs font-semibold font-mono tracking-wider uppercase ${meta.color}`}>{meta.text}</p>
        </div>
      ) : (
        <div className="text-center py-8 z-10 flex flex-col items-center justify-center" id="radar-no-wifi">
          <div className="w-20 h-20 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center mb-4 text-slate-500" id="wifi-off-wrapper">
            <WifiOff className="w-10 h-10" />
          </div>
          <h3 className="text-lg font-bold text-slate-200 font-display mb-1" id="no-wifi-title">Wi-Fi Disabled or Not Detected</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto" id="no-wifi-desc">
            Make sure your computer's Wi-Fi card is enabled and connected to an active wireless router network.
          </p>
        </div>
      )}

      {/* Loading overlay for live scanning */}
      {scanning && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center" id="scanning-overlay">
          <div className="relative w-16 h-16 mb-4" id="scanning-spinner-wrapper">
            <div className="absolute inset-0 border-4 border-cyan-500/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-cyan-400 rounded-full animate-spin"></div>
          </div>
          <div className="text-sm font-mono text-cyan-400 animate-pulse" id="scanning-overlay-text">
            Sweeping Subnet Range...
          </div>
          <div className="text-[10px] font-mono text-slate-500 mt-1" id="scanning-overlay-sub">
            Pinging host range & querying local ARP table
          </div>
        </div>
      )}
    </div>
  );
};
