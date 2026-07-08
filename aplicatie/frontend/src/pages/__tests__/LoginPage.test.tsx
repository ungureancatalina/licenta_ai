import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../LoginPage';
import * as authApi from '../../api/auth';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
        useLocation: () => ({ state: null })
    };
});

vi.mock('../../api/auth', () => ({ login: vi.fn() }));
vi.mock('../../components/StarsBackground', () => ({ default: () => <div data-testid="mock-stars"></div> }));

describe('LoginPage Component', () => {
    beforeEach(() => vi.clearAllMocks());

    it('ar trebui să afișeze o eroare la date incorecte', async () => {
        vi.spyOn(authApi, 'login').mockResolvedValueOnce({ success: false, error: 'Parolă greșită' });

        const { container } = render(<MemoryRouter><LoginPage /></MemoryRouter>);

        fireEvent.change(container.querySelector('input[type="email"]')!, { target: { value: 'test@test.com' } });
        fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: 'gresita' } });
        fireEvent.click(screen.getByText('Conectează-te'));

        await waitFor(() => {
            expect(screen.getByText('Parolă greșită')).toBeInTheDocument();
        });
    });

    it('ar trebui să redirecționeze utilizatorul la login cu succes', async () => {
        vi.spyOn(authApi, 'login').mockResolvedValueOnce({ success: true, token: 'fake-token' });

        const { container } = render(<MemoryRouter><LoginPage /></MemoryRouter>);

        fireEvent.change(container.querySelector('input[type="email"]')!, { target: { value: 'test@test.com' } });
        fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: 'corecta' } });
        fireEvent.click(screen.getByText('Conectează-te'));

        await waitFor(() => {
            expect(localStorage.getItem('token')).toBe('fake-token');
            expect(mockNavigate).toHaveBeenCalledWith('/journal');
        });
    });
});