import { useState } from "react";
import {
  useListStudents, useListSubjects, useListGrades,
  useCreateGrade, useUpdateGrade, useDeleteGrade, getListGradesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Grade, GradeInput } from "@workspace/api-client-react";
import { BarChart3, Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../lib/utils";

type ExamType = "midterm" | "final" | "assignment" | "quiz";
type GradeForm = { studentId: number; subjectId: number; marks: number; maxMarks: number; examType: ExamType };

const emptyForm: GradeForm = { studentId: 0, subjectId: 0, marks: 0, maxMarks: 100, examType: "midterm" };

function gradeLabel(pct: number) {
  if (pct >= 90) return { label: "A+", color: "text-emerald-600 bg-emerald-50" };
  if (pct >= 80) return { label: "A", color: "text-emerald-600 bg-emerald-50" };
  if (pct >= 70) return { label: "B", color: "text-blue-600 bg-blue-50" };
  if (pct >= 60) return { label: "C", color: "text-yellow-600 bg-yellow-50" };
  if (pct >= 40) return { label: "D", color: "text-orange-600 bg-orange-50" };
  return { label: "F", color: "text-red-600 bg-red-50" };
}

export default function GradesPage() {
  const qc = useQueryClient();
  const { data: students } = useListStudents();
  const { data: subjects } = useListSubjects();
  const { data: grades, isLoading } = useListGrades({});
  const createMutation = useCreateGrade();
  const updateMutation = useUpdateGrade();
  const deleteMutation = useDeleteGrade();

  const [filterStudent, setFilterStudent] = useState<number | "">("");
  const [filterSubject, setFilterSubject] = useState<number | "">("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<GradeForm>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: getListGradesQueryKey({}) });

  const filtered = (grades ?? []).filter(g => {
    if (filterStudent && g.studentId !== filterStudent) return false;
    if (filterSubject && g.subjectId !== filterSubject) return false;
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentId || !form.subjectId) { toast.error("Please select student and subject"); return; }
    try {
      if (editId !== null) {
        await updateMutation.mutateAsync({ id: editId, data: { marks: form.marks, maxMarks: form.maxMarks, examType: form.examType } });
        toast.success("Grade updated");
      } else {
        await createMutation.mutateAsync({ data: form });
        toast.success("Grade added");
      }
      invalidate();
      setShowForm(false); setEditId(null); setForm(emptyForm);
    } catch { toast.error("Something went wrong"); }
  };

  const handleEdit = (g: Grade) => {
    setForm({ studentId: g.studentId, subjectId: g.subjectId, marks: g.marks, maxMarks: g.maxMarks, examType: g.examType as ExamType });
    setEditId(g.id); setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync({ id });
      toast.success("Grade deleted");
      invalidate(); setDeleteId(null);
    } catch { toast.error("Failed to delete"); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Grades</h1>
          <p className="text-sm text-muted-foreground">{(grades ?? []).length} records</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm); }}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Grade
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={filterStudent}
          onChange={(e) => setFilterStudent(e.target.value ? Number(e.target.value) : "")}
          className="px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring min-w-40"
        >
          <option value="">All Students</option>
          {(students ?? []).map(s => <option key={s.id} value={s.id}>{s.name} ({s.rollNumber})</option>)}
        </select>
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value ? Number(e.target.value) : "")}
          className="px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring min-w-40"
        >
          <option value="">All Subjects</option>
          {(subjects ?? []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">{editId ? "Edit Grade" : "Add Grade"}</h2>
            <button onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); }} className="p-1 text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Student *</label>
              <select value={form.studentId || ""} onChange={(e) => setForm({ ...form, studentId: Number(e.target.value) })}
                disabled={!!editId}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60">
                <option value="">-- Select Student --</option>
                {(students ?? []).map(s => <option key={s.id} value={s.id}>{s.name} ({s.rollNumber})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Subject *</label>
              <select value={form.subjectId || ""} onChange={(e) => setForm({ ...form, subjectId: Number(e.target.value) })}
                disabled={!!editId}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60">
                <option value="">-- Select Subject --</option>
                {(subjects ?? []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Marks Obtained *</label>
              <input type="number" min="0" max={form.maxMarks} step="0.5" value={form.marks}
                onChange={(e) => setForm({ ...form, marks: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Max Marks</label>
              <input type="number" min="1" value={form.maxMarks}
                onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Exam Type</label>
              <select value={form.examType} onChange={(e) => setForm({ ...form, examType: e.target.value as ExamType })}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                {["midterm", "final", "assignment", "quiz"].map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-3 justify-end">
              <button type="button" onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); }}
                className="px-4 py-2 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-2">
                <Check className="w-4 h-4" />{editId ? "Update" : "Save"} Grade
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-xl border border-border p-6 max-w-sm w-full shadow-xl">
            <h3 className="font-semibold text-foreground mb-2">Delete Grade?</h3>
            <p className="text-sm text-muted-foreground mb-4">This record will be permanently deleted.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
              <button onClick={() => handleDelete(deleteId)} disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg text-sm font-medium hover:bg-destructive/90 disabled:opacity-50 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground">Loading grades...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No grades found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-b border-border">
                <tr>
                  {["Student", "Subject", "Exam Type", "Marks", "Grade", "Actions"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((g) => {
                  const pct = g.maxMarks > 0 ? (g.marks / g.maxMarks) * 100 : 0;
                  const { label, color } = gradeLabel(pct);
                  return (
                    <tr key={g.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{g.studentName}</td>
                      <td className="px-4 py-3 text-foreground">{g.subjectName}</td>
                      <td className="px-4 py-3">
                        <span className="capitalize px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">{g.examType}</span>
                      </td>
                      <td className="px-4 py-3 text-foreground font-medium">{g.marks}/{g.maxMarks} <span className="text-muted-foreground text-xs">({Math.round(pct)}%)</span></td>
                      <td className="px-4 py-3">
                        <span className={cn("px-2 py-0.5 rounded-full text-xs font-bold", color)}>{label}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleEdit(g)} className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setDeleteId(g.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
