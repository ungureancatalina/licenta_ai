import { Request, Response, NextFunction } from 'express';
import { requireAuth } from '../authMiddleware';
import jwt from 'jsonwebtoken';

jest.mock('jsonwebtoken');

describe('Auth Middleware', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let nextFunction: NextFunction;

    beforeEach(() => {
        mockRequest = {
            headers: {}
        };
        mockResponse = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        nextFunction = jest.fn();
        jest.clearAllMocks();
    });

    it('ar trebui să permită accesul cu token valid', () => {
        mockRequest.headers = {
            authorization: 'Bearer valid-token'
        };

        (jwt.verify as jest.Mock).mockReturnValue({ id: 1 });

        requireAuth(
            mockRequest as Request,
            mockResponse as Response,
            nextFunction
        );

        expect(nextFunction).toHaveBeenCalled();
        expect((mockRequest as any).user).toEqual({ id: 1 });
        expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('ar trebui să returneze 401 fără header authorization', () => {
        requireAuth(
            mockRequest as Request,
            mockResponse as Response,
            nextFunction
        );

        expect(mockResponse.status).toHaveBeenCalledWith(401);
        expect(mockResponse.json).toHaveBeenCalledWith({
            success: false,
            error: 'Autentificare necesară.'
        });
        expect(nextFunction).not.toHaveBeenCalled();
    });

    it('ar trebui să returneze 401 cu header invalid', () => {
        mockRequest.headers = {
            authorization: 'InvalidFormat'
        };

        requireAuth(
            mockRequest as Request,
            mockResponse as Response,
            nextFunction
        );

        expect(mockResponse.status).toHaveBeenCalledWith(401);
        expect(nextFunction).not.toHaveBeenCalled();
    });

    it('ar trebui să returneze 403 pentru token invalid', () => {
        mockRequest.headers = {
            authorization: 'Bearer invalid-token'
        };

        (jwt.verify as jest.Mock).mockImplementation(() => {
            throw new Error('Invalid token');
        });

        requireAuth(
            mockRequest as Request,
            mockResponse as Response,
            nextFunction
        );

        expect(mockResponse.status).toHaveBeenCalledWith(403);
        expect(mockResponse.json).toHaveBeenCalledWith({
            success: false,
            error: 'Token invalid sau expirat.'
        });
        expect(nextFunction).not.toHaveBeenCalled();
    });

    it('ar trebui să returneze 403 pentru token expirat', () => {
        mockRequest.headers = {
            authorization: 'Bearer expired-token'
        };

        (jwt.verify as jest.Mock).mockImplementation(() => {
            const error: any = new Error('jwt expired');
            error.name = 'TokenExpiredError';
            throw error;
        });

        requireAuth(
            mockRequest as Request,
            mockResponse as Response,
            nextFunction
        );

        expect(mockResponse.status).toHaveBeenCalledWith(403);
        expect(nextFunction).not.toHaveBeenCalled();
    });
});
