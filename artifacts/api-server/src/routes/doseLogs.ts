import { Router, type Request, type Response } from "express";
import { getPool } from "../lib/db.js";

const router = Router();

// GET /api/dose-logs
router.get("/dose-logs", async (req: Request, res: Response): Promise<void> => {
  try {
    const db = getPool();
    const [rows] = await db.execute(
      "SELECT medicine_id, DATE_FORMAT(date,'%Y-%m-%d') as date, timing, taken FROM dose_logs"
    );
    const doseLogs = (rows as Record<string, unknown>[]).map(row => ({
      medicineId: row["medicine_id"],
      date:       row["date"],
      timing:     row["timing"],
      taken:      Boolean(row["taken"]),
    }));
    res.json({ doseLogs });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch dose logs");
    res.status(500).json({ error: "Failed to fetch dose logs" });
  }
});

// POST /api/dose-logs/toggle
router.post("/dose-logs/toggle", async (req: Request, res: Response): Promise<void> => {
  const { medicineId, date, timing } = req.body as {
    medicineId?: string;
    date?: string;
    timing?: string;
  };

  if (!medicineId || !date || !timing) {
    res.status(400).json({ error: "medicineId, date, and timing are required" });
    return;
  }

  try {
    const db = getPool();
    // Upsert — if row exists toggle taken, otherwise insert as taken=true
    await db.execute(
      `INSERT INTO dose_logs (medicine_id, date, timing, taken)
       VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE taken = NOT taken`,
      [medicineId, date, timing]
    );

    const [[row]] = await db.execute(
      "SELECT taken FROM dose_logs WHERE medicine_id = ? AND date = ? AND timing = ?",
      [medicineId, date, timing]
    ) as [Record<string, unknown>[], unknown];

    res.json({ taken: Boolean((row as Record<string, unknown>)["taken"]) });
  } catch (err) {
    req.log.error({ err }, "Failed to toggle dose log");
    res.status(500).json({ error: "Failed to toggle dose" });
  }
});

export default router;
