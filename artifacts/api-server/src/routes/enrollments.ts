import { Router } from "express";
import { db } from "@workspace/db";
import { enrollmentsTable, studentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { EnrollStudentBody } from "@workspace/api-zod";

const router = Router({ mergeParams: true });

function toEnrolled(row: any) {
  return {
    id: row.id,
    studentId: row.studentId,
    subjectId: row.subjectId,
    enrolledAt: row.enrolledAt instanceof Date ? row.enrolledAt.toISOString() : row.enrolledAt,
    name: row.name,
    rollNumber: row.rollNumber,
    class: row.class,
    section: row.section,
  };
}

router.get("/", async (req, res) => {
  const subjectId = Number((req.params as any).id);
  if (!subjectId) { res.status(400).json({ error: "Invalid subject id" }); return; }

  const rows = await db
    .select({
      id: enrollmentsTable.id,
      studentId: enrollmentsTable.studentId,
      subjectId: enrollmentsTable.subjectId,
      enrolledAt: enrollmentsTable.enrolledAt,
      name: studentsTable.name,
      rollNumber: studentsTable.rollNumber,
      class: studentsTable.class,
      section: studentsTable.section,
    })
    .from(enrollmentsTable)
    .innerJoin(studentsTable, eq(enrollmentsTable.studentId, studentsTable.id))
    .where(eq(enrollmentsTable.subjectId, subjectId))
    .orderBy(studentsTable.name);

  res.json(rows.map(toEnrolled));
});

router.post("/", async (req, res) => {
  const subjectId = Number((req.params as any).id);
  if (!subjectId) { res.status(400).json({ error: "Invalid subject id" }); return; }

  const parsed = EnrollStudentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request" }); return; }

  const existing = await db.select().from(enrollmentsTable)
    .where(and(eq(enrollmentsTable.subjectId, subjectId), eq(enrollmentsTable.studentId, parsed.data.studentId)));
  if (existing.length > 0) { res.status(409).json({ error: "Student already enrolled" }); return; }

  const [enrollment] = await db.insert(enrollmentsTable)
    .values({ studentId: parsed.data.studentId, subjectId })
    .returning();

  const student = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student[0]) { res.status(404).json({ error: "Student not found" }); return; }

  res.status(201).json(toEnrolled({ ...enrollment, ...student[0] }));
});

router.delete("/:studentId", async (req, res) => {
  const subjectId = Number((req.params as any).id);
  const studentId = Number(req.params.studentId);
  if (!subjectId || !studentId) { res.status(400).json({ error: "Invalid params" }); return; }

  await db.delete(enrollmentsTable)
    .where(and(eq(enrollmentsTable.subjectId, subjectId), eq(enrollmentsTable.studentId, studentId)));

  res.status(204).send();
});

export default router;
