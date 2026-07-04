import express from "express";
import path from "path";
import os from "os";
import { exec } from "child_process";
import dns from "dns";
import { createServer as createViteServer } from "vite";
import { WifiStatus, NetworkInterface, ConnectedDevice, ScannerStatus, NetworkScanResult } from "./src/types";

const app = express();
const PORT = 3000;

app.use(express.json());

// --- Simulation State ---
let isSimulationMode = true; // Default to simulation since running on Cloud Run sandbox
let lastScanAt: string | null = new Date().toISOString();
let lastScanDurationMs = 450;
let isScanning = false;
let forceSsidName: string | null = null;

// Simulated base network details
const simulatedWifi: WifiStatus = {
  ssid: "Majdi  5G",
  signalStrength: 87,
  bssid: "80:af:ca:9a:74:ef",
  security: "WPA2-Personal",
  channel: 48,
  frequency: "5 GHz",
  standard: "Wi-Fi 5 (802.11ac)",
  speed: 866.7,
};

const simulatedNetwork: NetworkInterface = {
  name: "Wi-Fi",
  ip: "192.168.10.179",
  netmask: "255.255.255.0",
  cidr: "192.168.10.0/24",
  gateway: "192.168.10.1",
  mac: "24:b2:b9:46:fc:a9",
};

// Realistic simulated devices
let simulatedDevices: ConnectedDevice[] = [
  {
    ip: "192.168.10.1",
    mac: "80:af:ca:9a:74:ef",
    maskedMac: "80:af:ca:xx:xx:ef",
    macHash: "ca9a74ef80",
    hostname: "gateway.lan",
    deviceType: "gateway",
    isGateway: true,
    isThisPC: false,
    latencyMs: 1.2,
    lastSeen: new Date().toISOString(),
  },
  {
    ip: "192.168.10.179",
    mac: "24:b2:b9:46:fc:a9",
    maskedMac: "24:b2:b9:xx:xx:a9",
    macHash: "b946fca924",
    hostname: "DESKTOP-REALTEK",
    deviceType: "this-pc",
    isGateway: false,
    isThisPC: true,
    latencyMs: 0.1,
    lastSeen: new Date().toISOString(),
  },
  {
    ip: "192.168.10.101",
    mac: "7c:50:79:a3:14:df",
    maskedMac: "7c:50:79:xx:xx:df",
    macHash: "a314df7c50",
    hostname: "iPhone-15-Pro",
    deviceType: "mobile",
    isGateway: false,
    isThisPC: false,
    latencyMs: 14.5,
    lastSeen: new Date().toISOString(),
  },
  {
    ip: "192.168.10.105",
    mac: "00:11:32:8f:a2:bc",
    maskedMac: "00:11:32:xx:xx:bc",
    macHash: "8fa2bc0011",
    hostname: "Synology-NAS",
    deviceType: "iot",
    isGateway: false,
    isThisPC: false,
    latencyMs: 2.8,
    lastSeen: new Date().toISOString(),
  },
  {
    ip: "192.168.10.115",
    mac: "f0:18:98:c2:d1:88",
    maskedMac: "f0:18:98:xx:xx:88",
    macHash: "c2d188f018",
    hostname: "iPad-Pro-M2",
    deviceType: "mobile",
    isGateway: false,
    isThisPC: false,
    latencyMs: 22.1,
    lastSeen: new Date().toISOString(),
  },
  {
    ip: "192.168.10.120",
    mac: "d4:6a:6a:53:f2:01",
    maskedMac: "d4:6a:6a:xx:xx:01",
    macHash: "53f201d46a",
    hostname: "HP-LaserJet-M404",
    deviceType: "printer",
    isGateway: false,
    isThisPC: false,
    latencyMs: 8.4,
    lastSeen: new Date().toISOString(),
  },
  {
    ip: "192.168.10.150",
    mac: "c8:3a:35:8e:df:12",
    maskedMac: "c8:3a:35:xx:xx:12",
    macHash: "8edf12c83a",
    hostname: "LG-Smart-OLED",
    deviceType: "iot",
    isGateway: false,
    isThisPC: false,
    latencyMs: 18.2,
    lastSeen: new Date().toISOString(),
  },
  {
    ip: "192.168.10.189",
    mac: "1c:fe:2b:81:4c:7e",
    maskedMac: "1c:fe:2b:xx:xx:7e",
    macHash: "814c7e1cfe",
    hostname: "Smart-Thermostat",
    deviceType: "iot",
    isGateway: false,
    isThisPC: false,
    latencyMs: 45.6,
    lastSeen: new Date().toISOString(),
  }
];

