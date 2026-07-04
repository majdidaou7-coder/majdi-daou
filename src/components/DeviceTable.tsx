import React, { useState } from "react";
import { 
  Laptop, Smartphone, Router, Printer, Play, 
  HelpCircle, Search, RefreshCw, Layers, Copy, Check 
} from "lucide-react";
import { ConnectedDevice } from "../types";

interface DeviceTableProps {
  devices: ConnectedDevice[];
  onPingDevice: (ip: string) => Promise<{ alive: boolean; latencyMs: number | null }>;
}

export const DeviceTable: React.FC<DeviceTableProps> = ({ devices, onPingDevice }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [pingingIps, setPingingIps] = useState<{ [ip: string]: boolean }>({});
  const [copiedIp, setCopiedIp] = useState<string | null>(null);

  // Filter devices
  const filteredDevices = devices.filter((d) => {
    const matchesSearch = 
      (d.ip && d.ip.includes(searchTerm)) || 
      (d.hostname && d.hostname.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (d.mac && d.mac.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (activeFilter === "all") return true;
    if (activeFilter === "gateway") return d.deviceType === "gateway";
    if (activeFilter === "this-pc") return d.deviceType === "this-pc";
    if (activeFilter === "mobile") return d.deviceType === "mobile";
    if (activeFilter === "desktop") return d.deviceType === "desktop";
    if (activeFilter === "iot") return d.deviceType === "iot" || d.deviceType === "printer";
    
    return true;
  });

  const getDeviceIcon = (type: ConnectedDevice["deviceType"]) => {
    switch (type) {
      case "gateway":
        return <Router className="w-4 h-4 text-emerald-400" />;
      case "this-pc":
        return <Laptop className="w-4 h-4 text-cyan-400" />;
      case "desktop":
        return <Laptop className="w-4 h-4 text-slate-300" />;
      case "mobile":
        return <Smartphone className="w-4 h-4 text-purple-400" />;
      case "printer":
        return <Printer className="w-4 h-4 text-amber-400" />;
      case "iot":
        return <Layers className="w-4 h-4 text-pink-400" />;
      default:
        return <HelpCircle className="w-4 h-4 text-slate-500" />;
    }
  };

  const getDeviceTypeLabel = (type: ConnectedDevice["deviceType"]) => {
    switch (type) {
      case "gateway": return "Default Gateway";
      case "this-pc": return "This PC (Host)";
      case "desktop": return "Computer / PC";
      case "mobile": return "Mobile Phone";
      case "printer": return "Network Printer";
      case "iot": return "IoT Device";
      default: return "Network Device";
    }
  };

  const handleCopyIp = (ip: string) => {
    navigator.clipboard.writeText(ip);
    setCopiedIp(ip);
    setTimeout(() => setCopiedIp(null), 2000);
  };

  const triggerPing = async (ip: string) => {
    setPingingIps(prev => ({ ...prev, [ip]: true }));
    try {
      await onPingDevice(ip);
    } catch (e) {
      console.error(e);
    } finally {
      setPingingIps(prev => ({ ...prev, [ip]: false }));
    }
  };

  const getDeviceStatusIndicator = (device: ConnectedDevice) => {
    if (device.isGateway) {
      return (
        <div className="flex items-center gap-2 text-blue-400 font-bold" id={`status-${device.ip.replace(/\./g, "-")}`}>
          <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse shrink-0"></span>
          <span>Gateway</span>
        </div>
      );
    }
    if (device.isThisPC) {
      return (
        <div className="flex items-center gap-2 text-cyan-400 font-semibold" id={`status-${device.ip.replace(/\./g, "-")}`}>
          <span className="w-2 h-2 bg-cyan-400 rounded-full shrink-0"></span>
          <span>Host PC</span>
        </div>
      );
    }
    if (device.hostname && device.hostname !== "Unresolved Host") {
      return (
        <div className="flex items-center gap-2 text-emerald-400" id={`status-${device.ip.replace(/\./g, "-")}`}>
          <span className="w-2 h-2 bg-emerald-500 rounded-full shrink-0"></span>
          <span>Registered</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 text-slate-500" id={`status-${device.ip.replace(/\./g, "-")}`}>
        <span className="w-2 h-2 bg-slate-600 rounded-full shrink-0"></span>
        <span>Unknown</span>
      </div>
    );
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col h-full" id="device-table-container">
      {/* Device Table Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5" id="device-controls">
        <div id="device-title-wrapper">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2" id="connected-devices-title">
            <span>Active Network Devices</span>
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono font-semibold">
              {devices.length} ONLINE
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5" id="connected-devices-sub">
            Subnet sweep lists active IP leases, MAC signatures, and response delays.
          </p>
        </div>

        {/* Search bar */}
        <div className="relative w-full md:w-64" id="search-input-wrapper">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500" id="search-icon-span">
            <Search className="w-4 h-4" />
          </span>
          <input
            id="device-search-input"
            type="text"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500 transition-all font-mono"
            placeholder="SEARCH IP, HOST, MAC..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Category Tabs / Filters */}
      <div className="flex flex-wrap gap-1 mb-4 border-b border-slate-850 pb-3" id="filter-tabs">
        {[
          { id: "all", label: "ALL HOSTS" },
          { id: "gateway", label: "GATEWAYS" },
          { id: "this-pc", label: "THIS PC" },
          { id: "desktop", label: "DESKTOPS" },
          { id: "mobile", label: "MOBILES" },
          { id: "iot", label: "IOT & PRINTERS" },
        ].map((tab) => (
          <button
            key={tab.id}
            id={`filter-tab-${tab.id}`}
            onClick={() => setActiveFilter(tab.id)}
            className={`px-3 py-1 text-[10px] font-mono font-bold rounded transition-all ${
              activeFilter === tab.id
                ? "bg-blue-600 text-white shadow-[0_0_8px_rgba(37,99,235,0.1)]"
                : "text-slate-400 hover:text-slate-200 bg-transparent border border-transparent"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table Content */}
      <div className="flex-1 overflow-x-auto min-h-[250px] max-h-[440px] scrollbar-thin scrollbar-thumb-slate-800" id="device-scroll-area">
        {filteredDevices.length > 0 ? (
          <table className="w-full text-left border-collapse" id="devices-table">
            <thead>
              <tr className="bg-slate-850/50 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-widest font-bold font-mono" id="table-head-row">
                <th className="py-3 px-4">Device Status</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">MAC Signature</th>
                <th className="py-3 px-4 text-right">Ping Latency</th>
                <th className="py-3 px-4">Association</th>
                <th className="py-3 px-4 text-center w-16">Ping</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-xs" id="table-body">
              {filteredDevices.map((device) => {
                let rowBgClass = "";
                if (device.isGateway) {
                  rowBgClass = "bg-blue-500/5";
                } else if (device.isThisPC) {
                  rowBgClass = "bg-cyan-500/5";
                } else if (device.hostname && device.hostname !== "Unresolved Host") {
                  rowBgClass = "bg-emerald-500/5";
                }

                return (
                  <tr 
                    key={device.ip} 
                    id={`device-row-${device.ip.replace(/\./g, "-")}`}
                    className={`hover:bg-slate-800/40 transition-colors ${rowBgClass}`}
                  >
                    {/* Status indicator column */}
                    <td className="py-4 px-4" id={`td-status-${device.ip.replace(/\./g, "-")}`}>
                      <div className="flex items-center gap-2">
                        {getDeviceIcon(device.deviceType)}
                        {getDeviceStatusIndicator(device)}
                      </div>
                    </td>

                    {/* IP Address Column */}
                    <td className="py-4 px-4 text-slate-200 font-semibold font-mono" id={`td-ip-${device.ip.replace(/\./g, "-")}`}>
                      <div className="flex items-center gap-1.5 group">
                        <span className={device.isGateway ? "text-blue-400 font-bold" : "text-slate-200"}>{device.ip}</span>
                        <button
                          onClick={() => handleCopyIp(device.ip)}
                          className="text-slate-500 hover:text-slate-300 transition-colors p-1 rounded hover:bg-slate-800 opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Copy IP to clipboard"
                        >
                          {copiedIp === device.ip ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    {/* MAC Address Column */}
                    <td className="py-4 px-4 text-slate-400 tracking-tighter" id={`td-mac-${device.ip.replace(/\./g, "-")}`}>
                      {device.maskedMac || "xx:xx:xx:xx:xx:xx"}
                    </td>

                    {/* Latency Column */}
                    <td className="py-4 px-4 text-right" id={`td-latency-${device.ip.replace(/\./g, "-")}`}>
                      {device.latencyMs !== null ? (
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            device.latencyMs < 10 ? "bg-emerald-400" :
                            device.latencyMs < 50 ? "bg-cyan-400" : "bg-amber-400"
                          }`}></span>
                          <span className="text-slate-300 font-semibold">{device.latencyMs} ms</span>
                        </div>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>

                    {/* Association (Tag/Hostname) Column */}
                    <td className="py-4 px-4" id={`td-assoc-${device.ip.replace(/\./g, "-")}`}>
                      {device.hostname && device.hostname !== "Unresolved Host" ? (
                        <span className="bg-slate-800 text-blue-400 px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider">
                          {device.hostname.replace(".local", "").replace(".home", "")}
                        </span>
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>

                    {/* Ping Action Button */}
                    <td className="py-4 px-4 text-center" id={`td-action-${device.ip.replace(/\./g, "-")}`}>
                      <button
                        id={`ping-btn-${device.ip.replace(/\./g, "-")}`}
                        disabled={pingingIps[device.ip]}
                        onClick={() => triggerPing(device.ip)}
                        className={`inline-flex items-center justify-center p-1 rounded transition-all ${
                          pingingIps[device.ip]
                            ? "text-blue-400"
                            : "text-slate-500 hover:text-blue-400"
                        }`}
                        title="Send instant ICMP ping request"
                      >
                        {pingingIps[device.ip] ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center" id="no-matching-devices">
            <div className="text-slate-500 text-xs font-mono mb-1" id="no-devices-title">NO MATCHING HOSTS FOUND</div>
            <p className="text-[11px] text-slate-600 max-w-xs" id="no-devices-desc">
              Adjust your search keywords or active subnet range filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
