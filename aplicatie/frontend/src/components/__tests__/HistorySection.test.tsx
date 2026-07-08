import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import HistorySection from '../HistorySection';
import * as journalApi from '../../api/journal';
import * as quizApi from '../../api/quiz';

vi.mock('../../api/journal', () => ({
    getJournalHistory: vi.fn()
}));

vi.mock('../../api/quiz', () => ({
    getQuizHistory: vi.fn()
}));

describe('HistorySection Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('ar trebui să afișeze jurnalele când se încarcă', async () => {
        vi.spyOn(journalApi, 'getJournalHistory').mockResolvedValue({
            success: true,
            journals: [{ id: 1, content: 'Jurnal de test', created_at: '2024-05-10T12:00:00Z' }]
        });

        vi.spyOn(quizApi, 'getQuizHistory').mockResolvedValue({
            success: true,
            history: []
        });

        render(<HistorySection />);

        expect(screen.getByText('Se încarcă amintirile...')).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getByText('Jurnal de test')).toBeInTheDocument();
        });
    });

    it('ar trebui să schimbe conținutul la apăsarea tab-ului Quiz', async () => {
        vi.spyOn(journalApi, 'getJournalHistory').mockResolvedValue({
            success: true,
            journals: []
        });

        vi.spyOn(quizApi, 'getQuizHistory').mockResolvedValue({
            success: true,
            history: [{ id: 1, question: 'Cum ești?', answer: 'Bine', created_at: '2024-05-10T12:00:00Z' }]
        });

        render(<HistorySection />);

        await waitFor(() => screen.getByText('Nu ai intrări în jurnal încă.'));

        fireEvent.click(screen.getByText('Quiz Nova'));

        await waitFor(() => {
            expect(screen.getByText('Cum ești?')).toBeInTheDocument();
            expect(screen.getByText('Bine')).toBeInTheDocument();
        });
    });
});