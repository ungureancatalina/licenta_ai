import request from 'supertest';
import { createTestApp, authHeader, mockEmotions } from '../../test-utils/testHelpers';
import quizRoutes from '../../routes/quizRoutes';
import jwt from 'jsonwebtoken';

jest.mock('../../database/db');
jest.mock('jsonwebtoken');

import db from '../../database/db';

global.fetch = jest.fn();

const app = createTestApp(quizRoutes, '/api/quiz');

describe('Quiz Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (jwt.verify as jest.Mock).mockReturnValue({ id: 1 });
    });

    describe('GET /api/quiz/questions', () => {
        it('ar trebui să returneze lista de întrebări', async () => {
            const mockQuestions = [
                { id: 1, question: 'Cum te simți astăzi?' },
                { id: 2, question: 'Ce te-a făcut fericit?' }
            ];

            (db.all as jest.Mock).mockImplementation((sql, params, callback) => {
                if (typeof params === 'function') {
                    params(null, mockQuestions);
                } else {
                    callback(null, mockQuestions);
                }
            });

            const response = await request(app)
                .get('/api/quiz/questions')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.questions).toEqual(mockQuestions);
        });

        it('ar trebui să returneze eroare la eșec database', async () => {
            (db.all as jest.Mock).mockImplementation((sql, params, callback) => {
                if (typeof params === 'function') {
                    params(new Error('Database error'), null);
                } else {
                    callback(new Error('Database error'), null);
                }
            });

            const response = await request(app)
                .get('/api/quiz/questions')
                .set(authHeader);

            expect(response.status).toBe(500);
            expect(response.body.error).toBe('Nu pot încărca întrebările.');
        });
    });

    describe('POST /api/quiz', () => {
        it('ar trebui să salveze răspunsurile cu analiză AI', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                ok: true,
                json: async () => mockEmotions
            });

            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                if(callback) callback(null);
            });

            const answers = [
                { question_id: 1, answer: 'Mă simt foarte bine astăzi' },
                { question_id: 2, answer: 'Am petrecut timp cu familia' }
            ];

            const response = await request(app)
                .post('/api/quiz')
                .set(authHeader)
                .send({ answers });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.emotions).toBeDefined();
            expect(db.run).toHaveBeenCalled();
        });

        it('ar trebui să returneze eroare pentru răspunsuri invalide', async () => {
            const response = await request(app)
                .post('/api/quiz')
                .set(authHeader)
                .send({ answers: [] });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Răspunsurile sunt invalide.');
        });

        it('ar trebui să salveze chiar dacă AI eșuează', async () => {
            (global.fetch as jest.Mock).mockRejectedValue(new Error('AI down'));

            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                if(callback) callback(null);
            });

            const answers = [
                { question_id: 1, answer: 'Răspuns test' }
            ];

            const response = await request(app)
                .post('/api/quiz')
                .set(authHeader)
                .send({ answers });

            expect(response.status).toBe(500);
        });
    });

    describe('GET /api/quiz/history', () => {
        it('ar trebui să returneze istoricul quiz-ului', async () => {
            const mockHistory = [
                {
                    id: 1,
                    answer: 'Răspuns 1',
                    created_at: '2024-01-01',
                    question: 'Întrebare 1'
                }
            ];

            (db.all as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, mockHistory);
            });

            const response = await request(app)
                .get('/api/quiz/history')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.history).toEqual(mockHistory);
        });
    });

    describe('GET /api/quiz/emotions/summary', () => {
        it('ar trebui să returneze sumar emoții quiz', async () => {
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
                .get('/api/quiz/emotions/summary')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.stats).toEqual(mockStats);
        });
    });

    describe('GET /api/quiz/all-emotions', () => {
        it('ar trebui să returneze toate emoțiile quiz', async () => {
            const mockQuizzes = [
                {
                    id: 1,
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
                callback(null, mockQuizzes);
            });

            const response = await request(app)
                .get('/api/quiz/all-emotions')
                .set(authHeader);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.quizzes).toEqual(mockQuizzes);
        });
    });
});