import React from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface SignalStrengthChartProps {
  history: { time: string; strength: number }[];
}

export const SignalStrengthChart: React.FC<SignalStrengthChartProps> = ({ history }) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col min-h-[190px]" id="signal-chart-container">
      <div className="flex items-center justify-between mb-4" id="signal-chart-header">
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
            Signal Timeline
          </h3>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5">
            Real-time signal fluctuations (updates every 5s)
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-800 bg-slate-950/40 text-[10px] font-mono text-blue-400" id="live-indicator">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping"></span>
          LIVE TELEMETRY
        </div>
      </div>

      <div className="flex-1 w-full min-h-[100px]" id="chart-wrapper">
        <ResponsiveContainer width="100%" height={100}>
          <AreaChart data={history} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorStrength" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="time" 
              stroke="#475569" 
              fontSize={9}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              domain={[0, 100]} 
              stroke="#475569" 
              fontSize={9}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val) => `${val}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                borderColor: "#1e293b",
                borderRadius: "6px",
                fontSize: "10px",
                fontFamily: "var(--font-mono)",
                color: "#f1f5f9",
              }}
              labelStyle={{ color: "#94a3b8" }}
              formatter={(value: any) => [`${value}%`, "Strength"]}
            />
            <Area
              type="monotone"
              dataKey="strength"
              stroke="#2563eb"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorStrength)"
              activeDot={{ r: 4, strokeWidth: 0, fill: "#3b82f6" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