// Tick simulation periodically to show real-time changes
setInterval(() => {
  if (isSimulationMode) {
    // Flucluate signal strength slightly
    const flux = Math.floor(Math.random() * 5) - 2; // -2 to +2
    simulatedWifi.signalStrength = Math.max(20, Math.min(100, simulatedWifi.signalStrength + flux));

    // Flucluate latency of devices slightly
    for (const d of simulatedDevices) {
      if (!d.isThisPC && d.latencyMs !== null) {
        const dFlux = (Math.random() * 4 - 2);
        d.latencyMs = Math.max(0.5, Math.min(200, parseFloat((d.latencyMs + dFlux).toFixed(1))));
      }
      d.lastSeen = new Date().toISOString();
    }

    // Occasional device connecting/disconnecting
    if (Math.random() > 0.85) {
      const index = simulatedDevices.findIndex(d => d.ip === "192.168.10.201");
      if (index === -1) {
        // Add temporary guest phone
        simulatedDevices.push({
          ip: "192.168.10.201",
          mac: "30:5a:3a:7d:9f:0c",
          maskedMac: "30:5a:3a:xx:xx:0c",
          macHash: "7d9f0c305a",
          hostname: "Guest-Pixel-8",
          deviceType: "mobile",
          isGateway: false,
          isThisPC: false,
          latencyMs: 16.4,
          lastSeen: new Date().toISOString(),
        });
      } else {
        // Remove guest phone
        simulatedDevices.splice(index, 1);
      }
    }
  }
}, 5000);


// --- Real Scanner Helper Functions ---

function execCommand(command: string, timeout = 8000): Promise<{ ok: boolean; stdout: string; stderr: string; error: string | null }> {
  return new Promise((resolve) => {
    exec(command, { timeout, windowsHide: true }, (error, stdout, stderr) => {
      resolve({
        ok: !error,
        stdout: stdout || "",
        stderr: stderr || "",
        error: error ? String(error.message || error) : null,
      });
    });
  });
}

function resolveHostname(ip: string): Promise<string | null> {
  return new Promise((resolve) => {
    // Add 1s timeout to dns resolution so it doesn't hang the scan
    const timer = setTimeout(() => {
      resolve(null);
    }, 1000);

    dns.reverse(ip, (err, hostnames) => {
      clearTimeout(timer);
      if (err || !hostnames || hostnames.length === 0) {
        resolve(null);
      } else {
        resolve(hostnames[0]);
      }
    });
  });
}

