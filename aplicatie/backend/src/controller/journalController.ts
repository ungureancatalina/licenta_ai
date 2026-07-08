import { Request, Response } from "express";
import db from "../database/db";
import { spawn } from "child_process";
import path from "path";

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function predictEmotions(
    text: string,
    maxRetries: number = 3
): Promise<Record<string, number>> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            const response = await fetch("http://127.0.0.1:5000/predict", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ text: text }),
                signal: AbortSignal.timeout(10000)
            });
            if (!response.ok) {
                throw new Error(`AI API error: ${response.status}`);
            }
            const data = await response.json();
            return data;
        } catch (error: any) {
            lastError = error;

            if (attempt === maxRetries - 1) {
                throw lastError;
            }

            const waitTime = Math.pow(2, attempt) * 2000;
            await sleep(waitTime);
        }
    }

    throw lastError || new Error("Unknown error in predictEmotions");
}

export const createJournalEntry = async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const { content } = req.body;

    if (!content || typeof content !== "string") {
        return res.status(400).json({
            success: false,
            error: "Conținutul jurnalului este invalid."
        });
    }

    if (content.trim().length < 10) {
        return res.status(400).json({
            success: false,
            error: "Jurnalul trebuie să aibă minim 10 caractere."
        });
    }

    if (content.length > 8000) {
        return res.status(400).json({
            success: false,
            error: "Jurnalul este prea lung."
        });
    }

    try {
        const emotions = await predictEmotions(content);

        db.run(
            `INSERT INTO journals (user_id, content, ai_sadness, ai_joy, ai_anger, ai_fear, ai_surprise, ai_trust, ai_neutral)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                userId,
                content,
                emotions.sadness || 0,
                emotions.joy || 0,
                emotions.anger || 0,
                emotions.fear || 0,
                emotions.surprise || 0,
                emotions.trust || 0,
                emotions.neutral || 0
            ],
            (err) => {
                if (err) {
                    console.error("Database error:", err);
                    return res.status(500).json({
                        success: false,
                        error: "Eroare la salvarea jurnalului."
                    });
                }

                return res.json({
                    success: true,
                    emotions: emotions
                });
            }
        );
    } catch (error) {
        console.error("Emotion prediction error:", error);

        db.run(
            `INSERT INTO journals (user_id, content, ai_sadness, ai_joy, ai_anger, ai_fear, ai_surprise, ai_trust, ai_neutral)
             VALUES (?, ?, 0, 0, 0, 0, 0, 0, 0)`,
            [userId, content],
            (err) => {
                if (err) {
                    return res.status(500).json({
                        success: false,
                        error: "Eroare la salvarea jurnalului."
                    });
                }

                return res.json({
                    success: true,
                    emotions: null,
                    warning: "Analiza emoțiilor nu a fost disponibilă"
                });
            }
        );
    }
};

export const getJournals = (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    db.all(
        `SELECT id, content, created_at, 
                ai_joy, ai_sadness, ai_anger, ai_fear, ai_surprise, ai_trust, ai_neutral
         FROM journals 
         WHERE user_id = ? 
         ORDER BY created_at DESC`,
        [userId],
        (err, rows) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: "Nu pot încărca istoricul."
                });
            }

            return res.json({
                success: true,
                journals: rows
            });
        }
    );
};

export const getEmotionsSummary = (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const { startDate, endDate } = req.query;

    let query = `
        SELECT 
            AVG(ai_joy) as joy,
            AVG(ai_sadness) as sadness,
            AVG(ai_anger) as anger,
            AVG(ai_fear) as fear,
            AVG(ai_surprise) as surprise,
            AVG(ai_trust) as trust,
            AVG(ai_neutral) as neutral
        FROM journals
        WHERE user_id = ?
    `;

    const params: any[] = [userId];

    if (startDate) {
        query += ` AND DATE(created_at) >= ?`;
        params.push(startDate);
    }

    if (endDate) {
        query += ` AND DATE(created_at) <= ?`;
        params.push(endDate);
    }

    db.get(query, params, (err, row: any) => {
        if (err) {
            console.error("Error fetching emotions:", err);
            return res.status(500).json({ success: false, error: "Eroare server" });
        }

        if (!row || row.joy === null) {
            return res.json({
                success: true,
                stats: {
                    joy: 0, sadness: 0, anger: 0, fear: 0,
                    surprise: 0, trust: 0, neutral: 0
                }
            });
        }

        return res.json({
            success: true,
            stats: row
        });
    });
};

export const getAvailableDates = (req: Request, res: Response) => {
    const userId = (req as any).user.id;

    const query = `
        SELECT DISTINCT DATE(created_at) as date
        FROM (
            SELECT created_at FROM journals WHERE user_id = ?
            UNION
            SELECT created_at FROM quiz_average_emotions WHERE user_id = ?
        )
        ORDER BY date DESC
    `;

    db.all(query, [userId, userId], (err, rows: any[]) => {
        if (err) {
            console.error("Error fetching dates:", err);
            return res.status(500).json({ success: false, error: "Eroare server" });
        }

        const dates = rows.map(row => row.date);
        return res.json({ success: true, dates });
    });
};
