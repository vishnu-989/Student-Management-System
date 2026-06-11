import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import studentsRouter from "./students";
import subjectsRouter from "./subjects";
import attendanceRouter from "./attendance";
import gradesRouter from "./grades";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/students", studentsRouter);
router.use("/subjects", subjectsRouter);
router.use("/attendance", attendanceRouter);
router.use("/grades", gradesRouter);
router.use("/dashboard", dashboardRouter);

export default router;
