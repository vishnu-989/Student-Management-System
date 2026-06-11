import { Router } from "express";
import { db } from "@workspace/db";
import { gradesTable, studentsTable, subjectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListGradesQueryParams,
  CreateGradeBody,
  UpdateGradeBody,
  UpdateGradeParams,
  DeleteGradeParams,
} from "@workspace/api-zod";

const router = Router();

function toGrade(g: any, studentName: string, subjectName: string) {
  return {
    ...g,
    studentName,
    subjectName,
    createdAt: g.createdAt instanceof Date ? g.createdAt.toISOString() : g.createdAt,
  };
}

router.get("/", async (req, res) => {
  const parsed = ListGradesQueryParams.safeParse(req.query);
  if (!parsed.success) { res.status(400).json({ error: "Invalid query" }); return; }
  const { studentId, subjectId } = parsed.data;
  const conditions = [];
  if (studentId) conditions.push(eq(gradesTable.studentId, studentId));
  if (subjectId) conditions.push(eq(gradesTable.subjectId, subjectId));
  const records = await db
    .select({
      id: gradesTable.id,
      studentId: gradesTable.studentId,
      subjectId: gradesTable.subjectId,
      marks: gradesTable.marks,
      maxMarks: gradesTable.maxMarks,
      examType: gradesTable.examType,
      createdAt: gradesTable.createdAt,
      studentName: studentsTable.name,
      subjectName: subjectsTable.name,
    })
    .from(gradesTable)
    .innerJoin(studentsTable, eq(gradesTable.studentId, studentsTable.id))
    .innerJoin(subjectsTable, eq(gradesTable.subjectId, subjectsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);
  res.json(records.map(r => ({
    ...r,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : r.createdAt,
  })));
});

router.post("/", async (req, res) => {
  const parsed = CreateGradeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [grade] = await db.insert(gradesTable).values(parsed.data).returning();
  const students = await db.select().from(studentsTable).where(eq(studentsTable.id, grade.studentId));
  const subjects = await db.select().from(subjectsTable).where(eq(subjectsTable.id, grade.subjectId));
  res.status(201).json(toGrade(grade, students[0]?.name ?? "", subjects[0]?.name ?? ""));
});

router.patch("/:id", async (req, res) => {
  const paramParsed = UpdateGradeParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateGradeBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid request" }); return; }
  const [updated] = await db
    .update(gradesTable)
    .set(bodyParsed.data)
    .where(eq(gradesTable.id, paramParsed.data.id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  const students = await db.select().from(studentsTable).where(eq(studentsTable.id, updated.studentId));
  const subjects = await db.select().from(subjectsTable).where(eq(subjectsTable.id, updated.subjectId));
  res.status(200).json(toGrade(updated, students[0]?.name ?? "", subjects[0]?.name ?? ""));
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteGradeParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(gradesTable).where(eq(gradesTable.id, parsed.data.id));
  res.status(204).send();
});

export default router;
