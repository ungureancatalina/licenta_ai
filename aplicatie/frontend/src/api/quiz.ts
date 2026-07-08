import { authFetch } from "./auth";

export const getQuizQuestions = () =>
    authFetch("/quiz/questions");

export const saveQuizAnswers = (answers: {
    question_id: number;
    answer: string;
}[]) =>
    authFetch("/quiz", {
        method: "POST",
        body: JSON.stringify({ answers })
    });

export type QuizEntry = {
    id: number;
    question: string;
    answer: string;
    created_at: string;
};

export const getQuizHistory = () =>
    authFetch("/quiz/history");