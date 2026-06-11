import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateUserBody, DeleteUserParams } from "@workspace/api-zod";

const router = Router();

function requireAdmin(req: any, res: any): boolean {
  if (!req.session?.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return false;
  }
  if (req.session.role !== "admin") {
    res.status(403).json({ error: "Forbidden: admin only" });
    return false;
  }
  return true;
}

router.use(async (req: any, _res, next) => {
  if (req.session?.userId && !req.session.role) {
    const users = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId));
    if (users[0]) req.session.role = users[0].role;
  }
  next();
});

router.get("/", async (req: any, res) => {
  if (!req.session?.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const users = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.role, "teacher"));
  const adminUsers = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      name: usersTable.name,
      role: usersTable.role,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .where(eq(usersTable.role, "admin"));
  const all = [...adminUsers, ...users];
  res.json(all.map(u => ({ ...u, createdAt: u.createdAt.toISOString() })));
});

router.post("/", async (req: any, res) => {
  if (!requireAdmin(req, res)) return;
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { username, password, name, role } = parsed.data;
  const [created] = await db
    .insert(usersTable)
    .values({ username, password, name, role })
    .returning();
  res.status(201).json({
    id: created.id,
    username: created.username,
    name: created.name,
    role: created.role,
    createdAt: created.createdAt.toISOString(),
  });
});

router.delete("/:id", async (req: any, res) => {
  if (!requireAdmin(req, res)) return;
  const parsed = DeleteUserParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(usersTable).where(eq(usersTable.id, parsed.data.id));
  res.status(204).send();
});

export default router;
