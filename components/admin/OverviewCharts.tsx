"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const STATUS_COLORS = [
  "#123B50",
  "#18A999",
  "#2B6CB0",
  "#D97706",
  "#059669",
  "#DC2626",
  "#64748B",
];

const STATUS_DOT_CLASSES = [
  "bg-[#123B50]",
  "bg-[#18A999]",
  "bg-[#2B6CB0]",
  "bg-[#D97706]",
  "bg-[#059669]",
  "bg-[#DC2626]",
  "bg-[#64748B]",
];

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#E5EBEF] bg-white px-3 py-2 text-xs shadow-md">
      {label && <p className="mb-1 font-bold text-[#123B50]">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="text-[#172B3A] tabular-nums">
          <span className="font-semibold">{entry.name}: </span>
          {Number(entry.value || 0).toLocaleString()}
        </p>
      ))}
    </div>
  );
}

export function OverviewCharts({
  dailyVolume,
  monthlyVolume,
  statusDistribution,
}: {
  dailyVolume: Array<{ date: string; usdVolume: number; inrVolume: number; count: number }>;
  monthlyVolume: Array<{ month: string; usdVolume: number; inrVolume: number; count: number }>;
  statusDistribution: Array<{ status: string; count: number }>;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Daily USD Exchange Volume</CardTitle>
          <CardDescription>Recent daily submitted USD volume across requests.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {dailyVolume.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[#718096]">
              No transaction data recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyVolume}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBEF" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#718096" }} />
                <YAxis tick={{ fontSize: 11, fill: "#718096" }} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="usdVolume"
                  name="USD Volume ($)"
                  stroke="#18A999"
                  fill="#18A999"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Monthly Transaction Volume (USD vs INR)</CardTitle>
          <CardDescription>Side-by-side USD inflow vs INR payout equivalents.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {monthlyVolume.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-[#718096]">
              No monthly volume data available yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyVolume}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5EBEF" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#718096" }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "#718096" }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "#718096" }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar yAxisId="left" dataKey="usdVolume" name="USD ($)" fill="#123B50" radius={[6, 6, 0, 0]} />
                <Bar yAxisId="right" dataKey="inrVolume" name="INR (₹)" fill="#18A999" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Transaction Status Distribution</CardTitle>
          <CardDescription>Breakdown of all database requests by lifecycle stage.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2 md:items-center">
          <div className="h-64">
            {statusDistribution.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#718096]">
                No statuses to chart yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[index % STATUS_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {statusDistribution.map((item, idx) => (
              <div
                key={item.status}
                className="flex items-center justify-between rounded-xl border border-[#E5EBEF] bg-[#F7F9FA] px-3.5 py-2.5 text-xs"
              >
                <span className="flex items-center gap-2 font-semibold text-[#123B50]">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      STATUS_DOT_CLASSES[idx % STATUS_DOT_CLASSES.length]
                    }`}
                  />
                  {item.status.replace(/_/g, " ")}
                </span>
                <span className="font-bold tabular-nums">{item.count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
