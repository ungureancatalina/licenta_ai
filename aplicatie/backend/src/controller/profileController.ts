import { Request, Response } from "express";
import db from "../database/db";

export const getProfileGoals = (req: Request, res: Response) => {
    const userId = (req as any).user.id;

    db.get(
        `SELECT 
            journals_per_week,
            emotional_checkins,
            meditation_sessions,
            quiz_answers_per_week
         FROM goals
         WHERE user_id = ?`,
        [userId],
        (err, row) => {
            if (err) {
                return res.status(500).json({ success: false });
            }

            if (!row) {
                return res.json({
                    success: true,
                    goals: {
                        journals_per_week: 0,
                        emotional_checkins: 0,
                        meditation_sessions: 0,
                        quiz_answers_per_week: 0
                    }
                });
            }

            return res.json({ success: true, goals: row });
        }
    );
};
export const updateProfileGoals = (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const {
        journals_per_week,
        emotional_checkins,
        meditation_sessions,
        quiz_answers_per_week
    } = req.body;

    const values = [
        journals_per_week,
        emotional_checkins,
        meditation_sessions,
        quiz_answers_per_week
    ];

    if (
        values.some(
            v =>
                typeof v !== "number" ||
                Number.isNaN(v) ||
                v < 0 ||
                v > 50
        )
    ) {
        return res.status(400).json({
            success: false,
            error: "Valorile obiectivelor sunt invalide."
        });
    }

    db.run(
        `
            INSERT INTO goals (
                user_id,
                journals_per_week,
                emotional_checkins,
                meditation_sessions,
                quiz_answers_per_week
            )
            VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET
                journals_per_week = excluded.journals_per_week,
                                            emotional_checkins = excluded.emotional_checkins,
                                            meditation_sessions = excluded.meditation_sessions,
                                            quiz_answers_per_week = excluded.quiz_answers_per_week,
                                            updated_at = CURRENT_TIMESTAMP
        `,
        [
            userId,
            journals_per_week,
            emotional_checkins,
            meditation_sessions,
            quiz_answers_per_week
        ],
        (err) => {
            if (err) {
                return res.status(500).json({ success: false });
            }

            return res.json({ success: true });
        }
    );
};
