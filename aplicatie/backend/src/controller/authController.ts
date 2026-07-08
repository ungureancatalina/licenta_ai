import { Request, Response } from "express";
import db from "../database/db";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const JWT_SECRET = "supersecret";

type DBUser = {
    id: number;
    name: string;
    email: string;
    password: string;
};

export const register = async (req: Request, res: Response) => {
    const { name, email, password } = req.body;

    const hashed = await bcrypt.hash(password, 10);

    db.run(
        `INSERT INTO users (name, email, password) VALUES (?, ?, ?)`,
        [name, email, hashed],
        function (err) {
            if (err) return res.status(400).json({ error: "Email deja folosit" });

            const userId = this.lastID;

            db.run(
                `INSERT INTO goals (user_id) VALUES (?)`,
                [userId]
            );

            return res.json({ success: true });
        }
    );
};

export const login = (req: Request, res: Response) => {
    const { email, password } = req.body;

    db.get(
        `SELECT * FROM users WHERE email = ?`,
        [email],
        async (err, row) => {
            const user = row as DBUser | undefined;

            if (err || !user) {
                return res.status(400).json({ error: "Email invalid" });
            }

            const match = await bcrypt.compare(password, user.password);
            if (!match) {
                return res.status(400).json({ error: "Parolă greșită" });
            }

            const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "1d" });

            return res.json({ success: true, token });
        }
    );
};