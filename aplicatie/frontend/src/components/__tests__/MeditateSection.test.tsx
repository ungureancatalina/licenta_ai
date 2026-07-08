import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import MeditateSection from '../MeditateSection';
import * as medApi from '../../api/meditation';

vi.mock('../../api/meditation', () => ({
    saveMeditationSession: vi.fn().mockResolvedValue({ success: true })
}));

describe('MeditateSection Component', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('ar trebui să înceapă meditația la click pe Start', async () => {
        render(<MeditateSection />);

        expect(screen.getByText('Start')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Start'));

        expect(screen.getByText('Inspiră')).toBeInTheDocument();
        expect(screen.getByText('Timp rămas: 2:00')).toBeInTheDocument();
        expect(medApi.saveMeditationSession).toHaveBeenCalledTimes(1);

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(screen.getByText('Timp rămas: 1:59')).toBeInTheDocument();
    });
});