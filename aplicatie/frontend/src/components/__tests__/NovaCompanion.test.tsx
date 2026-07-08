import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import NovaCompanion from '../NovaCompanion';

describe('NovaCompanion Component', () => {
    beforeEach(() => {
        globalThis.fetch = vi.fn();
    });

    it('ar trebui să afișeze mesajul preluat de la API', async () => {
        (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
            json: async () => ({ text: 'Bună! Sunt Nova și te ascult.' })
        });

        render(<NovaCompanion />);

        await waitFor(() => {
            expect(screen.getByText('Bună! Sunt Nova și te ascult.')).toBeInTheDocument();
        }, { timeout: 2000 });
    });

    it('ar trebui să afișeze mesajul fallback dacă API-ul pică', async () => {
        (globalThis.fetch as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('API Down'));

        render(<NovaCompanion />);

        await waitFor(() => {
            expect(screen.getByText('Nova e aici cu tine')).toBeInTheDocument();
        }, { timeout: 2000 });
    });
});