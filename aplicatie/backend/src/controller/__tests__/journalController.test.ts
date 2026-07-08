import request from 'supertest';
import { createTestApp, authHeader, mockEmotions } from '../../test-utils/testHelpers';
import journalRoutes from '../../routes/journalRoutes';
import jwt from 'jsonwebtoken';

jest.mock('../../database/db');
jest.mock('jsonwebtoken');

import db from '../../database/db';

global.fetch = jest.fn();

const app = createTestApp(journalRoutes, '/api/journal');

describe('Journal Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (jwt.verify as jest.Mock).mockReturnValue({ id: 1 });
    });

    describe('POST /api/journal', () => {
        it('ar trebui să creeze un jurnal cu analiză AI', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => mockEmotions
            });

            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null);
            });

            const response = await request(app)
                .post('/api/journal')
                .set(authHeader)
                .send({
                    content: 'Astăzi a fost o zi minunată! Mă simt foarte fericit și recunoscător.'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.emotions).toEqual(mockEmotions);
        });

        it('ar trebui să returneze eroare pentru conținut prea scurt', async () => {
            const response = await request(app)
                .post('/api/journal')
                .set(authHeader)
                .send({
                    content: 'Scurt'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Jurnalul trebuie să aibă minim 10 caractere.');
        });

        it('ar trebui să returneze eroare pentru conținut lipsă', async () => {
            const response = await request(app)
                .post('/api/journal')
                .set(authHeader)
                .send({});

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Conținutul jurnalului este invalid.');
        });

        it('ar trebui să returneze eroare pentru conținut prea lung', async () => {
            const longContent = 'a'.repeat(8001);

            const response = await request(app)
                .post('/api/journal')
                .set(authHeader)
                .send({ content: longContent });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Jurnalul este prea lung.');
        });

        it('ar trebui să salveze jurnalul chiar dacă AI API eșuează', async () => {
            (global.fetch as jest.Mock).mockRejectedValue(new Error('AI API down'));

            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null);
            });

            const response = await request(app)
                .post('/api/journal')
                .set(authHeader)
                .send({
                    content: 'Jurnal de test cu AI offline pentru verificare completă.'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.warning).toBe('Analiza emoțiilor nu a fost disponibilă');
        });
    });

    describe('GET /api/journal', () => {
        it('ar trebui să returneze lista de jurnale', async () => {
            const mockJournals = [
                {
                    id: 1,
                    content: 'Jurnal 1',
                    created_at: '2024-01-01',
                    ai_joy: 0.8,
                    ai_sadness: 0.1,
                    ai_anger: 0.05,
                    ai_fear: 0.02,
                    ai_surprise: 0.01,
                    ai_trust: 0.01,
                    ai_neutral: 0.01
                }
            ];

            (db.all as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, mockJournals);
            });

            const response = await request(app)
                .get('/api/journal')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.journals).toEqual(mockJournals);
        });
    });

    describe('GET /api/journal/emotions/summary', () => {
        it('ar trebui să returneze sumar emoții', async () => {
            const mockStats = {
                joy: 0.7,
                sadness: 0.2,
                anger: 0.05,
                fear: 0.02,
                surprise: 0.01,
                trust: 0.01,
                neutral: 0.01
            };

            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, mockStats);
            });

            const response = await request(app)
                .get('/api/journal/emotions/summary')
                .set(authHeader)
                .query({ startDate: '2024-01-01', endDate: '2024-01-31' });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.stats).toEqual(mockStats);
        });
    });
});