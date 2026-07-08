import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getJournalEmotionsSummary, getQuizEmotionsSummary, getCombinedEmotionsSummary, getAvailableDates } from '../emotions';
import { authFetch } from '../auth';

vi.mock('../auth', () => ({
    authFetch: vi.fn()
}));

describe('Emotions API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('getJournalEmotionsSummary & getQuizEmotionsSummary', () => {
        it('ar trebui să returneze stats dacă succes e true', async () => {
            const mockStats = { joy: 0.5, sadness: 0.1, anger: 0, fear: 0, surprise: 0, trust: 0, neutral: 0.4 };
            (authFetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, stats: mockStats });

            const result = await getJournalEmotionsSummary({ startDate: '2024-01-01' });

            expect(authFetch).toHaveBeenCalledWith('/journal/emotions/summary?startDate=2024-01-01');
            expect(result).toEqual(mockStats);
        });

        it('ar trebui să returneze zero-uri la eroare sau dacă succes e false', async () => {
            (authFetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('Network error'));

            const result = await getQuizEmotionsSummary();

            expect(result.joy).toBe(0);
            expect(result.sadness).toBe(0);
        });
    });

    describe('getCombinedEmotionsSummary', () => {
        it('ar trebui să facă media între jurnal și quiz dacă ambele au date', async () => {
            (authFetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                success: true,
                stats: { joy: 0.8, sadness: 0.2, anger: 0, fear: 0, surprise: 0, trust: 0, neutral: 0 }
            });
            (authFetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
                success: true,
                stats: { joy: 0.2, sadness: 0.0, anger: 0, fear: 0, surprise: 0, trust: 0, neutral: 0.8 }
            });

            const result = await getCombinedEmotionsSummary();

            expect(result.joy).toBe(0.5);
            expect(result.sadness).toBe(0.1);
        });
    });

    describe('getAvailableDates', () => {
        it('ar trebui să returneze datele valabile', async () => {
            (authFetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, dates: ['2024-01-01', '2024-01-02'] });

            const result = await getAvailableDates();
            expect(result).toEqual(['2024-01-01', '2024-01-02']);
        });
    });
});