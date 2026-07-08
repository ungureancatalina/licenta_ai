import { Request, Response } from "express";
import db from "../database/db";

type Period = "week" | "month" | "year";

function startOfWeekMonday(date: Date) {
    const d = new Date(date);
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
    return d;
}

function startOfMonth(date: Date) {
    const d = new Date(date);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
}

function startOfYear(date: Date) {
    const d = new Date(date);
    d.setMonth(0, 1);
    d.setHours(0, 0, 0, 0);
    return d;
}

function addDays(date: Date, days: number) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

function addMonths(date: Date, months: number) {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
}

function addYears(date: Date, years: number) {
    const d = new Date(date);
    d.setFullYear(d.getFullYear() + years);
    return d;
}

function toSqliteDateTime(d: Date) {
    return d.toISOString();
}

function weeksInPeriod(start: Date, end: Date) {
    const ms = end.getTime() - start.getTime();
    const days = Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)));
    return Math.max(1, Math.ceil(days / 7));
}

function statusFor(actual: number, target: number) {
    if (target <= 0) return { status: "neutral" as const, target, actual };
    if (actual >= target) return { status: "met" as const, target, actual };
    if (actual >= Math.ceil(target * 0.8)) return { status: "almost" as const, target, actual };
    return { status: "not_met" as const, target, actual };
}

function buildMessage(overall: "met" | "almost" | "not_met") {
    if (overall === "met") return "Ți-ai respectat obiectivele! Keep it going ";
    if (overall === "almost") return "Ești foarte aproape. Încă un pas mic și ești acolo!";
    return "E în regulă să fie mai greu uneori. Începe cu un pas mic azi — Nova e cu tine.";
}

export const getAchievementsSummary = (req: Request, res: Response) => {
    const userId = (req as any).user.id;

    const period = (req.query.period as Period) || "week";
    const dateStr = (req.query.date as string) || new Date().toISOString().slice(0, 10);
    const monthStr = (req.query.month as string) || "";
    const yearStr = (req.query.year as string) || "";

    let start: Date;
    let end: Date;

    if (period === "week") {
        const base = new Date(dateStr);
        start = startOfWeekMonday(base);
        end = addDays(start, 7);
    } else if (period === "month") {
        const base = monthStr ? new Date(`${monthStr}-01`) : new Date();
        start = startOfMonth(base);
        end = addMonths(start, 1);
    } else {
        const base = yearStr ? new Date(`${yearStr}-01-01`) : new Date();
        start = startOfYear(base);
        end = addYears(start, 1);
    }

    const startISO = toSqliteDateTime(start);
    const endISO = toSqliteDateTime(end);

    db.get(
        `SELECT journals_per_week, emotional_checkins, meditation_sessions, quiz_answers_per_week
         FROM goals WHERE user_id = ?`,
        [userId],
        (errGoals, goalsRow: any) => {
            if (errGoals) {
                return res.status(500).json({ success: false, error: "Nu pot încărca goals." });
            }

            const goals = goalsRow || {
                journals_per_week: 0,
                emotional_checkins: 0,
                meditation_sessions: 0,
                quiz_answers_per_week: 0,
            };

            const qJournal = `SELECT COUNT(*) AS cnt FROM journals
                              WHERE user_id = ? AND created_at >= ? AND created_at < ?`;

            const qMedit = `SELECT COUNT(*) AS cnt FROM meditation_sessions
                            WHERE user_id = ? AND created_at >= ? AND created_at < ?`;

            const qQuizCompletedDays = `
                SELECT COUNT(*) AS cnt FROM (
                    SELECT DATE(created_at) d
                    FROM quiz_answers
                    WHERE user_id = ? AND created_at >= ? AND created_at < ?
                    GROUP BY d
                    HAVING COUNT(*) >= 5
                )
            `;

            const qActiveDays = `
                SELECT COUNT(*) AS days FROM (
                    SELECT d FROM (
                        SELECT DATE(created_at) d
                        FROM journals
                        WHERE user_id = ? AND created_at >= ? AND created_at < ?
                        UNION
                        SELECT DATE(created_at) d
                        FROM meditation_sessions
                        WHERE user_id = ? AND created_at >= ? AND created_at < ?
                        UNION
                        SELECT DATE(created_at) d
                        FROM quiz_answers
                        WHERE user_id = ? AND created_at >= ? AND created_at < ?
                    )
                    GROUP BY d
                )
            `;

            db.get(qJournal, [userId, startISO, endISO], (e1, r1: any) => {
                if (e1) return res.status(500).json({ success: false, error: "Eroare journals." });

                db.get(qMedit, [userId, startISO, endISO], (e2, r2: any) => {
                    if (e2) return res.status(500).json({ success: false, error: "Eroare meditation." });

                    db.get(qQuizCompletedDays, [userId, startISO, endISO], (e3, r3: any) => {
                        if (e3) return res.status(500).json({ success: false, error: "Eroare quiz." });

                        db.get(
                            qActiveDays,
                            [
                                userId, startISO, endISO,
                                userId, startISO, endISO,
                                userId, startISO, endISO,
                            ],
                            (e4, r4: any) => {
                                if (e4) return res.status(500).json({ success: false, error: "Eroare streak." });

                                const journalCount = Number(r1?.cnt || 0);
                                const meditationCount = Number(r2?.cnt || 0);
                                const quizCompletedCount = Number(r3?.cnt || 0);
                                const activeDays = Number(r4?.days || 0);
                                const emotionalCheckinsCount = 0;

                                const factor = period === "week" ? 1 : weeksInPeriod(start, end);

                                const targets = {
                                    journals: goals.journals_per_week * factor,
                                    meditation: goals.meditation_sessions * factor,
                                    quiz: goals.quiz_answers_per_week * factor,
                                    emotional: goals.emotional_checkins * factor,
                                };

                                const journalStatus = statusFor(journalCount, targets.journals);
                                const meditationStatus = statusFor(meditationCount, targets.meditation);
                                const quizStatus = statusFor(quizCompletedCount, targets.quiz);
                                const emotionalStatus = statusFor(emotionalCheckinsCount, targets.emotional);

                                const statuses = [
                                    journalStatus.status,
                                    meditationStatus.status,
                                    quizStatus.status,
                                    emotionalStatus.status
                                ];

                                let overall: "met" | "almost" | "not_met" = "not_met";
                                if (statuses.every(s => s === "met" || s === "neutral")) overall = "met";
                                else if (statuses.some(s => s === "met" || s === "almost")) overall = "almost";

                                return res.json({
                                    success: true,
                                    period,
                                    range: {
                                        start: start.toISOString().slice(0, 10),
                                        end: addDays(end, -1).toISOString().slice(0, 10),
                                    },
                                    streakDays: activeDays,
                                    counts: {
                                        journals: journalCount,
                                        meditation: meditationCount,
                                        quizCompleted: quizCompletedCount,
                                        emotionalCheckins: emotionalCheckinsCount,
                                    },
                                    goals: {
                                        factorWeeks: factor,
                                        targets,
                                        journalStatus,
                                        meditationStatus,
                                        quizStatus,
                                        emotionalStatus,
                                    },
                                    message: buildMessage(overall),
                                });
                            }
                        );
                    });
                });
            });
        }
    );
};
