export interface WifiStatus {
  ssid: string;
  signalStrength: number; // 0 to 100
  bssid: string | null;
  security: string | null;
  channel: number | null;
  frequency: string | null; // e.g. "5 GHz" or "2.4 GHz"
  standard: string | null; // e.g. "Wi-Fi 6 (802.11ax)"
  speed: number | null; // in Mbps
}

export interface NetworkInterface {
  name: string;
  ip: string;
  netmask: string;
  cidr: string | null;
  gateway: string | null;
  mac: string | null;
}

export interface ConnectedDevice {
  ip: string;
  mac: string | null;
  maskedMac: string | null;
  macHash: string | null;
  hostname: string | null;
  deviceType: "gateway" | "this-pc" | "mobile" | "desktop" | "iot" | "printer" | "unknown";
  isGateway: boolean;
  isThisPC: boolean;
  latencyMs: number | null;
  lastSeen: string;
}

export interface ScannerStatus {
  online: boolean;
  startedAt: string;
  platform: string;
  lastScanAt: string | null;
  lastScanDurationMs: number;
  scanning: boolean;
  error: string | null;
  isSimulation: boolean;
}

export interface NetworkScanResult {
  scanner: ScannerStatus;
  wifi: WifiStatus | null;
  network: NetworkInterface | null;
  devices: ConnectedDevice[];
}
