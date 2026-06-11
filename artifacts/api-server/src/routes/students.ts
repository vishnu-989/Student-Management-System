import { Router } from "express";
import { db } from "@workspace/db";
import { studentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateStudentBody, UpdateStudentBody, UpdateStudentParams, GetStudentParams, DeleteStudentParams } from "@workspace/api-zod";

const router = Router();

function toStudent(s: any) {
  return {
    ...s,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
  };
}

router.get("/", async (_req, res) => {
  const students = await db.select().from(studentsTable).orderBy(studentsTable.createdAt);
  res.json(students.map(toStudent));
});

router.post("/", async (req, res) => {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [student] = await db.insert(studentsTable).values(parsed.data).returning();
  res.status(201).json(toStudent(student));
});

router.get("/:id", async (req, res) => {
  const parsed = GetStudentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const students = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.id));
  if (!students[0]) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toStudent(students[0]));
});

router.patch("/:id", async (req, res) => {
  const paramParsed = UpdateStudentParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateStudentBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid request" }); return; }
  const [updated] = await db
    .update(studentsTable)
    .set(bodyParsed.data)
    .where(eq(studentsTable.id, paramParsed.data.id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toStudent(updated));
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteStudentParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(studentsTable).where(eq(studentsTable.id, parsed.data.id));
  res.status(204).send();
});

export default router;
