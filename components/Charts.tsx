"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { OPTION_COLORS, usd } from "@/lib/agents";

export function ScoreChart({ data, recommended }: { data: { option: string; name: string; total: number }[]; recommended: string }) {
  return (
    <div className="h-64" role="img" aria-label={`Weighted scores: ${data.map((d) => `${d.option} ${d.total}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 48, top: 8, bottom: 8 }}>
          <CartesianGrid horizontal={false} stroke="#e2e8f0" />
          <XAxis type="number" domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={{ fontSize: 12, fill: "#475569" }} />
          <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 12, fill: "#0f172a" }} />
          <Bar dataKey="total" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell key={d.option} fill={d.option === recommended ? "#4f46e5" : "#94a3b8"} aria-label={`${d.option}-${i}`} />
            ))}
            <LabelList dataKey="total" position="right" style={{ fontSize: 13, fontWeight: 600, fill: "#0f172a" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CashChart({ rows, options }: { rows: Record<string, number | string>[]; options: { id: string; name: string }[] }) {
  return (
    <div className="h-72" role="img" aria-label="Ending cash by year for each option">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ left: 8, right: 24, top: 8, bottom: 8 }}>
          <CartesianGrid stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#475569" }} />
          <YAxis tickFormatter={(v) => usd(Number(v))} tick={{ fontSize: 12, fill: "#475569" }} width={64} />
          <Tooltip formatter={(v) => usd(Number(v), 2)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {options.map((o, i) => (
            <Line
              key={o.id}
              type="monotone"
              dataKey={o.id}
              name={`${o.id}. ${o.name}`}
              stroke={OPTION_COLORS[i % OPTION_COLORS.length]}
              strokeWidth={2.5}
              strokeDasharray={i === 2 ? "6 4" : i === 3 ? "2 3" : undefined}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
