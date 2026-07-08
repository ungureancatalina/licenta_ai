import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import RegisterPage from '../RegisterPage';
import * as authApi from '../../api/auth';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return { ...actual, useNavigate: () => mockNavigate };
});

vi.mock('../../api/auth', () => ({ register: vi.fn() }));
vi.mock('../../components/StarsBackground', () => ({ default: () => <div data-testid="mock-stars"></div> }));

describe('RegisterPage Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(window, 'alert').mockImplementation(() => {});
    });

    it('ar trebui să redirecționeze către login după înregistrare cu succes', async () => {
        vi.spyOn(authApi, 'register').mockResolvedValueOnce({ success: true });

        const { container } = render(<MemoryRouter><RegisterPage /></MemoryRouter>);

        fireEvent.change(container.querySelector('input[type="text"]')!, { target: { value: 'Test User' } });
        fireEvent.change(container.querySelector('input[type="email"]')!, { target: { value: 'test@test.com' } });
        fireEvent.change(container.querySelector('input[type="password"]')!, { target: { value: 'parola123' } });
        fireEvent.click(screen.getByText('Creează cont'));

        await waitFor(() => {
            expect(authApi.register).toHaveBeenCalledWith('Test User', 'test@test.com', 'parola123');
            expect(mockNavigate).toHaveBeenCalledWith('/login');
        });
    });
});