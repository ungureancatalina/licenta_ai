import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getProfileGoals, updateProfileGoals } from '../profile';
import { authFetch } from '../auth';

vi.mock('../auth', () => ({
    authFetch: vi.fn()
}));

describe('Profile API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('getProfileGoals ar trebui să apeleze ruta corectă', async () => {
        await getProfileGoals();
        expect(authFetch).toHaveBeenCalledWith('/profile');
    });

    it('updateProfileGoals ar trebui să trimită datele prin PUT', async () => {
        const newGoals = {
            journals_per_week: 3,
            emotional_checkins: 2,
            meditation_sessions: 4,
            quiz_answers_per_week: 5
        };

        await updateProfileGoals(newGoals);

        expect(authFetch).toHaveBeenCalledWith('/profile/goals', {
            method: 'PUT',
            body: JSON.stringify(newGoals)
        });
    });
});