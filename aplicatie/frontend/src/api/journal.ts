import { authFetch } from "./auth";

export const createJournal = (content: string) =>
    authFetch("/journal", {
        method: "POST",
        body: JSON.stringify({ content }),
    });

export type JournalEntry = {
    id: number;
    content: string;
    created_at: string;
    ai_sadness?: number;
    ai_joy?: number;
    ai_anger?: number;
    ai_fear?: number;
    ai_surprise?: number;
    ai_trust?: number;
    ai_neutral?: number;
};

export const getJournalHistory = () =>
    authFetch("/journal");

