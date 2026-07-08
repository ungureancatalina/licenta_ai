import { Request, Response } from "express";
import db from "../database/db";
import { spawn } from "child_process";
import path from "path";

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function predictEmotions(
    text: string,
    maxRetries: number = 3,
    timeoutMs: number = 5000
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
                signal: AbortSignal.timeout(timeoutMs)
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
            const waitTime = Math.pow(2, attempt) * 1000;
            await sleep(waitTime);
        }
    }

    throw lastError || new Error("Unknown error in predictEmotions");
}

export const saveQuizAnswers = async (req: Request, res: Response) => {
    const userId = (req as any).user.id;
    const { answers } = req.body;

    if (!Array.isArray(answers) || answers.length === 0) {
        return res.status(400).json({
            success: false,
            error: "Răspunsurile sunt invalide."
        });
    }

    try {
        const insertPromises = answers.map((ans: any) => {
            return new Promise((resolve, reject) => {
                db.run(
                    `INSERT INTO quiz_answers (user_id, question_id, answer) VALUES (?, ?, ?)`,
                    [userId, ans.question_id, ans.answer],
                    (err) => {
                        if (err) reject(err);
                        else resolve(true);
                    }
                );
            });
        });

        await Promise.all(insertPromises);

        const emotionPromises = answers.map((ans: any) => predictEmotions(ans.answer));
        const emotionResults = await Promise.all(emotionPromises);

        const avgEmotions = {
            sadness: 0,
            joy: 0,
            anger: 0,
            fear: 0,
            surprise: 0,
            trust: 0,
            neutral: 0
        };

        emotionResults.forEach((emotions) => {
            Object.keys(avgEmotions).forEach((key) => {
                avgEmotions[key as keyof typeof avgEmotions] += emotions[key] || 0;
            });
        });

        const numAnswers = emotionResults.length;
        Object.keys(avgEmotions).forEach((key) => {
            avgEmotions[key as keyof typeof avgEmotions] /= numAnswers;
        });

        await new Promise<void>((resolve, reject) => {
            db.run(
                `INSERT INTO quiz_average_emotions 
                 (user_id, ai_sadness, ai_joy, ai_anger, ai_fear, ai_surprise, ai_trust, ai_neutral)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    userId,
                    avgEmotions.sadness,
                    avgEmotions.joy,
                    avgEmotions.anger,
                    avgEmotions.fear,
                    avgEmotions.surprise,
                    avgEmotions.trust,
                    avgEmotions.neutral
                ],
                (err) => {
                    if (err) {
                        console.error("Error saving quiz emotions:", err);
                        reject(err);
                    } else {
                        resolve();
                    }
                }
            );
        });

        return res.json({
            success: true,
            emotions: avgEmotions,
            message: "Răspunsurile au fost salvate cu succes."
        });

    } catch (error) {
        console.error("Quiz save error:", error);

        db.run(
            `INSERT INTO quiz_average_emotions 
             (user_id, ai_sadness, ai_joy, ai_anger, ai_fear, ai_surprise, ai_trust, ai_neutral)
             VALUES (?, 0, 0, 0, 0, 0, 0, 0)`,
            [userId],
            (err) => {
                if (err) {
                    console.error("Error saving fallback quiz emotions:", err);
                }
            }
        );

        return res.status(500).json({
            success: false,
            error: "Eroare la salvarea răspunsurilor."
        });
    }
};

export const getQuizEmotionsSummary = (req: Request, res: Response) => {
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
        FROM quiz_average_emotions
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
            console.error("Error fetching quiz emotions:", err);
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

export const getQuizQuestions = (req: Request, res: Response) => {
    db.all(
        `SELECT id, question FROM quiz_questions ORDER BY id`,
        [],
        (err, rows) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    error: "Nu pot încărca întrebările."
                });
            }

            return res.json({
                success: true,
                questions: rows
            });
        }
    );
};

export const getQuizHistory = (req: Request, res: Response) => {
    const userId = (req as any).user.id;

    const query = `
        SELECT qa.id, qa.answer, qa.created_at, qq.question
        FROM quiz_answers qa
                 JOIN quiz_questions qq ON qa.question_id = qq.id
        WHERE qa.user_id = ?
        ORDER BY qa.created_at DESC
    `;

    db.all(query, [userId], (err, rows) => {
        if (err) {
            return res.status(500).json({
                success: false,
                error: "Nu pot încărca istoricul quiz-ului."
            });
        }
        return res.json({
            success: true,
            history: rows
        });
    });
};

export const getAllQuizEmotions = (req: Request, res: Response) => {
    const userId = (req as any).user.id;

    const query = `
        SELECT 
            id,
            created_at,
            ai_joy,
            ai_sadness,
            ai_anger,
            ai_fear,
            ai_surprise,
            ai_trust,
            ai_neutral
        FROM quiz_average_emotions
        WHERE user_id = ?
        ORDER BY created_at DESC
    `;

    db.all(query, [userId], (err, rows) => {
        if (err) {
            console.error('Error fetching all quiz emotions:', err);
            return res.status(500).json({
                success: false,
                error: 'Eroare server'
            });
        }

        return res.json({
            success: true,
            quizzes: rows || []
        });
    });
};
