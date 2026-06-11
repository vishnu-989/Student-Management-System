import { useAuth } from "../lib/auth";
import {
  useGetStudent, useListSubjects, useListGrades, getListGradesQueryKey,
} from "@workspace/api-client-react";
import {
  User, Mail, Phone, Hash, BookOpen, CheckCircle2,
  Award, GraduationCap, Loader2, AlertCircle,
} from "lucide-react";
import { cn } from "../lib/utils";

function gradeLabel(pct: number) {
  if (pct >= 90) return { label: "A+", color: "bg-emerald-100 text-emerald-700" };
  if (pct >= 80) return { label: "A",  color: "bg-green-100 text-green-700" };
  if (pct >= 70) return { label: "B",  color: "bg-blue-100 text-blue-700" };
  if (pct >= 60) return { label: "C",  color: "bg-yellow-100 text-yellow-700" };
  if (pct >= 45) return { label: "D",  color: "bg-orange-100 text-orange-700" };
  return { label: "F", color: "bg-red-100 text-red-700" };
}

export default function StudentProfilePage() {
  const { user } = useAuth();
  const studentId = user?.studentId ?? 0;

  const { data: student, isLoading } = useGetStudent(studentId, {
    query: { queryKey: ["students", studentId], enabled: !!studentId },
  });

  const { data: subjects } = useListSubjects();

  const gradesParams = { studentId };
  const { data: grades } = useListGrades(gradesParams, {
    query: { queryKey: getListGradesQueryKey(gradesParams), enabled: !!studentId },
  });

  const completedSubjects = (subjects ?? []).filter(s => s.isCompleted);

  if (!studentId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="w-10 h-10 text-muted-foreground mb-3 opacity-40" />
        <p className="text-muted-foreground text-sm">No student record linked to your account.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Loading profile...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
        <p className="text-sm text-muted-foreground">Your personal information and academic records.</p>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white flex items-center gap-5">
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center flex-shrink-0">
          <GraduationCap className="w-8 h-8 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold">{student?.name ?? user?.name}</h2>
          <p className="text-blue-100 text-sm mt-0.5">
            {student?.class ?? "—"} · Section {student?.section ?? "—"}
          </p>
          <div className="flex items-center gap-1.5 mt-2">
            <Hash className="w-3.5 h-3.5 text-blue-200" />
            <span className="text-sm font-mono text-blue-100">{student?.rollNumber ?? "—"}</span>
            <span className={cn(
              "ml-2 text-xs font-medium px-2 py-0.5 rounded-full",
              student?.status === "active" ? "bg-emerald-500/30 text-emerald-100" : "bg-gray-500/30 text-gray-200"
            )}>
              {student?.status ?? "—"}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <User className="w-4 h-4 text-primary" />
          Personal Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-0 divide-y sm:divide-y-0 sm:divide-x divide-border">
          <div className="space-y-3 sm:pr-6 pb-4 sm:pb-0">
            {[
              { label: "Full Name", value: student?.name },
              { label: "Roll Number", value: student?.rollNumber },
              { label: "Class", value: student?.class },
              { label: "Section", value: student?.section },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between py-1 border-b border-border/40 last:border-0">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium text-foreground">{value ?? "—"}</span>
              </div>
            ))}
          </div>
          <div className="space-y-3 sm:pl-6 pt-4 sm:pt-0">
            {[
              { label: "Email", value: student?.email, icon: Mail },
              { label: "Phone", value: student?.phone, icon: Phone },
              { label: "Status", value: student?.status },
              { label: "Username", value: user?.username },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between py-1 border-b border-border/40 last:border-0">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium text-foreground">{value ?? "—"}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-4 pt-3 border-t border-border/40 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5" />
          To update your personal details, please contact your class teacher or college administrator.
        </p>
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          Completed Courses
          <span className="ml-auto text-xs font-normal bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
            {completedSubjects.length} course{completedSubjects.length !== 1 ? "s" : ""}
          </span>
        </h3>

        {completedSubjects.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No completed courses yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {completedSubjects.map(subject => {
              const subGrades = (grades ?? []).filter(g => g.subjectId === subject.id);
              const avgPct = subGrades.length > 0
                ? Math.round(subGrades.reduce((a, g) => a + (g.marks / g.maxMarks) * 100, 0) / subGrades.length)
                : null;
              const gl = avgPct !== null ? gradeLabel(avgPct) : null;

              return (
                <div key={subject.id} className="bg-muted/30 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <p className="font-medium text-foreground text-sm">{subject.name}</p>
                          <p className="text-xs text-muted-foreground">{subject.code} · {subject.teacher}</p>
                        </div>
                        {gl !== null && avgPct !== null ? (
                          <div className="text-right flex-shrink-0">
                            <span className={cn("inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full", gl.color)}>
                              <Award className="w-3.5 h-3.5" />
                              {gl.label} · {avgPct}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">No grade recorded</span>
                        )}
                      </div>

                      {subGrades.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {subGrades.map(g => {
                            const pct = Math.round((g.marks / g.maxMarks) * 100);
                            return (
                              <span key={g.id} className="text-xs bg-background border border-border rounded-md px-2 py-0.5 text-muted-foreground capitalize">
                                {g.examType}: <span className="font-medium text-foreground">{g.marks}/{g.maxMarks}</span> ({pct}%)
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