async function getRealWifiStatus(): Promise<WifiStatus | null> {
  const platform = os.platform();
  try {
    if (platform === "win32") {
      const r = await execCommand("netsh wlan show interfaces");
      if (!r.ok || r.stdout.includes("is not running")) return null;
      
      const lines = r.stdout.split(/\r?\n/);
      let ssid = "";
      let bssid = "";
      let signalStrength = 0;
      let security = "";
      let channel = 0;
      let speed = 0;
      let radioType = "";

      for (const line of lines) {
        const mSSID = line.match(/^\s*SSID\s*:\s*(.+?)\s*$/i);
        if (mSSID && !line.includes("BSSID")) ssid = mSSID[1].trim();

        const mBSSID = line.match(/^\s*BSSID\s*:\s*(.+?)\s*$/i);
        if (mBSSID) bssid = mBSSID[1].trim();

        const mSignal = line.match(/^\s*Signal\s*:\s*(\d+)%\s*$/i);
        if (mSignal) signalStrength = parseInt(mSignal[1]);

        const mSec = line.match(/^\s*Authentication\s*:\s*(.+?)\s*$/i);
        if (mSec) security = mSec[1].trim();

        const mChan = line.match(/^\s*Channel\s*:\s*(\d+)\s*$/i);
        if (mChan) channel = parseInt(mChan[1]);

        const mSpeed = line.match(/^\s*Receive rate \(Mbps\)\s*:\s*([\d.]+)\s*$/i);
        if (mSpeed) speed = parseFloat(mSpeed[1]);

        const mRadio = line.match(/^\s*Radio type\s*:\s*(.+?)\s*$/i);
        if (mRadio) radioType = mRadio[1].trim();
      }

      if (!ssid) return null;

      // Deduce frequency from channel
      const freq = channel >= 36 ? "5 GHz" : "2.4 GHz";

      return {
        ssid,
        signalStrength,
        bssid: bssid || null,
        security: security || null,
        channel: channel || null,
        frequency: freq,
        standard: radioType || null,
        speed: speed || null,
      };
    }

    if (platform === "darwin") {
      const cmd = "/System/Library/PrivateFrameworks/Apple80211.framework/Versions/Current/Resources/airport -I";
      const r = await execCommand(cmd);
      if (!r.ok) return null;

      const mSsid = r.stdout.match(/^\s*SSID:\s*(.+)$/m);
      const mBssid = r.stdout.match(/^\s*BSSID:\s*(.+)$/m);
      const mRssi = r.stdout.match(/^\s*agrCtlRSSI:\s*(-?\d+)$/m);
      const mChannel = r.stdout.match(/^\s*channel:\s*(\d+)/m);
      const mSpeed = r.stdout.match(/^\s*lastTxRate:\s*(\d+)/m);

      if (!mSsid) return null;

      const rssi = mRssi ? parseInt(mRssi[1]) : -60;
      const signalStrength = Math.max(0, Math.min(100, 2 * (rssi + 100)));
      const channel = mChannel ? parseInt(mChannel[1]) : 1;

      return {
        ssid: mSsid[1].trim(),
        signalStrength,
        bssid: mBssid ? mBssid[1].trim() : null,
        security: "WPA2/WPA3",
        channel,
        frequency: channel >= 36 ? "5 GHz" : "2.4 GHz",
        standard: "802.11 Wi-Fi",
        speed: mSpeed ? parseInt(mSpeed[1]) : null,
      };
    }

    if (platform === "linux") {
      // Best effort via nmcli or iwgetid / iwconfig
      const rSsid = await execCommand("iwgetid -r");
      if (!rSsid.ok || !rSsid.stdout.trim()) {
        // Try nmcli
        const nmResult = await execCommand("nmcli -t -f active,ssid,bssid,signal,chan dev wifi");
        if (nmResult.ok) {
          const lines = nmResult.stdout.split("\n");
          for (const line of lines) {
            if (line.startsWith("yes:")) {
              const parts = line.split(":");
              // Format: yes:SSID:BSSID:SIGNAL:CHAN
              if (parts.length >= 5) {
                const ssid = parts[1];
                const bssid = parts.slice(2, 8).join(":"); // re-join BSSID MAC address
                const signalStrength = parseInt(parts[8]) || 80;
                const channel = parseInt(parts[9]) || 36;
                return {
                  ssid,
                  signalStrength,
                  bssid,
                  security: "Protected",
                  channel,
                  frequency: channel >= 36 ? "5 GHz" : "2.4 GHz",
                  standard: "802.11 Linux",
                  speed: null,
                };
              }
            }
          }
        }
        return null;
      }

      const ssid = rSsid.stdout.trim();
      const rSignal = await execCommand("iwconfig");
      let signalStrength = 80;
      let channel = 1;

      if (rSignal.ok) {
        const mQuality = rSignal.stdout.match(/Link Quality=(\d+)\/(\d+)/);
        if (mQuality) {
          const numerator = parseInt(mQuality[1]);
          const denominator = parseInt(mQuality[2]);
          signalStrength = Math.round((numerator / denominator) * 100);
        }
        const mFreq = rSignal.stdout.match(/Frequency:([\d.]+)\s*GHz/);
        channel = mFreq && parseFloat(mFreq[1]) >= 5 ? 36 : 1;
      }

      return {
        ssid,
        signalStrength,
        bssid: null,
        security: "WPA2",
        channel,
        frequency: channel >= 36 ? "5 GHz" : "2.4 GHz",
        standard: "802.11 Linux",
        speed: null,
      };
    }
  } catch (e) {
    console.error("Error detecting Wi-Fi status:", e);
  }
  return null;
}

