import { Router } from "express";
import { db } from "@workspace/db";
import { attendanceTable, studentsTable, subjectsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  ListAttendanceQueryParams,
  MarkAttendanceBody,
  UpdateAttendanceBody,
  UpdateAttendanceParams,
  GetAttendanceSummaryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/summary/:studentId", async (req, res) => {
  const parsed = GetAttendanceSummaryParams.safeParse({ studentId: Number(req.params.studentId) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid studentId" }); return; }
  const { studentId } = parsed.data;
  const students = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  if (!students[0]) { res.status(404).json({ error: "Student not found" }); return; }
  const student = students[0];
  const records = await db
    .select({
      id: attendanceTable.id,
      status: attendanceTable.status,
      subjectId: attendanceTable.subjectId,
      subjectName: subjectsTable.name,
    })
    .from(attendanceTable)
    .innerJoin(subjectsTable, eq(attendanceTable.subjectId, subjectsTable.id))
    .where(eq(attendanceTable.studentId, studentId));
  const total = records.length;
  const present = records.filter(r => r.status === "present").length;
  const absent = records.filter(r => r.status === "absent").length;
  const late = records.filter(r => r.status === "late").length;
  const subjectMap: Record<number, { subjectId: number; subjectName: string; total: number; present: number; absent: number; late: number }> = {};
  for (const r of records) {
    if (!subjectMap[r.subjectId]) {
      subjectMap[r.subjectId] = { subjectId: r.subjectId, subjectName: r.subjectName, total: 0, present: 0, absent: 0, late: 0 };
    }
    subjectMap[r.subjectId].total++;
    if (r.status === "present") subjectMap[r.subjectId].present++;
    else if (r.status === "absent") subjectMap[r.subjectId].absent++;
    else if (r.status === "late") subjectMap[r.subjectId].late++;
  }
  const bySubject = Object.values(subjectMap).map(s => ({
    ...s,
    percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
  }));
  res.json({
    studentId,
    studentName: student.name,
    totalClasses: total,
    present,
    absent,
    late,
    percentage: total > 0 ? Math.round((present / total) * 100) : 0,
    bySubject,
  });
});

router.get("/", async (req, res) => {
  const parsed = ListAttendanceQueryParams.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { studentId, subjectId, date } = parsed.data;
  const conditions = [];
  if (studentId) conditions.push(eq(attendanceTable.studentId, studentId));
  if (subjectId) conditions.push(eq(attendanceTable.subjectId, subjectId));
  if (date) conditions.push(eq(attendanceTable.date, date));
  const records = await db
    .select({
      id: attendanceTable.id,
      studentId: attendanceTable.studentId,
      subjectId: attendanceTable.subjectId,
      date: attendanceTable.date,
      status: attendanceTable.status,
      studentName: studentsTable.name,
      subjectName: subjectsTable.name,
    })
    .from(attendanceTable)
    .innerJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .innerJoin(subjectsTable, eq(attendanceTable.subjectId, subjectsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);
  res.json(records);
});

router.post("/", async (req, res) => {
  const parsed = MarkAttendanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { studentId, subjectId, date, status } = parsed.data;
  const existing = await db
    .select()
    .from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.subjectId, subjectId), eq(attendanceTable.date, date)));
  let record: any;
  if (existing[0]) {
    const [updated] = await db
      .update(attendanceTable)
      .set({ status })
      .where(eq(attendanceTable.id, existing[0].id))
      .returning();
    record = updated;
  } else {
    const [created] = await db.insert(attendanceTable).values(parsed.data).returning();
    record = created;
  }
  const students = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  const subjects = await db.select().from(subjectsTable).where(eq(subjectsTable.id, subjectId));
  res.status(201).json({
    ...record,
    studentName: students[0]?.name ?? "",
    subjectName: subjects[0]?.name ?? "",
  });
});

router.patch("/:id", async (req, res) => {
  const paramParsed = UpdateAttendanceParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateAttendanceBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid request" }); return; }
  const [updated] = await db
    .update(attendanceTable)
    .set(bodyParsed.data)
    .where(eq(attendanceTable.id, paramParsed.data.id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  const students = await db.select().from(studentsTable).where(eq(studentsTable.id, updated.studentId));
  const subjects = await db.select().from(subjectsTable).where(eq(subjectsTable.id, updated.subjectId));
  res.json({
    ...updated,
    studentName: students[0]?.name ?? "",
    subjectName: subjects[0]?.name ?? "",
  });
});

export default router;
