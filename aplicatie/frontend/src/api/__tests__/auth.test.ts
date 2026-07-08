import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { login, register, authFetch, isAuthenticated, logout } from '../auth';

globalThis.fetch = vi.fn();

describe('Auth API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('login', () => {
        it('ar trebui să returneze token-ul la un login cu succes', async () => {
            const mockResponse = { success: true, token: 'fake-jwt-token' };

            (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                json: async () => mockResponse,
            });

            const result = await login('test@example.com', 'parola123');

            expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:4000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'test@example.com', password: 'parola123' }),
            });
            expect(result).toEqual(mockResponse);
        });

        it('ar trebui să returneze eroare dacă serverul pică', async () => {
            (globalThis.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));

            const result = await login('test@example.com', 'parola123');

            expect(result).toEqual({ success: false, error: 'Eroare de conexiune cu serverul' });
        });
    });

    describe('register', () => {
        it('ar trebui să înregistreze cu succes un utilizator nou', async () => {
            const mockResponse = { success: true };

            (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                json: async () => mockResponse,
            });

            const result = await register('Test Nova', 'test@example.com', 'parola123');

            expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:4000/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: 'Test Nova', email: 'test@example.com', password: 'parola123' }),
            });
            expect(result).toEqual(mockResponse);
        });

        it('ar trebui să returneze eroare dacă fetch-ul pentru register eșuează', async () => {
            (globalThis.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));

            const result = await register('Test Nova', 'test@example.com', 'parola123');

            expect(result).toEqual({ success: false, error: 'Eroare de conexiune cu serverul' });
        });
    });

    describe('authFetch', () => {
        it('ar trebui să facă un request FĂRĂ Authorization header dacă nu există token', async () => {
            (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                ok: true,
                headers: new Headers({ 'content-type': 'application/json' }),
                json: async () => ({ data: 'ok' }),
            });

            await authFetch('/test-route');

            expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:4000/api/test-route', {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
                body: undefined,
            });
        });

        it('ar trebui să atașeze token-ul Bearer dacă există în localStorage', async () => {
            localStorage.setItem('token', 'my-secret-token');

            (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                ok: true,
                headers: new Headers({ 'content-type': 'application/json' }),
                json: async () => ({ data: 'ok' }),
            });

            await authFetch('/test-route');

            expect(globalThis.fetch).toHaveBeenCalledWith('http://localhost:4000/api/test-route', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer my-secret-token'
                },
                body: undefined,
            });
        });

        it('ar trebui să gestioneze un răspuns non-JSON de la server', async () => {
            (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                headers: new Headers({ 'content-type': 'text/html' }),
                text: async () => '<html>Eroare interna</html>',
            });

            const result = await authFetch('/test-route');

            expect(result.success).toBe(false);
            expect(result.error).toBe('Răspuns invalid de la server (non-JSON).');
            expect(result.raw).toBe('<html>Eroare interna</html>');
        });

        it('ar trebui să returneze eroarea din JSON dacă res.ok este false', async () => {
            (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                ok: false,
                headers: new Headers({ 'content-type': 'application/json' }),
                json: async () => ({ error: 'Nu ai acces' }),
            });

            const result = await authFetch('/test-route');

            expect(result.success).toBe(false);
            expect(result.error).toBe('Nu ai acces');
        });
    });

    describe('isAuthenticated & logout', () => {
        it('isAuthenticated ar trebui să returneze true dacă avem token', () => {
            localStorage.setItem('token', '12345');
            expect(isAuthenticated()).toBe(true);
        });

        it('isAuthenticated ar trebui să returneze false dacă nu avem token', () => {
            expect(isAuthenticated()).toBe(false);
        });

        it('logout ar trebui să șteargă token-ul', () => {
            localStorage.setItem('token', '12345');
            logout();
            expect(localStorage.getItem('token')).toBeNull();
            expect(isAuthenticated()).toBe(false);
        });
    });
});