import { useAuth } from "../lib/auth";
import {
  useGetAttendanceSummary, getGetAttendanceSummaryQueryKey,
  useListGrades, getListGradesQueryKey,
} from "@workspace/api-client-react";
import { GraduationCap, ClipboardCheck, BarChart3, TrendingUp, User } from "lucide-react";
import { Link } from "wouter";
import { cn } from "../lib/utils";

function gradeLabel(pct: number) {
  if (pct >= 90) return { label: "A+", color: "text-emerald-600" };
  if (pct >= 80) return { label: "A", color: "text-emerald-600" };
  if (pct >= 70) return { label: "B", color: "text-blue-600" };
  if (pct >= 60) return { label: "C", color: "text-yellow-600" };
  if (pct >= 40) return { label: "D", color: "text-orange-600" };
  return { label: "F", color: "text-red-600" };
}

export default function StudentPortal() {
  const { user } = useAuth();
  const studentId = user?.studentId;

  const { data: attendanceSummary } = useGetAttendanceSummary(studentId ?? 0, {
    query: {
      queryKey: getGetAttendanceSummaryQueryKey(studentId ?? 0),
      enabled: !!studentId,
    },
  });

  const gradesParams = { studentId: studentId ?? 0 };
  const { data: grades } = useListGrades(gradesParams, {
    query: {
      queryKey: getListGradesQueryKey(gradesParams),
      enabled: !!studentId,
    },
  });

  const avgGrade = grades && grades.length > 0
    ? Math.round(grades.reduce((a, g) => a + (g.marks / g.maxMarks) * 100, 0) / grades.length)
    : 0;

  if (!studentId) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <GraduationCap className="w-12 h-12 text-muted-foreground mb-3 opacity-40" />
        <h2 className="text-lg font-semibold text-foreground mb-1">Profile Incomplete</h2>
        <p className="text-sm text-muted-foreground max-w-xs">Your student record hasn't been linked yet. Please contact your teacher or admin.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center">
            <GraduationCap className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">{user?.name}</h1>
            <p className="text-blue-100 text-sm">Student Portal</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-5">
          <div className="bg-white/15 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold">{attendanceSummary?.percentage ?? 0}%</p>
            <p className="text-xs text-blue-100 mt-0.5">Attendance</p>
          </div>
          <div className="bg-white/15 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold">{avgGrade}%</p>
            <p className="text-xs text-blue-100 mt-0.5">Avg Grade</p>
          </div>
          <div className="bg-white/15 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold">{attendanceSummary?.totalClasses ?? 0}</p>
            <p className="text-xs text-blue-100 mt-0.5">Total Classes</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/my-portal/attendance">
          <div className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
                <ClipboardCheck className="w-5 h-5 text-emerald-600" />
              </div>
              <h2 className="font-semibold text-foreground">Attendance</h2>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-foreground">{attendanceSummary?.percentage ?? 0}%</span>
              <span className="text-muted-foreground text-sm pb-0.5">overall</span>
            </div>
            <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${attendanceSummary?.percentage ?? 0}%` }} />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {attendanceSummary?.present ?? 0} present · {attendanceSummary?.absent ?? 0} absent
            </p>
          </div>
        </Link>

        <Link href="/my-portal/grades">
          <div className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                <BarChart3 className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="font-semibold text-foreground">Grades</h2>
            </div>
            {grades && grades.length > 0 ? (
              <>
                <div className="flex items-end gap-2">
                  <span className="text-3xl font-bold text-foreground">{avgGrade}%</span>
                  <span className={cn("text-lg font-bold pb-0.5", gradeLabel(avgGrade).color)}>{gradeLabel(avgGrade).label}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">{grades.length} grade records</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No grades recorded yet.</p>
            )}
          </div>
        </Link>

        <Link href="/my-portal/profile">
          <div className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-violet-100 rounded-lg flex items-center justify-center group-hover:bg-violet-200 transition-colors">
                <User className="w-5 h-5 text-violet-600" />
              </div>
              <h2 className="font-semibold text-foreground">My Profile</h2>
            </div>
            <p className="text-sm text-foreground font-medium">{user?.name}</p>
            <p className="text-xs text-muted-foreground mt-1">Personal info &amp; completed courses</p>
            <p className="text-xs text-violet-600 mt-3 font-medium">View details →</p>
          </div>
        </Link>
      </div>

      {attendanceSummary?.bySubject && attendanceSummary.bySubject.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Attendance by Subject
          </h2>
          <div className="space-y-3">
            {attendanceSummary.bySubject.map((sub) => (
              <div key={sub.subjectId}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-foreground font-medium">{sub.subjectName}</span>
                  <span className={cn("text-sm font-semibold", sub.percentage >= 75 ? "text-emerald-600" : sub.percentage >= 60 ? "text-amber-600" : "text-red-500")}>
                    {sub.percentage}%
                  </span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all", sub.percentage >= 75 ? "bg-emerald-500" : sub.percentage >= 60 ? "bg-amber-500" : "bg-red-500")}
                    style={{ width: `${sub.percentage}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{sub.present}/{sub.total} classes attended</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
