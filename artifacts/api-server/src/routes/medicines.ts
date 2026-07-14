import { Router, type Request, type Response } from "express";
import { getPool } from "../lib/db.js";

const router = Router();

// GET /api/medicines
router.get("/medicines", async (req: Request, res: Response): Promise<void> => {
  try {
    const db = getPool();
    const [rows] = await db.execute("SELECT * FROM medicines ORDER BY created_at ASC");
    const medicines = (rows as Record<string, unknown>[]).map(row => ({
      id:               row["id"],
      schemaVersion:    row["schema_version"],
      name:             row["name"],
      schedule:         row["schedule"],
      timing:           typeof row["timing"] === "string" ? JSON.parse(row["timing"]) : row["timing"],
      days:             row["days"],
      daysLeft:         row["days_left"],
      instruction:      row["instruction"],
      category:         row["category"],
      bought:           Boolean(row["bought"]),
      createdAt:        row["created_at"],
      notificationIds:  row["notification_ids"]
        ? (typeof row["notification_ids"] === "string" ? JSON.parse(row["notification_ids"]) : row["notification_ids"])
        : undefined,
    }));
    res.json({ medicines });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch medicines");
    res.status(500).json({ error: "Failed to fetch medicines" });
  }
});

// POST /api/medicines  — accepts array
router.post("/medicines", async (req: Request, res: Response): Promise<void> => {
  const { medicines } = req.body as { medicines?: unknown[] };
  if (!Array.isArray(medicines) || medicines.length === 0) {
    res.status(400).json({ error: "medicines array is required" });
    return;
  }

  try {
    const db = getPool();
    for (const med of medicines as Record<string, unknown>[]) {
      await db.execute(
        `INSERT INTO medicines
          (id, schema_version, name, schedule, timing, days, days_left, instruction, category, bought, created_at, notification_ids)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          name = VALUES(name), schedule = VALUES(schedule), timing = VALUES(timing),
          days = VALUES(days), days_left = VALUES(days_left), instruction = VALUES(instruction),
          category = VALUES(category), bought = VALUES(bought), notification_ids = VALUES(notification_ids)`,
        [
          med["id"],
          med["schemaVersion"] ?? 1,
          med["name"],
          med["schedule"] ?? "",
          JSON.stringify(med["timing"] ?? []),
          med["days"] ?? 30,
          med["daysLeft"] ?? 30,
          med["instruction"] ?? "",
          med["category"] ?? "tablet",
          med["bought"] ? 1 : 0,
          med["createdAt"],
          med["notificationIds"] ? JSON.stringify(med["notificationIds"]) : null,
        ]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to insert medicines");
    res.status(500).json({ error: "Failed to save medicines" });
  }
});

// PATCH /api/medicines/:id
router.patch("/medicines/:id", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { bought, daysLeft, notificationIds } = req.body as {
    bought?: boolean;
    daysLeft?: number;
    notificationIds?: string[];
  };

  try {
    const db = getPool();
    const updates: string[] = [];
    const values: unknown[] = [];

    if (bought !== undefined)         { updates.push("bought = ?");           values.push(bought ? 1 : 0); }
    if (daysLeft !== undefined)       { updates.push("days_left = ?");        values.push(daysLeft); }
    if (notificationIds !== undefined){ updates.push("notification_ids = ?"); values.push(JSON.stringify(notificationIds)); }

    if (updates.length === 0) { res.status(400).json({ error: "Nothing to update" }); return; }

    values.push(id);
    await db.execute(`UPDATE medicines SET ${updates.join(", ")} WHERE id = ?`, values);
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to update medicine");
    res.status(500).json({ error: "Failed to update medicine" });
  }
});

// DELETE /api/medicines/:id
router.delete("/medicines/:id", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const db = getPool();
    await db.execute("DELETE FROM dose_logs WHERE medicine_id = ?", [id]);
    await db.execute("DELETE FROM medicines WHERE id = ?", [id]);
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete medicine");
    res.status(500).json({ error: "Failed to delete medicine" });
  }
});

export default router;
