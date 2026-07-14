import { Router, type IRouter } from "express";
import healthRouter from "./health";
import prescriptionRouter from "./prescription";

const router: IRouter = Router();

router.use(healthRouter);
router.use(prescriptionRouter);

export default router;
