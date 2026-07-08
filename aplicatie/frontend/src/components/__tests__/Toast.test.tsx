import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Toast from '../Toast';

describe('Toast Component', () => {
    it('ar trebui să afișeze mesajul primit', () => {
        const mockOnClose = vi.fn();
        render(<Toast message="Jurnal salvat!" type="success" onClose={mockOnClose} />);

        expect(screen.getByText('Jurnal salvat!')).toBeInTheDocument();
    });

    it('ar trebui să apeleze onClose după expirarea timpului', () => {
        vi.useFakeTimers();
        const mockOnClose = vi.fn();

        render(<Toast message="Atenție" duration={3000} onClose={mockOnClose} />);

        expect(mockOnClose).not.toHaveBeenCalled();

        act(() => {
            vi.advanceTimersByTime(3000);
        });

        expect(mockOnClose).toHaveBeenCalledTimes(1);

        vi.useRealTimers();
    });
});