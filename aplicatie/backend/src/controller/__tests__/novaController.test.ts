import request from 'supertest';
import express from 'express';
import novaRoutes from '../../routes/novaRoutes';

jest.mock('../../database/db');
import db from '../../database/db';

const app = express();
app.use(express.json());
app.use('/api/nova-message', novaRoutes);

describe('Nova Controller', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /api/nova-message', () => {
        it('ar trebui să returneze un mesaj random', async () => {
            const mockMessage = { text: 'Ești minunat!' };

            (db.get as jest.Mock).mockImplementation((sql, callback) => {
                callback(null, mockMessage);
            });

            const response = await request(app).get('/api/nova-message');

            expect(response.status).toBe(200);
            expect(response.body.text).toBe('Ești minunat!');
        });

        it('ar trebui să returneze mesaj default la eroare', async () => {
            (db.get as jest.Mock).mockImplementation((sql, callback) => {
                callback(new Error('Database error'), null);
            });

            const response = await request(app).get('/api/nova-message');

            expect(response.status).toBe(200);
            expect(response.body.text).toBe('Nova e aici cu tine');
        });

        it('ar trebui să returneze mesaj default dacă nu există mesaje', async () => {
            (db.get as jest.Mock).mockImplementation((sql, callback) => {
                callback(null, null);
            });

            const response = await request(app).get('/api/nova-message');

            expect(response.status).toBe(200);
            expect(response.body.text).toBe('Nova e aici cu tine');
        });
    });
});
