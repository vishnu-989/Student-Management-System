import { useGetDashboardSummary, useGetRecentActivity, useGetTopStudents, useGetSubjectStats } from "@workspace/api-client-react";
import { Users, BookOpen, ClipboardCheck, BarChart3, TrendingUp, Activity } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAuth } from "../lib/auth";

function StatCard({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div className="bg-card rounded-xl border border-border p-5 flex items-start gap-4">
      <div className={`w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-muted-foreground text-sm">{label}</p>
        <p className="text-2xl font-bold text-foreground mt-0.5">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: summary, isLoading: sumLoading } = useGetDashboardSummary();
  const { data: activity } = useGetRecentActivity();
  const { data: topStudents } = useGetTopStudents();
  const { data: subjectStats } = useGetSubjectStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Welcome back, {user?.name}
          {user?.role === "admin" ? " (College Head)" : ""}
        </p>
      </div>

      {sumLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-card rounded-xl border border-border p-5 h-24 animate-pulse" />
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total Students" value={summary.totalStudents} sub={`${summary.activeStudents} active`} color="bg-blue-500" />
          <StatCard icon={BookOpen} label="Subjects" value={summary.totalSubjects} sub={`${summary.completedSubjects} completed`} color="bg-indigo-500" />
          <StatCard icon={ClipboardCheck} label="Avg Attendance" value={`${summary.averageAttendance}%`} sub={`${summary.todayAttendance} today`} color="bg-emerald-500" />
          <StatCard icon={BarChart3} label="Avg Grade" value={`${summary.averageGrade}%`} color="bg-amber-500" />
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {subjectStats && subjectStats.length > 0 && (
          <div className="bg-card rounded-xl border border-border p-5">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Subject Performance
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={subjectStats.slice(0, 6)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="subjectName" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => v.length > 8 ? v.slice(0, 8) + "…" : v} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
                <Bar dataKey="averageMarks" name="Avg Marks" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {topStudents && topStudents.length > 0 && (
          <div className="bg-card rounded-xl border border-border p-5">
            <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              Top Students
            </h2>
            <div className="space-y-2">
              {topStudents.map((s, i) => (
                <div key={s.studentId} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors">
                  <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold text-white flex-shrink-0 ${i === 0 ? "bg-amber-500" : i === 1 ? "bg-gray-400" : i === 2 ? "bg-amber-700" : "bg-muted-foreground"}`}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.rollNumber} · {s.class}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-foreground">{s.averageGrade}%</p>
                    <p className="text-xs text-muted-foreground">{s.attendancePercentage}% att.</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {activity && activity.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-5">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            Recent Activity
          </h2>
          <div className="space-y-2">
            {activity.slice(0, 8).map((a) => (
              <div key={a.id} className="flex items-start gap-3 py-2 border-b border-border last:border-0">
                <span className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${a.type === "attendance" ? "bg-emerald-500" : a.type === "grade" ? "bg-blue-500" : "bg-amber-500"}`} />
                <p className="text-sm text-foreground">{a.message}</p>
                <span className="text-xs text-muted-foreground ml-auto whitespace-nowrap">
                  {new Date(a.timestamp).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
