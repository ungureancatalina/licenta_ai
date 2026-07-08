import { Request, Response } from "express";
import db from "../database/db";

export const getNovaMessage = (_req: Request, res: Response) => {
    db.get(
        `SELECT text FROM nova_messages ORDER BY RANDOM() LIMIT 1`,
        (err, row) => {
            if (err || !row) {
                return res.json({ text: "Nova e aici cu tine" });
            }

            res.json(row);
        }
    );
};
