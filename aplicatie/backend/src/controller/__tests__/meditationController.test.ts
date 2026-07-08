import request from 'supertest';
import { createTestApp, authHeader } from '../../test-utils/testHelpers';
import meditationRoutes from '../../routes/meditationRoutes';
import jwt from 'jsonwebtoken';

jest.mock('../../database/db');
jest.mock('jsonwebtoken');

import db from '../../database/db';

const app = createTestApp(meditationRoutes, '/api/meditation');

describe('Meditation Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (jwt.verify as jest.Mock).mockReturnValue({ id: 1 });
    });

    describe('POST /api/meditation/complete', () => {
        it('ar trebui să salveze sesiunea de meditație', async () => {
            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null);
            });

            const response = await request(app)
                .post('/api/meditation/complete')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });

        it('ar trebui să returneze eroare la eșec database', async () => {
            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(new Error('DB Error'));
            });

            const response = await request(app)
                .post('/api/meditation/complete')
                .set(authHeader);

            expect(response.status).toBe(500);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBe('Eroare la salvarea sesiunii.');
        });

        it('ar trebui să returneze 401 fără token', async () => {
            (jwt.verify as jest.Mock).mockImplementationOnce(() => {
                throw new Error('invalid token');
            });

            const response = await request(app)
                .post('/api/meditation/complete');

            expect(response.status).toBe(401);
            expect(response.body.error).toBe('Autentificare necesară.');
        });
    });
});