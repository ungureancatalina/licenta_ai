import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import HomePage from '../HomePage';
import * as authApi from '../../api/auth';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

vi.mock('../../api/auth', () => ({
    isAuthenticated: vi.fn()
}));

vi.mock('../../components/StarsBackground', () => ({
    default: () => <div data-testid="mock-stars"></div>
}));

describe('HomePage Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('ar trebui să randeze titlul și descrierea corect', () => {
        render(
            <MemoryRouter>
                <HomePage />
            </MemoryRouter>
        );

        expect(screen.getByText('Jurnalul tău stelar')).toBeInTheDocument();
        expect(screen.getByText('Respiră')).toBeInTheDocument();
    });

    it('ar trebui să navigheze la /login dacă user-ul NU este logat', () => {
        vi.spyOn(authApi, 'isAuthenticated').mockReturnValue(false);

        render(
            <MemoryRouter>
                <HomePage />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByText('Apasă aici ca să începi să scrii'));

        expect(mockNavigate).toHaveBeenCalledWith('/login', {
            state: { redirectTo: '/journal' }
        });
    });

    it('ar trebui să navigheze direct la /journal dacă user-ul ESTE logat', () => {
        vi.spyOn(authApi, 'isAuthenticated').mockReturnValue(true);

        render(
            <MemoryRouter>
                <HomePage />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByText('Apasă aici ca să începi să scrii'));

        expect(mockNavigate).toHaveBeenCalledWith('/journal', {
            state: { redirectTo: '/journal' }
        });
    });
});