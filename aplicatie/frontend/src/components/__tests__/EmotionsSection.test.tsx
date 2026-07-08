import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import EmotionsSection from '../EmotionsSection';
import * as api from '../../api/emotions';

vi.mock('../../api/emotions', () => ({
    getJournalEmotionsSummary: vi.fn(),
    getQuizEmotionsSummary: vi.fn(),
    getCombinedEmotionsSummary: vi.fn()
}));

describe('EmotionsSection Component', () => {
    beforeEach(() => vi.clearAllMocks());

    it('ar trebui să afișeze ecranul "fără date" dacă totul e 0', async () => {
        const emptyData = { joy: 0, sadness: 0, anger: 0, fear: 0, surprise: 0, trust: 0, neutral: 0 };
        vi.spyOn(api, 'getJournalEmotionsSummary').mockResolvedValue(emptyData);
        vi.spyOn(api, 'getQuizEmotionsSummary').mockResolvedValue(emptyData);

        render(<EmotionsSection />);

        await waitFor(() => {
            expect(screen.getByText('Încă nu avem suficiente date')).toBeInTheDocument();
        });
    });

    it('ar trebui să afișeze statistica dominantă', async () => {
        const mockData = { joy: 0.85, sadness: 0.1, anger: 0, fear: 0, surprise: 0.05, trust: 0, neutral: 0 };
        vi.spyOn(api, 'getJournalEmotionsSummary').mockResolvedValue(mockData);
        vi.spyOn(api, 'getQuizEmotionsSummary').mockResolvedValue(mockData);
        vi.spyOn(api, 'getCombinedEmotionsSummary').mockResolvedValue(mockData);

        render(<EmotionsSection />);

        await waitFor(() => {
            expect(screen.getAllByText('85%')[0]).toBeInTheDocument();
            expect(screen.getByText(/Radiezi o stare de/i)).toBeInTheDocument();
        });
    });

    it('ar trebui să schimbe sursa la apăsarea pe tab-ul Jurnal', async () => {
        const mockData = { joy: 0.5, sadness: 0.1, anger: 0, fear: 0, surprise: 0, trust: 0, neutral: 0 };
        vi.spyOn(api, 'getJournalEmotionsSummary').mockResolvedValue(mockData);
        vi.spyOn(api, 'getQuizEmotionsSummary').mockResolvedValue(mockData);
        vi.spyOn(api, 'getCombinedEmotionsSummary').mockResolvedValue(mockData);

        render(<EmotionsSection />);

        await waitFor(() => screen.getByText('Spectrul tău emoțional'));

        fireEvent.click(screen.getByText('Jurnal'));

        await waitFor(() => {
            expect(screen.getByText('Spectrul tău emoțional')).toBeInTheDocument();
        });
    });
});