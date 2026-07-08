import { describe, it, expect, vi, beforeEach } from 'vitest';
import { saveMeditationSession } from '../meditation';
import { authFetch } from '../auth';

vi.mock('../auth', () => ({
    authFetch: vi.fn()
}));

describe('Meditation API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('saveMeditationSession ar trebui să facă un apel POST', async () => {
        await saveMeditationSession();

        expect(authFetch).toHaveBeenCalledWith('/meditation/complete', {
            method: 'POST'
        });
    });
});