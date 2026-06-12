import { useState } from "react";
import {
  useListSubjects, useCreateSubject, useUpdateSubject, useDeleteSubject,
  useListUsers, getListSubjectsQueryKey,
  useListSubjectEnrollments, getListSubjectEnrollmentsQueryKey,
  useEnrollStudent, useUnenrollStudent,
  useListStudents, getListStudentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Subject, SubjectInput } from "@workspace/api-client-react";
import {
  BookOpen, Plus, Pencil, Trash2, X, Check, Users, UserPlus, UserMinus, Loader2,
} from "lucide-react";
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

function EnrollmentModal({ subject, onClose }: { subject: Subject; onClose: () => void }) {
  const qc = useQueryClient();
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");

  const { data: enrolled = [], isLoading: enrolledLoading } = useListSubjectEnrollments(subject.id, {
    query: { queryKey: getListSubjectEnrollmentsQueryKey(subject.id), enabled: true },
  });

  const { data: allStudents = [] } = useListStudents({
    query: { queryKey: getListStudentsQueryKey() },
  });

  const enrollMutation = useEnrollStudent();
  const unenrollMutation = useUnenrollStudent();

  const enrolledIds = new Set(enrolled.map(e => e.studentId));
  const unenrolledStudents = allStudents.filter(s => !enrolledIds.has(s.id));

  const invalidateEnrollments = () =>
    qc.invalidateQueries({ queryKey: getListSubjectEnrollmentsQueryKey(subject.id) });

  const handleEnroll = async () => {
    if (!selectedStudentId) return;
    try {
      await enrollMutation.mutateAsync({ id: subject.id, data: { studentId: Number(selectedStudentId) } });
      toast.success("Student enrolled successfully");
      setSelectedStudentId("");
      invalidateEnrollments();
    } catch (err: any) {
      const msg = err?.response?.status === 409 ? "Student is already enrolled" : "Failed to enroll student";
      toast.error(msg);
    }
  };

  const handleUnenroll = async (studentId: number, name: string) => {
    try {
      await unenrollMutation.mutateAsync({ id: subject.id, studentId });
      toast.success(`${name} removed from subject`);
      invalidateEnrollments();
    } catch {
      toast.error("Failed to remove student");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl border border-border shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-border flex-shrink-0">
          <div>
            <h3 className="font-semibold text-foreground text-lg">Enrolled Students</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              {subject.name} · {subject.code}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 border-b border-border flex-shrink-0">
          <label className="block text-sm font-medium text-foreground mb-2 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            Add Student to This Subject
          </label>
          <div className="flex gap-2">
            <select
              value={selectedStudentId}
              onChange={e => setSelectedStudentId(e.target.value)}
              className="flex-1 px-3 py-2 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">-- Select a student --</option>
              {unenrolledStudents.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.rollNumber})
                </option>
              ))}
            </select>
            <button
              onClick={handleEnroll}
              disabled={!selectedStudentId || enrollMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {enrollMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              Enroll
            </button>
          </div>
          {unenrolledStudents.length === 0 && (
            <p className="text-xs text-muted-foreground mt-2">All students are already enrolled in this subject.</p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {enrolledLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading...
            </div>
          ) : enrolled.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No students enrolled yet.</p>
              <p className="text-xs mt-1">Use the form above to add students.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-3 font-medium uppercase tracking-wide">
                {enrolled.length} student{enrolled.length !== 1 ? "s" : ""} enrolled
              </p>
              {enrolled.map(e => (
                <div key={e.id} className="flex items-center justify-between bg-muted/30 rounded-xl px-4 py-3 group">
                  <div>
                    <p className="text-sm font-medium text-foreground">{e.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.rollNumber} · {e.class} – {e.section}
                    </p>
                  </div>
                  <button
                    onClick={() => handleUnenroll(e.studentId, e.name)}
                    disabled={unenrollMutation.isPending}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-destructive border border-destructive/30 rounded-lg hover:bg-destructive/10 disabled:opacity-50 transition-colors opacity-0 group-hover:opacity-100"
                    title="Remove from subject"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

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
  const [enrollSubject, setEnrollSubject] = useState<Subject | null>(null);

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
  const isAdmin = user?.role === "admin";

  const mySubjects = (subjects ?? []).filter(s =>
    isAdmin || s.teacherUserId === user?.id
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Subjects</h1>
          <p className="text-sm text-muted-foreground">{mySubjects.length} subject{mySubjects.length !== 1 ? "s" : ""}</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm); }}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add Subject
          </button>
        )}
      </div>

      {showForm && isAdmin && (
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

      {enrollSubject && (
        <EnrollmentModal subject={enrollSubject} onClose={() => setEnrollSubject(null)} />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(3)].map((_, i) => <div key={i} className="bg-card border border-border rounded-xl p-5 h-36 animate-pulse" />)
        ) : mySubjects.length === 0 ? (
          <div className="col-span-3 p-10 text-center text-muted-foreground">
            <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No subjects assigned yet.</p>
          </div>
        ) : mySubjects.map((s) => (
          <div key={s.id} className="bg-card border border-border rounded-xl p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground truncate">{s.name}</h3>
                <span className="text-xs font-mono text-muted-foreground">{s.code}</span>
              </div>
              <div className="flex gap-1 ml-2 flex-shrink-0">
                {isAdmin && (
                  <>
                    <button onClick={() => handleEdit(s)} className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors" title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteId(s.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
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
            <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
              <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", s.isCompleted ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700")}>
                {s.isCompleted ? "Completed" : "Ongoing"}
              </span>
              <button
                onClick={() => setEnrollSubject(s)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-violet-50 text-violet-700 border border-violet-200 rounded-lg hover:bg-violet-100 transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                Students
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
