import React, { useState } from "react";
import { Terminal, Copy, Check, Download, Info, Settings, HelpCircle } from "lucide-react";

export const LocalAgentGuide: React.FC = () => {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"win" | "mac" | "linux">("win");

  const runCommands = {
    win: `# 1. Download/extract the ZIP or clone this repo locally
# 2. Open PowerShell as Administrator
# 3. Navigate into the app root folder and run:
npm install
npm run dev

# The app will detect your Windows adapter via netsh,
# start the local Express server on port 3000, and launch the dashboard.`,
    mac: `# 1. Download/extract the ZIP or clone this repo locally
# 2. Open Terminal
# 3. Navigate into the app root folder and run:
npm install
npm run dev

# The app will query airport, execute local ping/arp, and host the dashboard on localhost:3000`,
    linux: `# 1. Download/extract the ZIP or clone this repo locally
# 2. Open Terminal and run:
npm install
npm run dev

# The app will query iwgetid/nmcli, execute local ping/arp, and host the dashboard on localhost:3000`,
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6" id="local-agent-guide-card">
      <div className="flex items-start gap-4 mb-5" id="guide-header">
        <div className="p-3 bg-slate-950 border border-slate-800 text-blue-500 rounded" id="guide-icon-box">
          <Terminal className="w-5 h-5" />
        </div>
        <div id="guide-header-text">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2" id="guide-title">
            Unlock Physical OS Wi-Fi Scanner
          </h2>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed" id="guide-subtitle">
            Running in a cloud sandbox (Cloud Run) restricts direct access to your local computer's Wi-Fi card. Run this app locally to monitor your physical Wi-Fi network and scan your real home router in real time!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6" id="features-grid">
        <div className="p-3 bg-slate-950/40 rounded border border-slate-800/60" id="feat-1">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-[10px] uppercase font-mono mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
            Real-Time Wi-Fi Card Access
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed font-mono">
            Queries native Windows <code className="bg-slate-900 border border-slate-850 px-1 rounded text-blue-400 font-mono text-[10px]">netsh wlan</code> interfaces to fetch signal strength percentage, protocol, and frequency in real time.
          </p>
        </div>
        <div className="p-3 bg-slate-950/40 rounded border border-slate-800/60" id="feat-2">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-[10px] uppercase font-mono mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Interactive ICMP Sweeps
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed font-mono">
            Performs synchronous ping sweeps across your real local subnet range to list active client IPs, physical MAC addresses, and ping response delays.
          </p>
        </div>
        <div className="p-3 bg-slate-950/40 rounded border border-slate-800/60" id="feat-3">
          <div className="flex items-center gap-2 text-purple-400 font-bold text-[10px] uppercase font-mono mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
            Zero Third-Party Dependencies
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed font-mono">
            Uses standard Node.js native commands and standard operating system tools. Completely self-contained and secure.
          </p>
        </div>
      </div>

      {/* Guide steps */}
      <div className="space-y-4" id="guide-steps-container">
        <div>
          <label className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider block mb-2">
            Local Setup Instructions
          </label>
          <div className="bg-slate-950 rounded border border-slate-800 overflow-hidden" id="tab-container">
            <div className="flex bg-slate-900/80 border-b border-slate-800 text-[10px] font-mono font-bold uppercase px-3 py-1.5 gap-2" id="tab-header">
              <button
                id="tab-btn-win"
                onClick={() => setActiveTab("win")}
                className={`px-2.5 py-1 rounded transition-colors ${
                  activeTab === "win" ? "bg-slate-800 text-slate-200" : "text-slate-500 hover:text-slate-200"
                }`}
              >
                Windows (PowerShell)
              </button>
              <button
                id="tab-btn-mac"
                onClick={() => setActiveTab("mac")}
                className={`px-2.5 py-1 rounded transition-colors ${
                  activeTab === "mac" ? "bg-slate-800 text-slate-200" : "text-slate-500 hover:text-slate-200"
                }`}
              >
                macOS (Terminal)
              </button>
              <button
                id="tab-btn-linux"
                onClick={() => setActiveTab("linux")}
                className={`px-2.5 py-1 rounded transition-colors ${
                  activeTab === "linux" ? "bg-slate-800 text-slate-200" : "text-slate-500 hover:text-slate-200"
                }`}
              >
                Linux (Shell)
              </button>
            </div>
            <div className="p-4 relative group" id="tab-body-wrapper">
              <pre className="font-mono text-xs text-slate-400 overflow-x-auto whitespace-pre-wrap leading-relaxed" id="terminal-pre">
                {runCommands[activeTab]}
              </pre>
              <button
                onClick={() => handleCopy(runCommands[activeTab], "cmd")}
                className="absolute top-4 right-4 p-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-500 hover:text-slate-300 rounded transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                title="Copy script command"
              >
                {copiedText === "cmd" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 bg-slate-950/20 p-3 rounded border border-slate-800/60 text-xs text-slate-500 font-mono" id="tip-container">
          <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-400 uppercase">How to export:</span> Click the <span className="text-slate-300 font-bold">Settings</span> gear icon in the top right of the Google AI Studio screen, then select <span className="text-slate-300 font-bold">"Download ZIP"</span> or <span className="text-slate-300 font-bold">"Export to GitHub"</span> to grab the full source code bundle instantly!
          </div>
        </div>
      </div>
    </div>
  );
};