async function getRealGateway(): Promise<string | null> {
  const platform = os.platform();
  try {
    if (platform === "win32") {
      const ps = await execCommand(
        'powershell -NoProfile -Command "Get-NetRoute -DestinationPrefix \'0.0.0.0/0\' | Sort-Object RouteMetric | Select-Object -First 1 -ExpandProperty NextHop"',
        5000
      );
      const ip = (ps.stdout || "").trim().split(/\s+/)[0];
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return ip;

      const route = await execCommand("route print 0.0.0.0");
      const line = route.stdout
        .split(/\r?\n/)
        .find((l) => /^\s*0\.0\.0\.0\s+0\.0\.0\.0\s+\d+\.\d+\.\d+\.\d+/.test(l));
      if (line) {
        const parts = line.trim().split(/\s+/);
        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parts[2])) return parts[2];
      }
      return null;
    }

    if (platform === "darwin") {
      const r = await execCommand("route -n get default");
      const m = r.stdout.match(/gateway:\s*(\d+\.\d+\.\d+\.\d+)/);
      return m ? m[1] : null;
    }

    if (platform === "linux") {
      const r = await execCommand("ip route show default");
      const m = r.stdout.match(/default via\s+(\d+\.\d+\.\d+\.\d+)/);
      return m ? m[1] : null;
    }
  } catch (e) {
    console.error("Error getting gateway:", e);
  }
  return null;
}

function ipToInt(ip: string): number {
  return ip.split(".").reduce((acc, oct) => ((acc << 8) + Number(oct)) >>> 0, 0);
}

function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join(".");
}

