import request from 'supertest';
import express from 'express';
import authRoutes from '../../routes/authRoutes';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { mockUser } from '../../test-utils/testHelpers';

jest.mock('../../database/db');
jest.mock('bcrypt');
jest.mock('jsonwebtoken');

import db from '../../database/db';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Auth Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('POST /api/auth/register', () => {
        it('ar trebui să înregistreze un utilizator nou', async () => {
            (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');

            let callCount = 0;
            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                callCount++;
                if (callCount === 1) {
                    if (typeof callback === 'function') callback.call({ lastID: 1 }, null);
                } else {
                    if (typeof callback === 'function') callback.call({}, null);
                }
            });

            const response = await request(app)
                .post('/api/auth/register')
                .send({
                    name: 'Test User',
                    email: 'test@example.com',
                    password: 'password123'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
            expect(db.run).toHaveBeenCalledTimes(2);
        });

        it('ar trebui să returneze eroare pentru email duplicat', async () => {
            (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_password');
            (db.run as jest.Mock).mockImplementation((sql, params, callback) => {
                if (typeof callback === 'function') {
                    callback(new Error('UNIQUE constraint failed'));
                }
            });

            const response = await request(app)
                .post('/api/auth/register')
                .send({
                    name: 'Test User',
                    email: 'duplicate@example.com',
                    password: 'password123'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Email deja folosit');
        });
    });

    describe('POST /api/auth/login', () => {
        it('ar trebui să autentifice utilizatorul cu credențiale corecte', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, mockUser);
            });

            (bcrypt.compare as jest.Mock).mockResolvedValue(true);
            (jwt.sign as jest.Mock).mockReturnValue('mock-jwt-token');

            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test@example.com',
                    password: 'password123'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.token).toBe('mock-jwt-token');
            expect(bcrypt.compare).toHaveBeenCalledWith('password123', mockUser.password);
        });

        it('ar trebui să returneze eroare pentru email invalid', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, undefined);
            });

            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'wrong@example.com',
                    password: 'password123'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Email invalid');
        });

        it('ar trebui să returneze eroare pentru parolă greșită', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(null, mockUser);
            });

            (bcrypt.compare as jest.Mock).mockResolvedValue(false);

            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test@example.com',
                    password: 'wrong_password'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Parolă greșită');
        });

        it('ar trebui să returneze eroare la eșec database', async () => {
            (db.get as jest.Mock).mockImplementation((sql, params, callback) => {
                callback(new Error('Database error'), null);
            });

            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test@example.com',
                    password: 'password123'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Email invalid');
        });
    });
});