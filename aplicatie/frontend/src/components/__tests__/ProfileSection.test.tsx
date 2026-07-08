import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProfileSection from '../ProfileSection';
import * as profileApi from '../../api/profile.ts';

vi.mock('../../api/profile', () => ({
    getProfileGoals: vi.fn(),
    updateProfileGoals: vi.fn()
}));

vi.mock('../NovaCompanion', () => ({
    default: () => <div data-testid="mock-nova"></div>
}));

describe('ProfileSection Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('ar trebui să încarce și să afișeze obiectivele', async () => {
        vi.spyOn(profileApi, 'getProfileGoals').mockResolvedValueOnce({
            success: true,
            goals: {
                journals_per_week: 5,
                emotional_checkins: 4,
                meditation_sessions: 3,
                quiz_answers_per_week: 2
            }
        });

        render(<ProfileSection />);

        await waitFor(() => {
            expect(screen.getByText('📚 5')).toBeInTheDocument();
            expect(screen.getByText('🧘 3')).toBeInTheDocument();
        });
    });

    it('ar trebui să permită actualizarea obiectivelor', async () => {
        vi.spyOn(profileApi, 'getProfileGoals').mockResolvedValue({
            success: true,
            goals: {
                journals_per_week: 1,
                emotional_checkins: 1,
                meditation_sessions: 1,
                quiz_answers_per_week: 1
            }
        });

        vi.spyOn(profileApi, 'updateProfileGoals').mockResolvedValueOnce({ success: true });

        render(<ProfileSection />);

        await waitFor(() => screen.getByText('📚 1'));

        fireEvent.click(screen.getByText('Setează obiectivele tale'));

        const inputs = screen.getAllByRole('spinbutton');
        fireEvent.change(inputs[0], { target: { value: '7' } });

        fireEvent.click(screen.getByText('Salvează obiectivele'));

        await waitFor(() => {
            expect(profileApi.updateProfileGoals).toHaveBeenCalled();
            expect(screen.getByText('Obiective salvate!')).toBeInTheDocument();
        });
    });
});