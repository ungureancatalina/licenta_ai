import request from 'supertest';
import { createTestApp, authHeader, mockGoals } from '../../test-utils/testHelpers';
import profileRoutes from '../../routes/profileRoutes';
import jwt from 'jsonwebtoken';

jest.mock('../../database/db');
jest.mock('jsonwebtoken');

import db from '../../database/db';

const app = createTestApp(profileRoutes, '/api/profile');

describe('Profile Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (jwt.verify as jest.Mock).mockReturnValue({ id: 1 });
    });

    describe('GET /api/profile', () => {
        it('ar trebui să returneze obiectivele utilizatorului', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, mockGoals);
            });

            const response = await request(app)
                .get('/api/profile')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.goals).toEqual(mockGoals);
        });

        it('ar trebui să returneze valori default dacă nu există goals', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, null);
            });

            const response = await request(app)
                .get('/api/profile')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.goals).toEqual({
                journals_per_week: 0,
                emotional_checkins: 0,
                meditation_sessions: 0,
                quiz_answers_per_week: 0
            });
        });
    });

    describe('PUT /api/profile/goals', () => {
        it('ar trebui să actualizeze obiectivele', async () => {
            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null);
            });

            const response = await request(app)
                .put('/api/profile/goals')
                .set(authHeader)
                .send({
                    journals_per_week: 5,
                    emotional_checkins: 7,
                    meditation_sessions: 3,
                    quiz_answers_per_week: 6
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });

        it('ar trebui să returneze eroare pentru valori negative', async () => {
            const response = await request(app)
                .put('/api/profile/goals')
                .set(authHeader)
                .send({
                    journals_per_week: -1,
                    emotional_checkins: 7,
                    meditation_sessions: 3,
                    quiz_answers_per_week: 6
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Valorile obiectivelor sunt invalide.');
        });
    });
});