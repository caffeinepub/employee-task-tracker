import { Button } from "@/components/ui/button";
import {
  Building2,
  CalendarX,
  Clock,
  Loader2,
  RefreshCw,
  Users,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { DashboardStats } from "../backend";
import { useActor } from "../hooks/useActor";

function today() {
  return new Date().toISOString().split("T")[0];
}

export default function DashboardTab() {
  const { actor, isFetching } = useActor();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStats = useCallback(async () => {
    if (!actor) return;
    setLoading(true);
    setError("");
    try {
      const data = await actor.getDashboardStats(today());
      setStats(data);
    } catch (_e) {
      setError("Failed to load dashboard stats. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [actor]);

  useEffect(() => {
    if (!isFetching && actor) loadStats();
  }, [actor, isFetching, loadStats]);

  const totalWfhToday = stats ? Number(stats.wfhCountToday) : 0;
  const totalWfoToday = stats ? Number(stats.wfoCountToday) : 0;
  const totalWfhAll = stats ? Number(stats.wfhCountAllTime) : 0;
  const totalWfoAll = stats ? Number(stats.wfoCountAllTime) : 0;
  const totalToday = totalWfhToday + totalWfoToday;
  const totalAll = totalWfhAll + totalWfoAll;

  const sortedTools = stats
    ? [...stats.perToolCounts].sort((a, b) => Number(b[1]) - Number(a[1]))
    : [];
  const maxToolCount = sortedTools.length > 0 ? Number(sortedTools[0][1]) : 1;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Today's productivity at a glance
          </p>
        </div>
        <Button
          data-ocid="dashboard.secondary_button"
          variant="outline"
          size="sm"
          onClick={loadStats}
          disabled={loading || isFetching}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div
          data-ocid="dashboard.error_state"
          className="p-4 rounded-lg bg-destructive text-destructive-foreground text-sm"
        >
          {error}
        </div>
      )}

      {(loading || isFetching) && !stats ? (
        <div
          data-ocid="dashboard.loading_state"
          className="flex items-center justify-center py-24"
        >
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : stats ? (
        <>
          {/* Stat Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded-xl p-5 shadow-card">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                  <Clock className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm font-semibold text-muted-foreground">
                  Total Hours Today
                </span>
              </div>
              <p className="text-3xl font-bold text-foreground">
                {stats.totalHoursLoggedToday.toFixed(1)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">hours logged</p>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-card">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                  <Zap className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm font-semibold text-muted-foreground">
                  AI Hours Saved Today
                </span>
              </div>
              <p className="text-3xl font-bold text-foreground">
                {stats.totalAiHoursSavedToday.toFixed(1)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                hours saved by AI/tools
              </p>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-card">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                  <Users className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm font-semibold text-muted-foreground">
                  Work Location Today
                </span>
              </div>
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-3xl font-bold text-foreground">
                    {totalWfhToday}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">WFH</p>
                </div>
                <div className="w-px h-10 bg-border" />
                <div>
                  <p className="text-3xl font-bold text-foreground">
                    {totalWfoToday}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">WFO</p>
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-card">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                  <CalendarX className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm font-semibold text-muted-foreground">
                  On Leave Today
                </span>
              </div>
              <p className="text-3xl font-bold text-foreground">
                {Number(stats.onLeaveTodayCount)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                employees on leave
              </p>
            </div>
          </div>

          {/* WFH vs WFO */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-card">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                <Building2 className="w-4 h-4 text-primary" />
              </div>
              <h2 className="text-base font-semibold">WFH vs WFO Breakdown</h2>
            </div>

            <div className="space-y-4">
              {/* Today */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                  <span>Today</span>
                  <span>{totalToday} total</span>
                </div>
                <div className="flex rounded-full overflow-hidden h-4 bg-secondary">
                  {totalToday > 0 ? (
                    <>
                      <div
                        className="bg-primary transition-all"
                        style={{
                          width: `${(totalWfhToday / totalToday) * 100}%`,
                        }}
                        title={`WFH: ${totalWfhToday}`}
                      />
                      <div
                        className="bg-chart-2 transition-all"
                        style={{
                          width: `${(totalWfoToday / totalToday) * 100}%`,
                        }}
                        title={`WFO: ${totalWfoToday}`}
                      />
                    </>
                  ) : (
                    <div className="w-full bg-secondary" />
                  )}
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary inline-block" />{" "}
                    WFH: {totalWfhToday}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-chart-2 inline-block" />{" "}
                    WFO: {totalWfoToday}
                  </span>
                </div>
              </div>

              {/* All-time */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                  <span>All-Time</span>
                  <span>{totalAll} total</span>
                </div>
                <div className="flex rounded-full overflow-hidden h-4 bg-secondary">
                  {totalAll > 0 ? (
                    <>
                      <div
                        className="bg-primary transition-all"
                        style={{ width: `${(totalWfhAll / totalAll) * 100}%` }}
                        title={`WFH: ${totalWfhAll}`}
                      />
                      <div
                        className="bg-chart-2 transition-all"
                        style={{ width: `${(totalWfoAll / totalAll) * 100}%` }}
                        title={`WFO: ${totalWfoAll}`}
                      />
                    </>
                  ) : (
                    <div className="w-full bg-secondary" />
                  )}
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary inline-block" />{" "}
                    WFH: {totalWfhAll}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-chart-2 inline-block" />{" "}
                    WFO: {totalWfoAll}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Top AI Tools */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-card">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center">
                <Zap className="w-4 h-4 text-primary" />
              </div>
              <h2 className="text-base font-semibold">Top AI Tools Used</h2>
            </div>

            {sortedTools.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No AI tool usage recorded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {sortedTools.map(([tool, count]) => (
                  <div key={tool}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{tool}</span>
                      <span className="text-muted-foreground">
                        {String(count)} uses
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{
                          width: `${(Number(count) / maxToolCount) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
