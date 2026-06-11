import { useState } from "react";
import {
  useListStudents, useListSubjects, useListAttendance,
  useMarkAttendance, getListAttendanceQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../lib/auth";
import { ClipboardCheck, ChevronDown, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../lib/utils";

const today = new Date().toISOString().split("T")[0];

type AttStatus = "present" | "absent" | "late";

export default function AttendancePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: students } = useListStudents();
  const { data: subjects } = useListSubjects();
  const markMutation = useMarkAttendance();

  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [date, setDate] = useState(today);
  const [attendance, setAttendance] = useState<Record<number, AttStatus>>({});
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "admin";

  const visibleSubjects = (subjects ?? []).filter((s) => {
    if (isAdmin) return true;
    return s.teacherUserId === user?.id;
  });

  const listParams = selectedSubject ? { subjectId: selectedSubject, date } : {};
  const { data: existingRecords } = useListAttendance(listParams, {
    query: {
      queryKey: getListAttendanceQueryKey(listParams),
      enabled: !!selectedSubject,
    },
  });

  const activeStudents = (students ?? []).filter(s => s.status === "active");

  const initAttendance = () => {
    const map: Record<number, AttStatus> = {};
    for (const s of activeStudents) {
      const existing = (existingRecords ?? []).find(r => r.studentId === s.id);
      map[s.id] = (existing?.status as AttStatus) ?? "present";
    }
    setAttendance(map);
  };

  const handleSubjectChange = (subjectId: number) => {
    setSelectedSubject(subjectId);
    const map: Record<number, AttStatus> = {};
    for (const s of activeStudents) {
      map[s.id] = "present";
    }
    setAttendance(map);
  };

  if (selectedSubject && existingRecords && Object.keys(attendance).length === 0) {
    initAttendance();
  }

  const handleSave = async () => {
    if (!selectedSubject) { toast.error("Please select a subject"); return; }
    setSaving(true);
    try {
      await Promise.all(
        activeStudents.map(s =>
          markMutation.mutateAsync({
            data: {
              studentId: s.id,
              subjectId: selectedSubject,
              date,
              status: attendance[s.id] ?? "present",
            }
          })
        )
      );
      qc.invalidateQueries({ queryKey: getListAttendanceQueryKey() });
      toast.success("Attendance saved successfully");
    } catch {
      toast.error("Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const setAll = (status: AttStatus) => {
    const map: Record<number, AttStatus> = {};
    for (const s of activeStudents) map[s.id] = status;
    setAttendance(map);
  };

  const presentCount = Object.values(attendance).filter(v => v === "present").length;
  const absentCount = Object.values(attendance).filter(v => v === "absent").length;
  const lateCount = Object.values(attendance).filter(v => v === "late").length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Attendance</h1>
        <p className="text-sm text-muted-foreground">
          {isAdmin ? "Mark attendance for all subjects" : "Mark attendance for your assigned subjects"}
        </p>
      </div>

      <div className="bg-card border border-border rounded-xl p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Subject</label>
            <select
              value={selectedSubject ?? ""}
              onChange={(e) => handleSubjectChange(Number(e.target.value))}
              className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">-- Select Subject --</option>
              {visibleSubjects.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.code}) — {s.class}</option>
              ))}
            </select>
            {!isAdmin && visibleSubjects.length === 0 && (
              <p className="text-xs text-muted-foreground mt-1">No subjects assigned to you. Ask admin to assign subjects.</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => { setDate(e.target.value); setAttendance({}); }}
              max={today}
              className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {selectedSubject && (
          <>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="flex gap-2">
                <button onClick={() => setAll("present")} className="px-3 py-1 rounded-lg text-xs font-medium bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors">All Present</button>
                <button onClick={() => setAll("absent")} className="px-3 py-1 rounded-lg text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 transition-colors">All Absent</button>
              </div>
              {Object.keys(attendance).length > 0 && (
                <div className="flex gap-3 text-xs text-muted-foreground ml-auto">
                  <span className="text-emerald-600 font-medium">✓ {presentCount} present</span>
                  <span className="text-red-500 font-medium">✗ {absentCount} absent</span>
                  {lateCount > 0 && <span className="text-amber-500 font-medium">⏱ {lateCount} late</span>}
                </div>
              )}
            </div>

            <div className="border border-border rounded-lg overflow-hidden mb-4">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b border-border">
                  <tr>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Student</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Roll No.</th>
                    <th className="text-center px-4 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activeStudents.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">No active students found.</td></tr>
                  ) : activeStudents.map((s) => {
                    const status = attendance[s.id] ?? "present";
                    return (
                      <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-2.5 font-medium text-foreground">{s.name}</td>
                        <td className="px-4 py-2.5 text-muted-foreground font-mono text-xs">{s.rollNumber}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center justify-center gap-2">
                            {(["present", "absent", "late"] as AttStatus[]).map((st) => (
                              <button
                                key={st}
                                onClick={() => setAttendance(prev => ({ ...prev, [s.id]: st }))}
                                className={cn(
                                  "px-3 py-1 rounded-lg text-xs font-medium transition-colors capitalize",
                                  status === st
                                    ? st === "present" ? "bg-emerald-500 text-white" : st === "absent" ? "bg-red-500 text-white" : "bg-amber-500 text-white"
                                    : "bg-muted text-muted-foreground hover:bg-muted/70"
                                )}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving || activeStudents.length === 0}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? "Saving..." : "Save Attendance"}
              </button>
            </div>
          </>
        )}

        {!selectedSubject && (
          <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
            <ClipboardCheck className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">Select a subject and date to mark attendance</p>
          </div>
        )}
      </div>
    </div>
  );
}
