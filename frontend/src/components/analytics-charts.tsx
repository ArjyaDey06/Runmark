"use client";

import React from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WorkspaceStatsOut } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function AnalyticsCharts({ stats }: { stats: WorkspaceStatsOut }) {
  const chartData = stats.daily_runs.map((d) => ({
    ...d,
    label: d.date.slice(5), // MM-DD
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Workflow Activity Stacked Bar Chart */}
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1] pb-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Workflow Activity · Last 14 Days
          </span>
          <div className="flex items-center gap-4 font-mono text-[10px] uppercase text-[#6b655c]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#4e8567]" />
              Passed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#d95338]" />
              Failed
            </span>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
              >
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#8c8579", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  axisLine={{ stroke: "#e6e1d7" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#8c8579", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#f4f0e8" }}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderColor: "#ded8cc",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#181715",
                  }}
                />
                <Bar
                  dataKey="passed"
                  name="Passed"
                  stackId="runs"
                  fill="#4e8567"
                  radius={[0, 0, 2, 2]}
                />
                <Bar
                  dataKey="failed"
                  name="Failed"
                  stackId="runs"
                  fill="#d95338"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Failure Categories Breakdown */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#efeae1] pb-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#7a7367]">
            Failure Categories
          </span>
          <span className="font-mono text-[10px] text-[#8c8579]">
            {stats.total_incidents} total
          </span>
        </CardHeader>
        <CardContent className="pt-4">
          {stats.incident_categories.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-[#7a7367]">
              No analyzed incidents yet.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.incident_categories.map((item) => {
                const pct =
                  stats.total_incidents > 0
                    ? Math.round((item.count / stats.total_incidents) * 100)
                    : 0;
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#3f3b35] capitalize">
                        {item.category.replace(/_/g, " ")}
                      </span>
                      <span className="font-mono text-[#7a7367]">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#efeae1] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#d95338]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
