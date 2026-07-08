import express from 'express';
import jwt from 'jsonwebtoken';

export function createTestApp(routes: any, routePath: string, needsAuth = true) {
    const app = express();
    app.use(express.json());

    if (needsAuth) {
        (jwt.verify as jest.Mock).mockReturnValue({ id: 1 });
        const { requireAuth } = require('../middleware/authMiddleware');
        app.use(requireAuth);
    }

    app.use(routePath, routes);
    return app;
}

export const authHeader = { Authorization: 'Bearer valid-token' };

export const mockUser = {
    id: 1,
    name: 'Test User',
    email: 'test@example.com',
    password: 'hashed_password'
};

export const mockGoals = {
    journals_per_week: 3,
    emotional_checkins: 5,
    meditation_sessions: 2,
    quiz_answers_per_week: 4
};

export const mockEmotions = {
    joy: 0.8,
    sadness: 0.1,
    anger: 0.05,
    fear: 0.02,
    surprise: 0.01,
    trust: 0.01,
    neutral: 0.01
};
