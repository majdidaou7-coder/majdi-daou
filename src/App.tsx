import React, { useEffect, useState, useRef } from "react";
import { 
  Wifi, ShieldCheck, Activity, Laptop, RefreshCw, 
  HelpCircle, AlertTriangle, Cpu, Terminal, Sliders, Check, Copy, WifiOff 
} from "lucide-react";
import { NetworkScanResult } from "./types";
import { NetworkRadar } from "./components/NetworkRadar";
import { DeviceTable } from "./components/DeviceTable";
import { SignalStrengthChart } from "./components/SignalStrengthChart";
import { LocalAgentGuide } from "./components/LocalAgentGuide";

export default function App() {
  const [scanResult, setScanResult] = useState<NetworkScanResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [history, setHistory] = useState<{ time: string; strength: number }[]>([]);
  const [isTogglingMode, setIsTogglingMode] = useState(false);
  const [customSsid, setCustomSsid] = useState("");
  const [isSettingSsid, setIsSettingSsid] = useState(false);
  const [copiedIp, setCopiedIp] = useState<string | null>(null);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initial load & Polling
  useEffect(() => {
    fetchStatus();

    // Poll every 5 seconds to capture real-time fluctuations
    pollIntervalRef.current = setInterval(() => {
      fetchStatus(true);
    }, 5000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  // Sync signal strength history
  useEffect(() => {
    if (scanResult?.wifi) {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setHistory((prev) => {
        // Limit timeline to 15 data points
        const next = [...prev, { time: timeStr, strength: scanResult.wifi!.signalStrength }];
        if (next.length > 15) {
          return next.slice(next.length - 15);
        }
        return next;
      });
    }
  }, [scanResult?.wifi?.signalStrength]);

  const fetchStatus = async (isPolling = false) => {
    if (!isPolling) setLoading(true);
    try {
      const res = await fetch("/api/status");
      if (res.ok) {
        const data: NetworkScanResult = await res.json();
        setScanResult(data);
      }
    } catch (e) {
      console.error("Error fetching network status:", e);
    } finally {
      if (!isPolling) setLoading(false);
    }
  };

  const triggerFullScan = async () => {
    setScanning(true);
    try {
      const res = await fetch("/api/scan", { method: "POST" });
      if (res.ok) {
        const data: NetworkScanResult = await res.json();
        setScanResult(data);
      }
    } catch (e) {
      console.error("Error running network sweep:", e);
    } finally {
      setScanning(false);
    }
  };

  const toggleScanMode = async () => {
    setIsTogglingMode(true);
    try {
      const res = await fetch("/api/toggle-mode", { method: "POST" });
      if (res.ok) {
        await fetchStatus();
      }
    } catch (e) {
      console.error("Error toggling scan mode:", e);
    } finally {
      setIsTogglingMode(false);
    }
  };

  const handleForceSsid = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSettingSsid(true);
    try {
      const res = await fetch("/api/force-ssid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ssid: customSsid }),
      });
      if (res.ok) {
        await fetchStatus();
        setCustomSsid("");
      }
    } catch (e) {
      console.error("Error forcing SSID:", e);
    } finally {
      setIsSettingSsid(false);
    }
  };

  const handlePingDevice = async (ip: string) => {
    const res = await fetch("/api/ping-device", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ip }),
    });
    if (res.ok) {
      const data = await res.json();
      // Instantly update target device latency in UI
      setScanResult(prev => {
        if (!prev) return null;
        return {
          ...prev,
          devices: prev.devices.map(d => d.ip === ip ? { ...d, latencyMs: data.latencyMs, lastSeen: new Date().toISOString() } : d)
        };
      });
      return data;
    }
    throw new Error("Ping request failed");
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIp(id);
    setTimeout(() => setCopiedIp(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4" id="app-loading-screen">
        <div className="relative w-12 h-12 mb-4" id="loading-spinner">
          <div className="absolute inset-0 border-4 border-slate-850 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-t-blue-500 rounded-full animate-spin"></div>
        </div>
        <p className="font-mono text-xs uppercase tracking-widest text-slate-500 animate-pulse" id="loading-text">
          Loading Network Scanner Agent...
        </p>
      </div>
    );
  }

  const isSimulation = scanResult?.scanner?.isSimulation ?? true;
  const wifiActive = !!scanResult?.wifi;
  const devicesList = scanResult?.devices ?? [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans antialiased pb-12 selection:bg-blue-500/30 selection:text-blue-100" id="main-app-container">
      
      {/* Dynamic Header */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-40 transition-all px-4 sm:px-6 lg:px-8 py-3.5" id="app-header">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4" id="header-inner">
          <div className="flex items-center gap-3" id="header-brand-box">
            <div className="w-10 h-10 rounded bg-blue-600 flex items-center justify-center border border-blue-500/20" id="brand-logo-wrapper">
              <Wifi className="w-5.5 h-5.5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2" id="app-main-title">
                Wi-Fi Signal & Device Monitor
              </h1>
              <p className="text-[10px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5" id="app-sub-title">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                LOCAL TELEMETRY SYSTEM
              </p>
            </div>
          </div>

          {/* Quick Actions / Configuration */}
          <div className="flex items-center gap-2" id="header-actions">
            {/* Toggle Mode Button */}
            <button
              id="btn-toggle-mode"
              onClick={toggleScanMode}
              disabled={isTogglingMode}
              className={`px-3 py-1.5 rounded border text-[10px] font-mono font-bold transition-all flex items-center gap-1.5 ${
                isSimulation
                  ? "bg-slate-900 border-slate-800 text-blue-400 hover:bg-slate-850"
                  : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850"
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              {isTogglingMode ? "SWITCHING..." : isSimulation ? "USING SIMULATION" : "LIVE PHYSICAL INFO"}
            </button>

            {/* Sweep Scan Now Button */}
            <button
              id="btn-trigger-scan"
              onClick={triggerFullScan}
              disabled={scanning}
              className={`px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] font-mono rounded uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                scanning ? "opacity-55 cursor-not-allowed" : ""
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? "animate-spin" : ""}`} />
              {scanning ? "Sweeping Subnet..." : "Sweep Subnet"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6" id="app-main-content">
        
        {/* Sandbox Warning Banner */}
        {isSimulation && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4" id="simulation-banner">
            <div className="flex items-start gap-3" id="banner-text-box">
              <AlertTriangle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200" id="banner-title">
                  Sandbox Active: Simulated Network Enabled
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed mt-1" id="banner-desc">
                  Since this container runs in a cloud environment without local hardware, network signals and device scan sweep loops are simulated to display full telemetry stats.
                </p>
              </div>
            </div>
            
            {/* Quick Ssid Change */}
            <form onSubmit={handleForceSsid} className="flex items-center gap-2 shrink-0" id="force-ssid-form">
              <input
                id="force-ssid-input"
                type="text"
                placeholder="SIMULATE SSID..."
                className="bg-slate-950 border border-slate-800 rounded px-2.5 py-1 text-[10px] font-mono text-slate-200 placeholder-slate-700 focus:outline-none focus:border-blue-500"
                value={customSsid}
                onChange={(e) => setCustomSsid(e.target.value)}
              />
              <button
                id="force-ssid-submit"
                type="submit"
                disabled={isSettingSsid}
                className="bg-slate-800 hover:bg-slate-750 text-slate-300 font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded border border-slate-700 transition-colors"
              >
                SET SSID
              </button>
            </form>
          </div>
        )}

        {/* Dashboard Grid Row 1: Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="dashboard-stats-row">
          
          {/* Stat 1: Network Name */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5" id="stat-ssid">
            <div className="p-2 bg-slate-950 border border-slate-800 text-blue-500 rounded" id="stat-ssid-icon">
              <Wifi className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[9px] uppercase font-mono tracking-wider text-slate-500">Connected Wi-Fi</div>
              <div className="text-xs font-bold font-mono text-slate-100 truncate" id="stat-ssid-value">
                {scanResult?.wifi?.ssid || "Disconnected"}
              </div>
            </div>
          </div>

          {/* Stat 2: Active IP */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5" id="stat-ip">
            <div className="p-2 bg-slate-950 border border-slate-800 text-blue-500 rounded" id="stat-ip-icon">
              <Laptop className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[9px] uppercase font-mono tracking-wider text-slate-500">Your Machine IP</div>
              <div className="text-xs font-bold font-mono text-slate-100 flex items-center gap-1 group" id="stat-ip-value">
                <span className="truncate">{scanResult?.network?.ip || "0.0.0.0"}</span>
                {scanResult?.network?.ip && (
                  <button
                    onClick={() => copyToClipboard(scanResult.network!.ip, "my-ip")}
                    className="text-slate-600 hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded"
                  >
                    {copiedIp === "my-ip" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Stat 3: Router Gateway */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5" id="stat-gateway">
            <div className="p-2 bg-slate-950 border border-slate-800 text-emerald-500 rounded" id="stat-gateway-icon">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[9px] uppercase font-mono tracking-wider text-slate-500">Gateway Route</div>
              <div className="text-xs font-bold font-mono text-slate-100 flex items-center gap-1 group" id="stat-gateway-value">
                <span className="truncate">{scanResult?.network?.gateway || "192.168.1.1"}</span>
                {scanResult?.network?.gateway && (
                  <button
                    onClick={() => copyToClipboard(scanResult.network!.gateway!, "gateway-ip")}
                    className="text-slate-600 hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded"
                  >
                    {copiedIp === "gateway-ip" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Stat 4: Total Hosts */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5" id="stat-hosts">
            <div className="p-2 bg-slate-950 border border-slate-800 text-purple-500 rounded" id="stat-hosts-icon">
              <Activity className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[9px] uppercase font-mono tracking-wider text-slate-500">Active Subnet Hosts</div>
              <div className="text-xs font-bold font-mono text-slate-100 truncate" id="stat-hosts-value">
                {devicesList.length} ONLINE
              </div>
            </div>
          </div>

        </div>

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-core-split">
          
          {/* Left Visual Column */}
          <div className="lg:col-span-1 space-y-6" id="dashboard-visual-col">
            {/* Wi-Fi Radar Component */}
            <NetworkRadar
              wifi={scanResult?.wifi || null}
              network={scanResult?.network || null}
              scanning={scanning}
              isSimulation={isSimulation}
            />

            {/* Live Chart Timeline */}
            {wifiActive && (
              <SignalStrengthChart history={history} />
            )}
          </div>

          {/* Right Detailed List Column */}
          <div className="lg:col-span-2" id="dashboard-details-col">
            <DeviceTable
              devices={devicesList}
              onPingDevice={handlePingDevice}
            />
          </div>

        </div>

        {/* Local Setup Integration Guide */}
        <LocalAgentGuide />

      </main>

      {/* Footer copyright */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 border-t border-slate-900 pt-6 text-center text-xs text-slate-500 font-mono" id="app-footer">
        <div>Wi-Fi Presence Signal & Subnet Monitor • Designed with Absolute Craftsmanship</div>
        <div className="mt-1">Node.js Express Backend • React Vite Frontend</div>
      </footer>

    </div>
  );
}
