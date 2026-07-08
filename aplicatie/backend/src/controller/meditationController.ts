import { Request, Response } from "express";
import db from "../database/db";

export const saveMeditationSession = (req: Request, res: Response) => {
    const userId = (req as any).user.id;

    db.run(
        `INSERT INTO meditation_sessions (user_id) VALUES (?)`,
        [userId],
        err => {
            if (err) {
                console.error("MEDITATION INSERT ERROR:", err);
                return res.status(500).json({
                    success: false,
                    error: "Eroare la salvarea sesiunii."
                });
            }

            return res.json({ success: true });
        }
    );
};
