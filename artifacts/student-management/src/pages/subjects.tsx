import { useState } from "react";
import {
  useListSubjects, useCreateSubject, useUpdateSubject, useDeleteSubject,
  useListUsers, getListSubjectsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Subject, SubjectInput } from "@workspace/api-client-react";
import { BookOpen, Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../lib/utils";
import { useAuth } from "../lib/auth";

type SubjectForm = {
  name: string; code: string; teacher: string; teacherUserId: number | null;
  class: string; maxMarks: number; isCompleted: boolean;
};

const emptyForm: SubjectForm = {
  name: "", code: "", teacher: "", teacherUserId: null,
  class: "", maxMarks: 100, isCompleted: false
};

export default function SubjectsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: subjects, isLoading } = useListSubjects();
  const { data: facultyUsers } = useListUsers();
  const createMutation = useCreateSubject();
  const updateMutation = useUpdateSubject();
  const deleteMutation = useDeleteSubject();

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<SubjectForm>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: getListSubjectsQueryKey() });

  const handleTeacherChange = (userId: string) => {
    const uid = userId ? Number(userId) : null;
    const teacherUser = uid ? (facultyUsers ?? []).find(u => u.id === uid) : null;
    setForm({ ...form, teacherUserId: uid, teacher: teacherUser?.name ?? form.teacher });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.code || !form.class) { toast.error("Please fill required fields"); return; }
    try {
      const data: any = { ...form };
      if (editId !== null) {
        await updateMutation.mutateAsync({ id: editId, data });
        toast.success("Subject updated");
      } else {
        await createMutation.mutateAsync({ data });
        toast.success("Subject created");
      }
      invalidate();
      setShowForm(false); setEditId(null); setForm(emptyForm);
    } catch { toast.error("Something went wrong"); }
  };

  const handleEdit = (s: Subject) => {
    setForm({
      name: s.name, code: s.code, teacher: s.teacher,
      teacherUserId: s.teacherUserId ?? null,
      class: s.class, maxMarks: s.maxMarks, isCompleted: s.isCompleted,
    });
    setEditId(s.id); setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteMutation.mutateAsync({ id });
      toast.success("Subject deleted");
      invalidate(); setDeleteId(null);
    } catch { toast.error("Failed to delete"); }
  };

  const teachers = (facultyUsers ?? []).filter(u => u.role === "teacher");

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Subjects</h1>
          <p className="text-sm text-muted-foreground">{(subjects ?? []).length} subjects</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm); }}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Subject
        </button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">{editId ? "Edit Subject" : "Add Subject"}</h2>
            <button onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); }} className="p-1 text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Subject Name *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Data Structures" className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Subject Code *</label>
              <input type="text" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. CS301" className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Assign Teacher</label>
              <select value={form.teacherUserId ?? ""} onChange={(e) => handleTeacherChange(e.target.value)}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                <option value="">-- No teacher assigned --</option>
                {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Teacher Name (display)</label>
              <input type="text" value={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.value })}
                placeholder="e.g. Dr. Sharma" className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Class *</label>
              <input type="text" value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })}
                placeholder="e.g. BSc CS Sem 3" className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Max Marks</label>
              <input type="number" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
                min="1" className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div className="flex items-center gap-2 mt-1">
              <input type="checkbox" id="isCompleted" checked={form.isCompleted} onChange={(e) => setForm({ ...form, isCompleted: e.target.checked })}
                className="w-4 h-4 rounded border-input accent-primary" />
              <label htmlFor="isCompleted" className="text-sm font-medium text-foreground">Mark as completed</label>
            </div>
            <div className="sm:col-span-2 flex gap-3 justify-end">
              <button type="button" onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); }}
                className="px-4 py-2 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
              <button type="submit" disabled={createMutation.isPending || updateMutation.isPending}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center gap-2">
                <Check className="w-4 h-4" />{editId ? "Update" : "Add"} Subject
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-xl border border-border p-6 max-w-sm w-full shadow-xl">
            <h3 className="font-semibold text-foreground mb-2">Delete Subject?</h3>
            <p className="text-sm text-muted-foreground mb-4">This will permanently delete this subject.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 border border-border rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
              <button onClick={() => handleDelete(deleteId)} disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg text-sm font-medium hover:bg-destructive/90 disabled:opacity-50 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(3)].map((_, i) => <div key={i} className="bg-card border border-border rounded-xl p-5 h-36 animate-pulse" />)
        ) : (subjects ?? []).length === 0 ? (
          <div className="col-span-3 p-10 text-center text-muted-foreground">
            <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No subjects yet.</p>
          </div>
        ) : (subjects ?? []).map((s) => (
          <div key={s.id} className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground truncate">{s.name}</h3>
                <span className="text-xs font-mono text-muted-foreground">{s.code}</span>
              </div>
              <div className="flex gap-1 ml-2 flex-shrink-0">
                <button onClick={() => handleEdit(s)} className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => setDeleteId(s.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="text-xs font-medium text-foreground/60">Teacher:</span>
                <span className="truncate">{s.teacher || "—"}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="text-xs font-medium text-foreground/60">Class:</span>
                <span>{s.class}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="text-xs font-medium text-foreground/60">Max Marks:</span>
                <span>{s.maxMarks}</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-border">
              <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", s.isCompleted ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700")}>
                {s.isCompleted ? "Completed" : "Ongoing"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
