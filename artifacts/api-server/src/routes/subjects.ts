import { Router } from "express";
import { db } from "@workspace/db";
import { subjectsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateSubjectBody, UpdateSubjectBody, UpdateSubjectParams, GetSubjectParams, DeleteSubjectParams } from "@workspace/api-zod";
import enrollmentsRouter from "./enrollments";

const router = Router();

function toSubject(s: any) {
  return {
    ...s,
    teacherUserId: s.teacherUserId ?? null,
    createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : s.createdAt,
  };
}

router.use("/:id/enrollments", enrollmentsRouter);

router.get("/", async (_req, res) => {
  const subjects = await db.select().from(subjectsTable).orderBy(subjectsTable.createdAt);
  res.json(subjects.map(toSubject));
});

router.post("/", async (req, res) => {
  const parsed = CreateSubjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const [subject] = await db.insert(subjectsTable).values(parsed.data).returning();
  res.status(201).json(toSubject(subject));
});

router.get("/:id", async (req, res) => {
  const parsed = GetSubjectParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const subjects = await db.select().from(subjectsTable).where(eq(subjectsTable.id, parsed.data.id));
  if (!subjects[0]) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toSubject(subjects[0]));
});

router.patch("/:id", async (req, res) => {
  const paramParsed = UpdateSubjectParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateSubjectBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid request" }); return; }
  const [updated] = await db
    .update(subjectsTable)
    .set(bodyParsed.data)
    .where(eq(subjectsTable.id, paramParsed.data.id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(toSubject(updated));
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteSubjectParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(subjectsTable).where(eq(subjectsTable.id, parsed.data.id));
  res.status(204).send();
});

export default router;
