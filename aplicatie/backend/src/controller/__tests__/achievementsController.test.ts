import request from 'supertest';
import { createTestApp, authHeader, mockGoals } from '../../test-utils/testHelpers';
import achievementsRoutes from '../../routes/achievementsRoutes';
import jwt from 'jsonwebtoken';

jest.mock('../../database/db');
jest.mock('jsonwebtoken');

import db from '../../database/db';

const app = createTestApp(achievementsRoutes, '/api/achievements');

describe('Achievements Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (jwt.verify as jest.Mock).mockReturnValue({ id: 1 });
    });

    describe('GET /api/achievements/summary', () => {
        it('ar trebui să returneze sumar achievements pentru săptămână', async () => {
            (db.get as jest.Mock).mockImplementationOnce((sql, params, callback) => {
                callback(null, mockGoals);
            });

            (db.get as jest.Mock).mockImplementationOnce((sql, params, callback) => {
                callback(null, { cnt: 3 });
            });

            (db.get as jest.Mock).mockImplementationOnce((sql, params, callback) => {
                callback(null, { cnt: 2 });
            });

            (db.get as jest.Mock).mockImplementationOnce((sql, params, callback) => {
                callback(null, { cnt: 4 });
            });

            (db.get as jest.Mock).mockImplementationOnce((sql, params, callback) => {
                callback(null, { days: 5 });
            });

            const response = await request(app)
                .get('/api/achievements/summary')
                .set(authHeader)
                .query({ period: 'week' });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.period).toBe('week');
            expect(response.body.streakDays).toBe(5);
            expect(response.body.counts).toBeDefined();
            expect(response.body.goals).toBeDefined();
            expect(response.body.message).toBeDefined();
        });

        it('ar trebui să returneze sumar pentru lună', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                if (sql.includes('FROM goals')) {
                    callback(null, mockGoals);
                } else if (sql.includes('journals')) {
                    callback(null, { cnt: 12 });
                } else if (sql.includes('meditation')) {
                    callback(null, { cnt: 8 });
                } else if (sql.includes('quiz_answers')) {
                    callback(null, { cnt: 16 });
                } else {
                    callback(null, { days: 20 });
                }
            });

            const response = await request(app)
                .get('/api/achievements/summary')
                .set(authHeader)
                .query({ period: 'month', month: '2024-01' });

            expect(response.status).toBe(200);
            expect(response.body.period).toBe('month');
        });

        it('ar trebui să returneze sumar pentru an', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                if (sql.includes('FROM goals')) {
                    callback(null, mockGoals);
                } else if (sql.includes('journals')) {
                    callback(null, { cnt: 150 });
                } else if (sql.includes('meditation')) {
                    callback(null, { cnt: 100 });
                } else if (sql.includes('quiz_answers')) {
                    callback(null, { cnt: 200 });
                } else {
                    callback(null, { days: 300 });
                }
            });

            const response = await request(app)
                .get('/api/achievements/summary')
                .set(authHeader)
                .query({ period: 'year', year: '2024' });

            expect(response.status).toBe(200);
            expect(response.body.period).toBe('year');
        });

        it('ar trebui să returneze eroare la eșec încărcare goals', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(new Error('Database error'), null);
            });

            const response = await request(app)
                .get('/api/achievements/summary')
                .set(authHeader);

            expect(response.status).toBe(500);
            expect(response.body.error).toBe('Nu pot încărca goals.');
        });
    });
});