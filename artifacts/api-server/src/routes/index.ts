import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import prescriptionRouter from "./prescription.js";
import medicinesRouter from "./medicines.js";
import doseLogsRouter from "./doseLogs.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(prescriptionRouter);
router.use(medicinesRouter);
router.use(doseLogsRouter);

export default router;
