import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getQuizQuestions, saveQuizAnswers, getQuizHistory } from '../quiz';
import { authFetch } from '../auth';

vi.mock('../auth', () => ({
    authFetch: vi.fn()
}));

describe('Quiz API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('getQuizQuestions ar trebui să apeleze ruta corectă', async () => {
        await getQuizQuestions();
        expect(authFetch).toHaveBeenCalledWith('/quiz/questions');
    });

    it('saveQuizAnswers ar trebui să trimită răspunsurile prin POST', async () => {
        const answers = [
            { question_id: 1, answer: 'Mă simt bine' },
            { question_id: 2, answer: 'Nimic special' }
        ];

        await saveQuizAnswers(answers);

        expect(authFetch).toHaveBeenCalledWith('/quiz', {
            method: 'POST',
            body: JSON.stringify({ answers })
        });
    });

    it('getQuizHistory ar trebui să apeleze ruta corectă', async () => {
        await getQuizHistory();
        expect(authFetch).toHaveBeenCalledWith('/quiz/history');
    });
});