import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import JournalPage from '../JournalPage';

vi.mock('../../components/Sidebar', () => ({ default: () => <div data-testid="sidebar">Sidebar Mock</div> }));
vi.mock('../../components/StarsBackground', () => ({ default: () => <div data-testid="stars">Stars Mock</div> }));
vi.mock('../../components/JournalSection', () => ({ default: () => <div data-testid="journal-section">Jurnal</div> }));
vi.mock('../../components/MeditateSection', () => ({ default: () => <div data-testid="meditate-section">Meditatie</div> }));
vi.mock('../../components/ProfileSection', () => ({ default: () => <div data-testid="profile-section">Profil</div> }));

describe('JournalPage Component', () => {
    it('ar trebui să randeze secțiunea de Jurnal by default', () => {
        render(
            <MemoryRouter initialEntries={['/journal']}>
                <JournalPage />
            </MemoryRouter>
        );

        expect(screen.getByTestId('sidebar')).toBeInTheDocument();
        expect(screen.getByTestId('stars')).toBeInTheDocument();

        expect(screen.getByTestId('journal-section')).toBeInTheDocument();
    });

    it('ar trebui să randeze Meditația dacă este dată în query params', () => {
        render(
            <MemoryRouter initialEntries={['/journal?section=meditate']}>
                <JournalPage />
            </MemoryRouter>
        );

        expect(screen.getByTestId('meditate-section')).toBeInTheDocument();
        expect(screen.queryByTestId('journal-section')).not.toBeInTheDocument();
    });
});