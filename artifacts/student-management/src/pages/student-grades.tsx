import { useAuth } from "../lib/auth";
import { useListGrades, getListGradesQueryKey } from "@workspace/api-client-react";
import { BarChart3, TrendingUp } from "lucide-react";
import { cn } from "../lib/utils";

function gradeLabel(pct: number) {
  if (pct >= 90) return { label: "A+", color: "bg-emerald-100 text-emerald-700" };
  if (pct >= 80) return { label: "A", color: "bg-emerald-100 text-emerald-700" };
  if (pct >= 70) return { label: "B", color: "bg-blue-100 text-blue-700" };
  if (pct >= 60) return { label: "C", color: "bg-yellow-100 text-yellow-700" };
  if (pct >= 40) return { label: "D", color: "bg-orange-100 text-orange-700" };
  return { label: "F", color: "bg-red-100 text-red-700" };
}

export default function StudentGradesPage() {
  const { user } = useAuth();
  const studentId = user?.studentId;

  const gradesParams = { studentId: studentId ?? 0 };
  const { data: grades, isLoading } = useListGrades(gradesParams, {
    query: {
      queryKey: getListGradesQueryKey(gradesParams),
      enabled: !!studentId,
    },
  });

  if (!studentId) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <BarChart3 className="w-10 h-10 text-muted-foreground mb-3 opacity-40" />
        <p className="text-sm text-muted-foreground">Student record not linked.</p>
      </div>
    );
  }

  const avgGrade = grades && grades.length > 0
    ? Math.round(grades.reduce((a, g) => a + (g.marks / g.maxMarks) * 100, 0) / grades.length)
    : 0;

  const bySubject = grades ? grades.reduce((acc: Record<string, typeof grades>, g) => {
    if (!acc[g.subjectName]) acc[g.subjectName] = [];
    acc[g.subjectName].push(g);
    return acc;
  }, {}) : {};

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" />
          My Grades
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Your academic performance</p>
      </div>

      {grades && grades.length > 0 && (
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-5 text-white">
          <p className="text-sm text-blue-100">Overall Average</p>
          <div className="flex items-end gap-2 mt-1">
            <span className="text-4xl font-bold">{avgGrade}%</span>
            <span className="text-xl font-bold text-blue-200 pb-1">{gradeLabel(avgGrade).label.replace(" bg-", "").split(" ")[0]}</span>
          </div>
          <p className="text-sm text-blue-100 mt-1">{grades.length} grade records across {Object.keys(bySubject).length} subjects</p>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="bg-card border border-border rounded-xl p-5 h-20 animate-pulse" />)}
        </div>
      ) : !grades || grades.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-8 text-center text-muted-foreground">
          <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">No grades recorded yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(bySubject).map(([subjectName, subGrades]) => {
            const subAvg = Math.round(subGrades.reduce((a, g) => a + (g.marks / g.maxMarks) * 100, 0) / subGrades.length);
            const { label, color } = gradeLabel(subAvg);
            return (
              <div key={subjectName} className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 bg-muted/30 border-b border-border flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">{subjectName}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{subAvg}% avg</span>
                    <span className={cn("px-2 py-0.5 rounded-full text-xs font-bold", color)}>{label}</span>
                  </div>
                </div>
                <div className="divide-y divide-border">
                  {subGrades.map((g) => {
                    const pct = Math.round((g.marks / g.maxMarks) * 100);
                    const { label: gl, color: gc } = gradeLabel(pct);
                    return (
                      <div key={g.id} className="px-5 py-3 flex items-center gap-4">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground capitalize">{g.examType}</p>
                          <p className="text-xs text-muted-foreground">{new Date(g.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-foreground">{g.marks}/{g.maxMarks}</p>
                          <p className="text-xs text-muted-foreground">{pct}%</p>
                        </div>
                        <span className={cn("px-2 py-0.5 rounded-full text-xs font-bold min-w-8 text-center", gc)}>{gl}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
