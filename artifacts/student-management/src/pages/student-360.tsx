import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import {
  useGetStudent, useListSubjects, useGetAttendanceSummary,
  useListGrades, getGetAttendanceSummaryQueryKey, getListGradesQueryKey,
} from "@workspace/api-client-react";
import {
  ArrowLeft, User, BookOpen, ClipboardCheck, BarChart3,
  Mail, Phone, Hash, GraduationCap, Award, TrendingUp,
  CheckCircle2, Clock, XCircle, Loader2, AlertCircle,
} from "lucide-react";
import { cn } from "../lib/utils";

type Tab = "overview" | "subjects" | "attendance" | "grades";

function gradeLabel(pct: number) {
  if (pct >= 90) return { label: "A+", color: "text-emerald-600 bg-emerald-50" };
  if (pct >= 80) return { label: "A", color: "text-green-600 bg-green-50" };
  if (pct >= 70) return { label: "B", color: "text-blue-600 bg-blue-50" };
  if (pct >= 60) return { label: "C", color: "text-yellow-600 bg-yellow-50" };
  if (pct >= 45) return { label: "D", color: "text-orange-600 bg-orange-50" };
  return { label: "F", color: "text-red-600 bg-red-50" };
}

export default function Student360Page() {
  const [, params] = useRoute("/students/:id/360");
  const [, navigate] = useLocation();
  const studentId = params?.id ? Number(params.id) : 0;
  const [tab, setTab] = useState<Tab>("overview");

  const { data: student, isLoading: loadingStudent } = useGetStudent(studentId, {
    query: { queryKey: ["students", studentId], enabled: !!studentId },
  });

  const { data: subjects } = useListSubjects();

  const { data: attendanceSummary, isLoading: loadingAtt } = useGetAttendanceSummary(studentId, {
    query: {
      queryKey: getGetAttendanceSummaryQueryKey(studentId),
      enabled: !!studentId,
    },
  });

  const gradesParams = { studentId };
  const { data: grades, isLoading: loadingGrades } = useListGrades(gradesParams, {
    query: {
      queryKey: getListGradesQueryKey(gradesParams),
      enabled: !!studentId,
    },
  });

  const currentSubjects = (subjects ?? []).filter(s => !s.isCompleted);
  const completedSubjects = (subjects ?? []).filter(s => s.isCompleted);

  const avgGrade = grades && grades.length > 0
    ? Math.round(grades.reduce((a, g) => a + (g.marks / g.maxMarks) * 100, 0) / grades.length)
    : null;

  if (loadingStudent) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading student profile...</span>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
        <AlertCircle className="w-8 h-8" />
        <p>Student not found.</p>
        <button onClick={() => navigate("/students")} className="text-primary text-sm hover:underline">
          Back to Students
        </button>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: typeof User }[] = [
    { id: "overview", label: "Overview", icon: User },
    { id: "subjects", label: "Subjects", icon: BookOpen },
    { id: "attendance", label: "Attendance", icon: ClipboardCheck },
    { id: "grades", label: "Grades", icon: BarChart3 },
  ];

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/students")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Students
        </button>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center flex-shrink-0">
            <User className="w-8 h-8 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold">{student.name}</h1>
            <p className="text-blue-100 text-sm mt-0.5">{student.class} · Section {student.section}</p>
            <div className="flex flex-wrap gap-3 mt-3">
              <div className="flex items-center gap-1.5 bg-white/15 rounded-full px-3 py-1 text-xs">
                <Hash className="w-3 h-3" />
                {student.rollNumber}
              </div>
              <span className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
                student.status === "active" ? "bg-emerald-500/30 text-emerald-100" : "bg-gray-500/30 text-gray-200"
              )}>
                {student.status === "active" ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
          <div className="hidden sm:flex gap-6 text-center">
            <div>
              <div className="text-2xl font-bold">{attendanceSummary?.percentage?.toFixed(0) ?? "–"}%</div>
              <div className="text-xs text-blue-200 mt-0.5">Attendance</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{avgGrade !== null ? `${avgGrade}%` : "–"}</div>
              <div className="text-xs text-blue-200 mt-0.5">Avg Grade</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{(subjects ?? []).length}</div>
              <div className="text-xs text-blue-200 mt-0.5">Subjects</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex border-b border-border overflow-x-auto">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex items-center gap-2 px-5 py-3.5 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px",
                tab === id
                  ? "border-primary text-primary bg-primary/5"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === "overview" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" /> Personal Details
                </h3>
                <div className="space-y-3">
                  {[
                    { label: "Full Name", value: student.name },
                    { label: "Roll Number", value: student.rollNumber },
                    { label: "Class", value: student.class },
                    { label: "Section", value: student.section },
                    { label: "Email", value: student.email || "—", icon: Mail },
                    { label: "Phone", value: student.phone || "—", icon: Phone },
                    { label: "Status", value: student.status },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between items-start py-2 border-b border-border/50 last:border-0">
                      <span className="text-sm text-muted-foreground">{label}</span>
                      <span className="text-sm font-medium text-foreground text-right max-w-[60%]">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" /> Performance Summary
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Total Classes", value: attendanceSummary?.totalClasses ?? "—", color: "bg-blue-50 text-blue-700" },
                    { label: "Present", value: attendanceSummary?.present ?? "—", color: "bg-emerald-50 text-emerald-700" },
                    { label: "Absent", value: attendanceSummary?.absent ?? "—", color: "bg-red-50 text-red-700" },
                    { label: "Attendance %", value: attendanceSummary ? `${attendanceSummary.percentage.toFixed(1)}%` : "—", color: "bg-indigo-50 text-indigo-700" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className={cn("rounded-xl p-4 text-center", color)}>
                      <div className="text-xl font-bold">{value}</div>
                      <div className="text-xs mt-0.5 opacity-80">{label}</div>
                    </div>
                  ))}
                </div>
                {avgGrade !== null && (
                  <div className="bg-muted/40 rounded-xl p-4 text-center">
                    <div className={cn("inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-bold mb-1", gradeLabel(avgGrade).color)}>
                      <Award className="w-4 h-4" />
                      Grade: {gradeLabel(avgGrade).label}
                    </div>
                    <div className="text-2xl font-bold text-foreground">{avgGrade}%</div>
                    <div className="text-xs text-muted-foreground">Overall Average</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "subjects" && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  Currently Studying
                  <span className="ml-auto bg-primary/10 text-primary text-xs rounded-full px-2 py-0.5">{currentSubjects.length}</span>
                </h3>
                {currentSubjects.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No active subjects</p>
                ) : (
                  <div className="space-y-2">
                    {currentSubjects.map(s => {
                      const subAtt = attendanceSummary?.bySubject?.find(b => b.subjectId === s.id);
                      const subGrades = (grades ?? []).filter(g => g.subjectId === s.id);
                      const avgSubGrade = subGrades.length > 0
                        ? Math.round(subGrades.reduce((a, g) => a + (g.marks / g.maxMarks) * 100, 0) / subGrades.length)
                        : null;
                      return (
                        <div key={s.id} className="bg-muted/30 rounded-xl p-4 flex items-center gap-4">
                          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <BookOpen className="w-5 h-5 text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-foreground text-sm">{s.name}</div>
                            <div className="text-xs text-muted-foreground">{s.code} · {s.teacher}</div>
                          </div>
                          <div className="flex gap-3 text-center">
                            {subAtt && (
                              <div>
                                <div className="text-sm font-semibold text-foreground">{subAtt.percentage.toFixed(0)}%</div>
                                <div className="text-xs text-muted-foreground">Attendance</div>
                              </div>
                            )}
                            {avgSubGrade !== null && (
                              <div>
                                <div className={cn("text-xs font-bold rounded-full px-2 py-0.5", gradeLabel(avgSubGrade).color)}>{gradeLabel(avgSubGrade).label}</div>
                                <div className="text-xs text-muted-foreground mt-0.5">Grade</div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Completed Subjects
                  <span className="ml-auto bg-emerald-100 text-emerald-700 text-xs rounded-full px-2 py-0.5">{completedSubjects.length}</span>
                </h3>
                {completedSubjects.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No completed subjects</p>
                ) : (
                  <div className="space-y-2">
                    {completedSubjects.map(s => {
                      const subGrades = (grades ?? []).filter(g => g.subjectId === s.id);
                      const avgSubGrade = subGrades.length > 0
                        ? Math.round(subGrades.reduce((a, g) => a + (g.marks / g.maxMarks) * 100, 0) / subGrades.length)
                        : null;
                      return (
                        <div key={s.id} className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-4 flex items-center gap-4">
                          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-foreground text-sm">{s.name}</div>
                            <div className="text-xs text-muted-foreground">{s.code} · {s.teacher}</div>
                          </div>
                          {avgSubGrade !== null && (
                            <div className={cn("text-xs font-bold rounded-full px-3 py-1", gradeLabel(avgSubGrade).color)}>
                              {gradeLabel(avgSubGrade).label} · {avgSubGrade}%
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "attendance" && (
            <div>
              {loadingAtt ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading attendance...
                </div>
              ) : !attendanceSummary ? (
                <p className="text-center py-12 text-muted-foreground">No attendance records found.</p>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: "Total Classes", value: attendanceSummary.totalClasses, icon: GraduationCap, color: "bg-blue-50 text-blue-700" },
                      { label: "Present", value: attendanceSummary.present, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700" },
                      { label: "Absent", value: attendanceSummary.absent, icon: XCircle, color: "bg-red-50 text-red-700" },
                      { label: "Late", value: attendanceSummary.late, icon: Clock, color: "bg-amber-50 text-amber-700" },
                    ].map(({ label, value, icon: Icon, color }) => (
                      <div key={label} className={cn("rounded-xl p-4 text-center", color)}>
                        <Icon className="w-5 h-5 mx-auto mb-1 opacity-70" />
                        <div className="text-xl font-bold">{value}</div>
                        <div className="text-xs opacity-80">{label}</div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Overall Attendance</span>
                      <span className="text-sm font-semibold text-foreground">{attendanceSummary.percentage.toFixed(1)}%</span>
                    </div>
                    <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all", attendanceSummary.percentage >= 75 ? "bg-emerald-500" : "bg-red-500")}
                        style={{ width: `${attendanceSummary.percentage}%` }}
                      />
                    </div>
                    {attendanceSummary.percentage < 75 && (
                      <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Below 75% — attendance shortage
                      </p>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-3">Subject-wise Attendance</h3>
                    <div className="space-y-3">
                      {attendanceSummary.bySubject.map(sub => (
                        <div key={sub.subjectId} className="bg-muted/30 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-foreground">{sub.subjectName}</span>
                            <span className={cn("text-sm font-semibold", sub.percentage >= 75 ? "text-emerald-600" : "text-red-600")}>
                              {sub.percentage.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn("h-full rounded-full", sub.percentage >= 75 ? "bg-emerald-500" : "bg-red-500")}
                              style={{ width: `${sub.percentage}%` }}
                            />
                          </div>
                          <div className="flex gap-3 mt-1.5 text-xs text-muted-foreground">
                            <span>{sub.total} classes</span>
                            <span className="text-emerald-600">{sub.present} present</span>
                            <span className="text-red-600">{sub.absent} absent</span>
                            {sub.late > 0 && <span className="text-amber-600">{sub.late} late</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "grades" && (
            <div>
              {loadingGrades ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading grades...
                </div>
              ) : !grades || grades.length === 0 ? (
                <p className="text-center py-12 text-muted-foreground">No grade records found.</p>
              ) : (
                <div className="space-y-4">
                  {avgGrade !== null && (
                    <div className="bg-muted/30 rounded-xl p-4 flex items-center gap-4">
                      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold flex-shrink-0", gradeLabel(avgGrade).color)}>
                        {gradeLabel(avgGrade).label}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">Overall Average</div>
                        <div className="text-2xl font-bold text-foreground">{avgGrade}%</div>
                      </div>
                    </div>
                  )}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40">
                        <tr>
                          {["Subject", "Exam Type", "Marks", "Max", "Percentage", "Grade"].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {grades.map(g => {
                          const pct = Math.round((g.marks / g.maxMarks) * 100);
                          const { label, color } = gradeLabel(pct);
                          return (
                            <tr key={g.id} className="hover:bg-muted/20">
                              <td className="px-4 py-3 font-medium text-foreground">{g.subjectName}</td>
                              <td className="px-4 py-3">
                                <span className="capitalize text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">{g.examType}</span>
                              </td>
                              <td className="px-4 py-3 text-foreground font-medium">{g.marks}</td>
                              <td className="px-4 py-3 text-muted-foreground">{g.maxMarks}</td>
                              <td className="px-4 py-3 text-foreground">{pct}%</td>
                              <td className="px-4 py-3">
                                <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", color)}>{label}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
