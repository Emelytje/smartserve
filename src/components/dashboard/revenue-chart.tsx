"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export function RevenueChart({ data }: { data: { day: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#2E7DE1" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#2E7DE1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#D6E0EE" vertical={false} />
        <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#4C74A8" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 12, fill: "#4C74A8" }} axisLine={false} tickLine={false} />
        <Tooltip
          formatter={(value: number) => [`€${value.toFixed(2)}`, "Omzet"]}
          contentStyle={{ borderRadius: 12, border: "1px solid #D6E0EE" }}
        />
        <Area type="monotone" dataKey="revenue" stroke="#2E7DE1" strokeWidth={2} fill="url(#revenueFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
