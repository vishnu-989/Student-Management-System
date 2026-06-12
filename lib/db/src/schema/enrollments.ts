import { pgTable, serial, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { studentsTable } from "./students";
import { subjectsTable } from "./subjects";

export const enrollmentsTable = pgTable("enrollments", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => studentsTable.id, { onDelete: "cascade" }),
  subjectId: integer("subject_id").notNull().references(() => subjectsTable.id, { onDelete: "cascade" }),
  enrolledAt: timestamp("enrolled_at").defaultNow().notNull(),
}, (t) => [unique().on(t.studentId, t.subjectId)]);

export type Enrollment = typeof enrollmentsTable.$inferSelect;