function getIpsFromCidr(cidr: string): string[] {
  const [baseIp, prefixStr] = cidr.split("/");
  const prefix = Number(prefixStr);
  if (!Number.isFinite(prefix) || prefix < 1 || prefix > 32) {
    throw new Error(`Invalid CIDR: ${cidr}`);
  }

  const base = ipToInt(baseIp);
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (base & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;

  const ips: string[] = [];
  // Scan max 254 IPs for MVP safety, only supports /24 subnets or smaller for fast sweep
  if (prefix < 24) {
    // Only scan a fallback /24 block of that CIDR to avoid freezing
    const adjustedNetwork = base & 0xffffff00;
    for (let n = adjustedNetwork + 1; n < adjustedNetwork + 254; n++) {
      ips.push(intToIp(n >>> 0));
    }
  } else {
    for (let n = network + 1; n < broadcast; n++) {
      ips.push(intToIp(n >>> 0));
    }
  }
  return ips;
}

async function pingIp(ip: string): Promise<{ alive: boolean; latencyMs: number | null }> {
  const platform = os.platform();
  const timeout = 600;
  const cmd =
    platform === "win32"
      ? `ping -n 1 -w ${timeout} ${ip}`
      : `ping -c 1 -W 1 ${ip}`;

  const started = Date.now();
  const r = await execCommand(cmd, timeout + 500);
  const duration = Date.now() - started;
  const out = `${r.stdout}\n${r.stderr}`.toLowerCase();

  let alive = false;
  if (platform === "win32") {
    alive = out.includes("ttl=") && !out.includes("unreachable");
  } else {
    alive = out.includes("1 received") || out.includes("1 packets received") || out.includes("ttl=");
  }

  return {
    alive,
    latencyMs: alive ? duration : null,
  };
}

async function runWithConcurrency<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function runner() {
    while (index < items.length) {
      const currentIdx = index++;
      if (currentIdx >= items.length) break;
      const current = items[currentIdx];
      const res = await worker(current);
      results[currentIdx] = res;
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, runner);
  await Promise.all(runners);
  return results;
}

async function readArpTable(): Promise<Map<string, string>> {
  const platform = os.platform();
  const cmd = platform === "win32" ? "arp -a" : "arp -an";
  const r = await execCommand(cmd);
  const map = new Map<string, string>();

  for (const line of r.stdout.split(/\r?\n/)) {
    // Windows: 192.168.1.1    aa-bb-cc-dd-ee-ff     dynamic
    let m = line.match(/(\d+\.\d+\.\d+\.\d+)\s+([a-fA-F0-9:-]{17})\s+/);
    if (m) {
      map.set(m[1], m[2].trim().toLowerCase().replace(/-/g, ":"));
      continue;
    }

    // macOS/Linux: ? (192.168.1.1) at aa:bb:cc:dd:ee:ff on en0 ifscope [ethernet]
    m = line.match(/\((\d+\.\d+\.\d+\.\d+)\)\s+at\s+([a-fA-F0-9:-]{17})/);
    if (m) {
      map.set(m[1], m[2].trim().toLowerCase().replace(/-/g, ":"));
    }
  }

  return map;
}

function maskMac(mac: string): string {
  const parts = mac.split(":");
  if (parts.length !== 6) return mac;
  return `${parts[0]}:${parts[1]}:${parts[2]}:xx:xx:${parts[5]}`;
}

function deduceDeviceType(hostname: string | null, ip: string, isGateway: boolean, isThisPC: boolean): ConnectedDevice["deviceType"] {
  if (isGateway) return "gateway";
  if (isThisPC) return "this-pc";
  if (!hostname) return "unknown";

  const host = hostname.toLowerCase();
  if (host.includes("iphone") || host.includes("android") || host.includes("phone") || host.includes("galaxy") || host.includes("pixel") || host.includes("oneplus") || host.includes("mobile")) {
    return "mobile";
  }
  if (host.includes("tv") || host.includes("roku") || host.includes("chromecast") || host.includes("firestick") || host.includes("smart") || host.includes("nest") || host.includes("hub") || host.includes("home")) {
    return "iot";
  }
  if (host.includes("print") || host.includes("hp") || host.includes("epson") || host.includes("canon") || host.includes("brother")) {
    return "printer";
  }
  if (host.includes("desktop") || host.includes("pc") || host.includes("macbook") || host.includes("imac") || host.includes("laptop") || host.includes("computer")) {
    return "desktop";
  }
  return "unknown";
}


// --- API Routes ---

app.get("/api/status", async (req, res) => {
  if (isSimulationMode) {
    const result: NetworkScanResult = {
      scanner: {
        online: true,
        startedAt: new Date(Date.now() - 3600000).toISOString(),
        platform: "win32",
        lastScanAt,
        lastScanDurationMs,
        scanning: isScanning,
        error: null,
        isSimulation: true,
      },
      wifi: forceSsidName ? { ...simulatedWifi, ssid: forceSsidName } : simulatedWifi,
      network: simulatedNetwork,
      devices: simulatedDevices,
    };
    return res.json(result);
  }

  // Real scan API returns cached or direct status
  try {
    const status = await getRealScanStatus();
    return res.json(status);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

async function getRealScanStatus(): Promise<NetworkScanResult> {
  const wifi = await getRealWifiStatus();
  const gateway = await getRealGateway();

  // Find active local IPv4 interfaces
  const interfaces = os.networkInterfaces();
  const candidates: NetworkInterface[] = [];

  for (const [name, list] of Object.entries(interfaces)) {
    for (const item of list || []) {
      if (item.family === "IPv4" && !item.internal && item.address && item.netmask) {
        // Calculate CIDR
        const bin = item.netmask
          .split(".")
          .map((x) => Number(x).toString(2).padStart(8, "0"))
          .join("");
        const prefix = bin.split("1").length - 1;
        const cidr = `${item.address.split(".").slice(0, 3).join(".")}.0/${prefix}`;

        candidates.push({
          name,
          ip: item.address,
          netmask: item.netmask,
          cidr,
          gateway,
          mac: item.mac,
        });
      }
    }
  }

  // Pick interface that resides on default gateway subnet, or fallback
  let activeInterface = candidates[0] || null;
  if (gateway && candidates.length > 0) {
    const matched = candidates.find(c => {
      const partsA = c.ip.split(".").slice(0, 3).join(".");
      const partsB = gateway.split(".").slice(0, 3).join(".");
      return partsA === partsB;
    });
    if (matched) activeInterface = matched;
  }

  return {
    scanner: {
      online: true,
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      platform: os.platform(),
      lastScanAt,
      lastScanDurationMs,
      scanning: isScanning,
      error: activeInterface ? null : "No active IPv4 network interface found.",
      isSimulation: false,
    },
    wifi,
    network: activeInterface,
    devices: [], // Filled during full POST /api/scan
  };
}

// Trigger live sweep
app.post("/api/scan", async (req, res) => {
  if (isScanning) {
    return res.status(429).json({ error: "Scan already in progress" });
  }

  isScanning = true;
  const started = Date.now();

  try {
    if (isSimulationMode) {
      // Simulate scan delay
      await new Promise((resolve) => setTimeout(resolve, 1200));
      lastScanAt = new Date().toISOString();
      lastScanDurationMs = Date.now() - started;
      isScanning = false;

      // Ensure signal strength has a new value
      const flux = Math.floor(Math.random() * 7) - 3;
      simulatedWifi.signalStrength = Math.max(30, Math.min(100, simulatedWifi.signalStrength + flux));

      return res.json({
        scanner: {
          online: true,
          startedAt: new Date(Date.now() - 3600000).toISOString(),
          platform: "win32",
          lastScanAt,
          lastScanDurationMs,
          scanning: false,
          error: null,
          isSimulation: true,
        },
        wifi: forceSsidName ? { ...simulatedWifi, ssid: forceSsidName } : simulatedWifi,
        network: simulatedNetwork,
        devices: simulatedDevices,
      });
    }

    // Real Sweep!
    const baseStatus = await getRealScanStatus();
    if (!baseStatus.network || !baseStatus.network.cidr) {
      isScanning = false;
      return res.json({
        ...baseStatus,
        scanner: {
          ...baseStatus.scanner,
          scanning: false,
          error: "Could not perform scan: no network interface or CIDR detected.",
        }
      });
    }

    const ips = getIpsFromCidr(baseStatus.network.cidr);

    // Concurrency sweep pinging all IPs to populate ARP
    const pingResults = await runWithConcurrency(ips, 32, async (ip) => {
      const pingRes = await pingIp(ip);
      return { ip, ...pingRes };
    });

    const arpTable = await readArpTable();
    const resolvedDevices: ConnectedDevice[] = [];

    // Combine ping results and ARP table
    const activeIps = new Set<string>();
    pingResults.filter(r => r.alive).forEach(r => activeIps.add(r.ip));
    
    // Also consider anything in ARP table residing in our subnet
    const ipPrefix = baseStatus.network.ip.split(".").slice(0, 3).join(".") + ".";
    for (const ip of arpTable.keys()) {
      if (ip.startsWith(ipPrefix)) {
        activeIps.add(ip);
      }
    }

    // Process all active IPs
    const activeIpsArray = Array.from(activeIps).sort((a, b) => ipToInt(a) - ipToInt(b));

    for (const ip of activeIpsArray) {
      const isGateway = ip === baseStatus.network.gateway;
      const isThisPC = ip === baseStatus.network.ip;
      const pingRecord = pingResults.find(r => r.ip === ip);
      const latencyMs = pingRecord ? pingRecord.latencyMs : (isThisPC ? 0.1 : null);
      const mac = arpTable.get(ip) || (isThisPC ? baseStatus.network.mac : null);
      
      const hostname = await resolveHostname(ip);
      const deviceType = deduceDeviceType(hostname, ip, isGateway, isThisPC);

      resolvedDevices.push({
        ip,
        mac,
        maskedMac: mac ? maskMac(mac) : null,
        macHash: mac ? Buffer.from(mac).toString("base64").substring(0, 10) : null,
        hostname,
        deviceType,
        isGateway,
        isThisPC,
        latencyMs,
        lastSeen: new Date().toISOString(),
      });
    }

    lastScanAt = new Date().toISOString();
    lastScanDurationMs = Date.now() - started;
    isScanning = false;

    return res.json({
      scanner: {
        online: true,
        startedAt: new Date(Date.now() - 3600000).toISOString(),
        platform: os.platform(),
        lastScanAt,
        lastScanDurationMs,
        scanning: false,
        error: null,
        isSimulation: false,
      },
      wifi: baseStatus.wifi,
      network: baseStatus.network,
      devices: resolvedDevices,
    });

  } catch (err: any) {
    isScanning = false;
    return res.status(500).json({
      scanner: {
        online: true,
        startedAt: new Date(Date.now() - 3600000).toISOString(),
        platform: os.platform(),
        lastScanAt,
        lastScanDurationMs: Date.now() - started,
        scanning: false,
        error: `Scan failed: ${err.message}`,
        isSimulation: isSimulationMode,
      },
      wifi: null,
      network: null,
      devices: [],
    });
  }
});

app.post("/api/toggle-mode", (req, res) => {
  const { mode } = req.body;
  if (typeof mode === "boolean") {
    isSimulationMode = mode;
  } else {
    isSimulationMode = !isSimulationMode;
  }
  return res.json({ isSimulation: isSimulationMode });
});

app.post("/api/force-ssid", (req, res) => {
  const { ssid } = req.body;
  forceSsidName = ssid || null;
  return res.json({ ssid: forceSsidName || simulatedWifi.ssid });
});

app.post("/api/ping-device", async (req, res) => {
  const { ip } = req.body;
  if (!ip) return res.status(400).json({ error: "IP is required" });

  if (isSimulationMode) {
    await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 300));
    const device = simulatedDevices.find(d => d.ip === ip);
    const latency = parseFloat((Math.random() * 15 + 2).toFixed(1));
    if (device) {
      device.latencyMs = latency;
      device.lastSeen = new Date().toISOString();
    }
    return res.json({ alive: true, latencyMs: latency });
  }

  try {
    const pingRes = await pingIp(ip);
    return res.json(pingRes);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});


// --- Serve Static React Frontend ---

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
