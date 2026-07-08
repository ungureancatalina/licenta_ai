import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AchievementsSection from '../AchievementsSection';
import * as api from '../../api/achievements';

vi.mock('../../api/achievements', () => ({
    getAchievementsSummary: vi.fn()
}));

describe('AchievementsSection Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('ar trebui să afișeze mesaj de eroare dacă request-ul eșuează', async () => {
        vi.spyOn(api, 'getAchievementsSummary').mockResolvedValueOnce({
            success: false,
            error: 'Eroare la încărcarea datelor'
        } as any);

        render(<AchievementsSection />);

        await waitFor(() => {
            expect(screen.getByText('Eroare la încărcarea datelor')).toBeInTheDocument();
        });
    });

    it('ar trebui să afișeze datele primite de la server pentru săptămână', async () => {
        vi.spyOn(api, 'getAchievementsSummary').mockResolvedValueOnce({
            success: true,
            period: 'week',
            range: { start: '2024-05-01', end: '2024-05-07' },
            streakDays: 5,
            counts: { journals: 3, meditation: 2, quizCompleted: 4, emotionalCheckins: 0 },
            goals: {
                factorWeeks: 1,
                journalStatus: { target: 3, actual: 3, status: 'met' },
                meditationStatus: { target: 2, actual: 2, status: 'met' },
                quizStatus: { target: 4, actual: 4, status: 'met' },
                emotionalStatus: { target: 1, actual: 0, status: 'not_met' }
            },
            message: 'Ești pe drumul cel bun!'
        } as any);

        render(<AchievementsSection />);

        await waitFor(() => {
            expect(screen.getByText('🔥 5')).toBeInTheDocument();
            expect(screen.getByText('Ești pe drumul cel bun!')).toBeInTheDocument();
            expect(screen.getByText('📚 3')).toBeInTheDocument();
        });
    });

    it('ar trebui să schimbe perioada la selectarea din dropdown', async () => {
        vi.spyOn(api, 'getAchievementsSummary').mockResolvedValue({
            success: true,
            period: 'week',
            range: { start: '2024-05-01', end: '2024-05-07' },
            streakDays: 0,
            counts: { journals: 0, meditation: 0, quizCompleted: 0, emotionalCheckins: 0 },
            goals: { factorWeeks: 1, journalStatus: { target: 0, actual: 0 }, meditationStatus: { target: 0, actual: 0 }, quizStatus: { target: 0, actual: 0 }, emotionalStatus: { target: 0, actual: 0 } },
            message: ''
        } as any);

        render(<AchievementsSection />);

        await waitFor(() => expect(api.getAchievementsSummary).toHaveBeenCalledTimes(1));

        const select = screen.getByRole('combobox');
        fireEvent.change(select, { target: { value: 'month' } });

        await waitFor(() => {
            expect(api.getAchievementsSummary).toHaveBeenCalledTimes(2);
        });
    });
});