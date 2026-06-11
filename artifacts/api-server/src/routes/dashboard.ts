import { Router } from "express";
import { db } from "@workspace/db";
import { studentsTable, subjectsTable, attendanceTable, gradesTable } from "@workspace/db";
import { eq, sql, count, avg } from "drizzle-orm";

const router = Router();

router.get("/summary", async (_req, res) => {
  const [studentCount] = await db.select({ total: count() }).from(studentsTable);
  const [activeCount] = await db.select({ total: count() }).from(studentsTable).where(eq(studentsTable.status, "active"));
  const [subjectCount] = await db.select({ total: count() }).from(subjectsTable);
  const [completedCount] = await db.select({ total: count() }).from(subjectsTable).where(eq(subjectsTable.isCompleted, true));
  const [attendanceStats] = await db.select({
    total: count(),
    present: sql<number>`count(*) filter (where status = 'present')`,
  }).from(attendanceTable);
  const [gradeStats] = await db.select({
    avgMarks: avg(gradesTable.marks),
    maxMarks: avg(gradesTable.maxMarks),
  }).from(gradesTable);
  const today = new Date().toISOString().split("T")[0];
  const [todayCount] = await db.select({ total: count() }).from(attendanceTable).where(eq(attendanceTable.date, today));
  const totalAttendance = Number(attendanceStats.total) || 0;
  const presentAttendance = Number(attendanceStats.present) || 0;
  const avgAttendance = totalAttendance > 0 ? Math.round((presentAttendance / totalAttendance) * 100) : 0;
  const avgMarks = Number(gradeStats.avgMarks) || 0;
  const avgMaxMarks = Number(gradeStats.maxMarks) || 100;
  const avgGrade = avgMaxMarks > 0 ? Math.round((avgMarks / avgMaxMarks) * 100) : 0;
  res.json({
    totalStudents: Number(studentCount.total),
    activeStudents: Number(activeCount.total),
    totalSubjects: Number(subjectCount.total),
    completedSubjects: Number(completedCount.total),
    averageAttendance: avgAttendance,
    averageGrade: avgGrade,
    todayAttendance: Number(todayCount.total),
  });
});

router.get("/activity", async (_req, res) => {
  const recentAttendance = await db
    .select({
      id: attendanceTable.id,
      status: attendanceTable.status,
      date: attendanceTable.date,
      studentName: studentsTable.name,
      subjectName: subjectsTable.name,
    })
    .from(attendanceTable)
    .innerJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .innerJoin(subjectsTable, eq(attendanceTable.subjectId, subjectsTable.id))
    .orderBy(sql`${attendanceTable.createdAt} desc`)
    .limit(5);
  const recentGrades = await db
    .select({
      id: gradesTable.id,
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
    .orderBy(sql`${gradesTable.createdAt} desc`)
    .limit(5);
  const activities = [
    ...recentAttendance.map(a => ({
      id: a.id,
      type: "attendance" as const,
      message: `${a.studentName} marked ${a.status} for ${a.subjectName} on ${a.date}`,
      timestamp: a.date,
    })),
    ...recentGrades.map(g => ({
      id: g.id + 10000,
      type: "grade" as const,
      message: `${g.studentName} scored ${g.marks}/${g.maxMarks} in ${g.subjectName} (${g.examType})`,
      timestamp: g.createdAt instanceof Date ? g.createdAt.toISOString() : g.createdAt,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10);
  res.json(activities);
});

router.get("/top-students", async (_req, res) => {
  const allStudents = await db.select().from(studentsTable).where(eq(studentsTable.status, "active")).limit(10);
  const result = [];
  for (const s of allStudents) {
    const [attStats] = await db.select({
      total: count(),
      present: sql<number>`count(*) filter (where status = 'present')`,
    }).from(attendanceTable).where(eq(attendanceTable.studentId, s.id));
    const [grStats] = await db.select({
      avg: avg(gradesTable.marks),
      avgMax: avg(gradesTable.maxMarks),
    }).from(gradesTable).where(eq(gradesTable.studentId, s.id));
    const total = Number(attStats.total) || 0;
    const present = Number(attStats.present) || 0;
    const attPct = total > 0 ? Math.round((present / total) * 100) : 0;
    const avgM = Number(grStats.avg) || 0;
    const avgMx = Number(grStats.avgMax) || 100;
    const avgGrade = avgMx > 0 ? Math.round((avgM / avgMx) * 100) : 0;
    result.push({
      studentId: s.id,
      name: s.name,
      rollNumber: s.rollNumber,
      class: s.class,
      averageGrade: avgGrade,
      attendancePercentage: attPct,
    });
  }
  result.sort((a, b) => b.averageGrade - a.averageGrade);
  res.json(result.slice(0, 5));
});

router.get("/subject-stats", async (_req, res) => {
  const subjects = await db.select().from(subjectsTable);
  const result = [];
  for (const sub of subjects) {
    const grades = await db.select().from(gradesTable).where(eq(gradesTable.subjectId, sub.id));
    const totalStudents = new Set(grades.map(g => g.studentId)).size;
    const avgM = grades.length > 0 ? grades.reduce((a, g) => a + g.marks, 0) / grades.length : 0;
    const passCount = grades.filter(g => (g.marks / g.maxMarks) >= 0.4).length;
    result.push({
      subjectId: sub.id,
      subjectName: sub.name,
      averageMarks: Math.round(avgM * 10) / 10,
      passCount,
      failCount: grades.length - passCount,
      totalStudents,
      isCompleted: sub.isCompleted,
    });
  }
  res.json(result);
});

export default router;
