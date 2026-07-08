import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getAchievementsSummary } from '../achievements';
import { authFetch } from '../auth';

vi.mock('../auth', () => ({
    authFetch: vi.fn()
}));

describe('Achievements API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('ar trebui să apeleze corect endpoint-ul pentru week', async () => {
        await getAchievementsSummary({ period: 'week', date: '2024-05-10' });

        expect(authFetch).toHaveBeenCalledWith('/achievements/summary?period=week&date=2024-05-10');
    });

    it('ar trebui să apeleze corect endpoint-ul pentru month', async () => {
        await getAchievementsSummary({ period: 'month', month: '2024-05' });

        expect(authFetch).toHaveBeenCalledWith('/achievements/summary?period=month&month=2024-05');
    });

    it('ar trebui să apeleze corect endpoint-ul pentru year', async () => {
        await getAchievementsSummary({ period: 'year', year: '2024' });

        expect(authFetch).toHaveBeenCalledWith('/achievements/summary?period=year&year=2024');
    });
});