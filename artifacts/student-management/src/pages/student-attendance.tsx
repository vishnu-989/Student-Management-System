import { useAuth } from "../lib/auth";
import { useGetAttendanceSummary, getGetAttendanceSummaryQueryKey } from "@workspace/api-client-react";
import { ClipboardCheck, AlertCircle } from "lucide-react";
import { cn } from "../lib/utils";

export default function StudentAttendancePage() {
  const { user } = useAuth();
  const studentId = user?.studentId;

  const { data: summary, isLoading } = useGetAttendanceSummary(studentId ?? 0, {
    query: {
      queryKey: getGetAttendanceSummaryQueryKey(studentId ?? 0),
      enabled: !!studentId,
    },
  });

  if (!studentId) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <AlertCircle className="w-10 h-10 text-muted-foreground mb-3 opacity-40" />
        <p className="text-sm text-muted-foreground">Your student record is not linked.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-primary" />
          My Attendance
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Your attendance records across all subjects</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="bg-card border border-border rounded-xl p-5 h-24 animate-pulse" />)}
        </div>
      ) : !summary ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted-foreground">
          <p className="text-sm">No attendance records found.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Overall", value: `${summary.percentage}%`, color: summary.percentage >= 75 ? "bg-emerald-500" : "bg-amber-500", text: "text-white" },
              { label: "Present", value: summary.present, color: "bg-emerald-100", text: "text-emerald-700" },
              { label: "Absent", value: summary.absent, color: "bg-red-100", text: "text-red-700" },
              { label: "Late", value: summary.late, color: "bg-amber-100", text: "text-amber-700" },
            ].map(({ label, value, color, text }) => (
              <div key={label} className={cn("rounded-xl p-4 text-center", color)}>
                <p className={cn("text-2xl font-bold", text)}>{value}</p>
                <p className={cn("text-xs font-medium mt-0.5 opacity-80", text)}>{label}</p>
              </div>
            ))}
          </div>

          {summary.percentage < 75 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-800">Attendance Below 75%</p>
                <p className="text-xs text-amber-700 mt-0.5">You need at least 75% attendance to appear for exams. Please attend more classes.</p>
              </div>
            </div>
          )}

          {summary.bySubject.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-semibold text-foreground">Subject-wise Breakdown</h2>
              {summary.bySubject.map((sub) => (
                <div key={sub.subjectId} className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-foreground">{sub.subjectName}</h3>
                    <span className={cn(
                      "text-sm font-bold px-2 py-0.5 rounded-full",
                      sub.percentage >= 75 ? "bg-emerald-100 text-emerald-700" : sub.percentage >= 60 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
                    )}>
                      {sub.percentage}%
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden mb-2">
                    <div
                      className={cn("h-full rounded-full", sub.percentage >= 75 ? "bg-emerald-500" : sub.percentage >= 60 ? "bg-amber-500" : "bg-red-500")}
                      style={{ width: `${sub.percentage}%` }}
                    />
                  </div>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span className="text-emerald-600">{sub.present} present</span>
                    <span className="text-red-500">{sub.absent} absent</span>
                    {sub.late > 0 && <span className="text-amber-500">{sub.late} late</span>}
                    <span className="ml-auto">{sub.total} total</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
