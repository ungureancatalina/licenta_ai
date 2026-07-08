import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createJournal, getJournalHistory } from '../journal';
import { authFetch } from '../auth';

vi.mock('../auth', () => ({
    authFetch: vi.fn()
}));

describe('Journal API', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('createJournal ar trebui să trimită metoda POST și content-ul', async () => {
        await createJournal('Astăzi a fost o zi bună');

        expect(authFetch).toHaveBeenCalledWith('/journal', {
            method: 'POST',
            body: JSON.stringify({ content: 'Astăzi a fost o zi bună' })
        });
    });

    it('getJournalHistory ar trebui să apeleze ruta de jurnal', async () => {
        await getJournalHistory();
        expect(authFetch).toHaveBeenCalledWith('/journal');
    });
});