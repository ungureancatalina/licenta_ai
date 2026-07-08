import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../Sidebar';
import * as auth from '../../api/auth';

vi.mock('../../api/auth', () => ({
    logout: vi.fn()
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

describe('Sidebar Component', () => {
    it('ar trebui să randeze butoanele de navigare', () => {
        render(
            <MemoryRouter>
                <Sidebar section="journal" setSection={vi.fn()} />
            </MemoryRouter>
        );

        expect(screen.getByText('Nova')).toBeInTheDocument();
        expect(screen.getByText('Scrie în jurnal')).toBeInTheDocument();
        expect(screen.getByText('Logout')).toBeInTheDocument();
    });

    it('ar trebui să apeleze setSection când se dă click pe o categorie', () => {
        const mockSetSection = vi.fn();
        render(
            <MemoryRouter>
                <Sidebar section="journal" setSection={mockSetSection} />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByText('Meditează'));
        expect(mockSetSection).toHaveBeenCalledWith('meditate');
    });

    it('ar trebui să facă logout și să navigheze la / la click pe Logout', () => {
        render(
            <MemoryRouter>
                <Sidebar section="journal" setSection={vi.fn()} />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByText('Logout'));
        expect(auth.logout).toHaveBeenCalled();
        expect(mockNavigate).toHaveBeenCalledWith('/');
    });
});