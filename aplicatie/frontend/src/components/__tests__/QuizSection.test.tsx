import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import QuizSection from '../QuizSection';
import * as quizApi from '../../api/quiz';

vi.mock('../../api/quiz', () => ({
    getQuizQuestions: vi.fn(),
    saveQuizAnswers: vi.fn()
}));

describe('QuizSection Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('ar trebui să randeze întrebările primite de la API', async () => {
        vi.spyOn(quizApi, 'getQuizQuestions').mockResolvedValueOnce({
            success: true,
            questions: [{ id: 1, question: 'Cum te simți azi?' }]
        });

        render(<QuizSection />);

        await waitFor(() => {
            expect(screen.getByText('Cum te simți azi?')).toBeInTheDocument();
        });
    });

    it('ar trebui să arate eroare dacă un răspuns are sub 3 caractere', async () => {
        vi.spyOn(quizApi, 'getQuizQuestions').mockResolvedValueOnce({
            success: true,
            questions: [{ id: 1, question: 'Cum te simți azi?' }]
        });

        render(<QuizSection />);

        await waitFor(() => screen.getByText('Cum te simți azi?'));

        const input = screen.getByPlaceholderText('Răspunsul tău...');
        const btn = screen.getByText('Salvează răspunsurile');

        fireEvent.change(input, { target: { value: 'Ok' } });
        fireEvent.click(btn);

        expect(screen.getByText('Răspunde la toate întrebările (minim 3 caractere).')).toBeInTheDocument();
        expect(quizApi.saveQuizAnswers).not.toHaveBeenCalled();
    });
});