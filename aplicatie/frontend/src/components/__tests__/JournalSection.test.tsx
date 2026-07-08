import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import JournalSection from '../JournalSection';
import { authFetch } from '../../api/auth';

vi.mock('../../api/auth', () => ({
    authFetch: vi.fn()
}));

describe('JournalSection Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('ar trebui să afișeze o eroare dacă textul e mai scurt de 10 caractere', async () => {
        render(<JournalSection />);

        const input = screen.getByPlaceholderText('Scrie aici ceea ce simți...');
        const btn = screen.getByText('Salvează în jurnal');

        fireEvent.change(input, { target: { value: 'Salut' } });
        fireEvent.click(btn);

        expect(screen.getByText('Scrie minim 10 caractere.')).toBeInTheDocument();
        expect(authFetch).not.toHaveBeenCalled();
    });

    it('ar trebui să salveze jurnalul dacă textul este valid', async () => {
        (authFetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });

        render(<JournalSection />);

        const input = screen.getByPlaceholderText('Scrie aici ceea ce simți...');
        const btn = screen.getByText('Salvează în jurnal');

        fireEvent.change(input, { target: { value: 'Astăzi a fost o zi excelentă!' } });
        fireEvent.click(btn);

        await waitFor(() => {
            expect(authFetch).toHaveBeenCalledTimes(1);
            expect(screen.getByText('Jurnal salvat cu succes!')).toBeInTheDocument();
        });
    });
});