import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import prescriptionRouter from "./prescription.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(prescriptionRouter);

export default router;
