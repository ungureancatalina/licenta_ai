import { authFetch } from "./auth";

export type EmotionStats = {
    joy: number;
    sadness: number;
    anger: number;
    fear: number;
    surprise: number;
    trust: number;
    neutral: number;
};

export type EmotionFilters = {
    source?: 'journal' | 'quiz' | 'combined';
    startDate?: string;
    endDate?: string;
};

export const getJournalEmotionsSummary = async (filters?: EmotionFilters): Promise<EmotionStats> => {
    try {
        const params = new URLSearchParams();
        if (filters?.startDate) params.append('startDate', filters.startDate);
        if (filters?.endDate) params.append('endDate', filters.endDate);

        const url = `/journal/emotions/summary${params.toString() ? '?' + params.toString() : ''}`;
        const response = await authFetch(url);

        if (response.success && response.stats) {
            return response.stats;
        }
        return {
            joy: 0, sadness: 0, anger: 0, fear: 0,
            surprise: 0, trust: 0, neutral: 0
        };
    } catch (e) {
        console.error("Failed to fetch journal emotions", e);
        return {
            joy: 0, sadness: 0, anger: 0, fear: 0,
            surprise: 0, trust: 0, neutral: 0
        };
    }
};

export const getQuizEmotionsSummary = async (filters?: EmotionFilters): Promise<EmotionStats> => {
    try {
        const params = new URLSearchParams();
        if (filters?.startDate) params.append('startDate', filters.startDate);
        if (filters?.endDate) params.append('endDate', filters.endDate);

        const url = `/quiz/emotions/summary${params.toString() ? '?' + params.toString() : ''}`;
        const response = await authFetch(url);

        if (response.success && response.stats) {
            return response.stats;
        }
        return {
            joy: 0, sadness: 0, anger: 0, fear: 0,
            surprise: 0, trust: 0, neutral: 0
        };
    } catch (e) {
        console.error("Failed to fetch quiz emotions", e);
        return {
            joy: 0, sadness: 0, anger: 0, fear: 0,
            surprise: 0, trust: 0, neutral: 0
        };
    }
};

export const getCombinedEmotionsSummary = async (filters?: EmotionFilters): Promise<EmotionStats> => {
    try {
        const [journalStats, quizStats] = await Promise.all([
            getJournalEmotionsSummary(filters),
            getQuizEmotionsSummary(filters)
        ]);

        const hasJournalData = Object.values(journalStats).some(v => v > 0);
        const hasQuizData = Object.values(quizStats).some(v => v > 0);

        if (!hasJournalData && !hasQuizData) {
            return {
                joy: 0, sadness: 0, anger: 0, fear: 0,
                surprise: 0, trust: 0, neutral: 0
            };
        }

        const combined: EmotionStats = {
            joy: 0, sadness: 0, anger: 0, fear: 0,
            surprise: 0, trust: 0, neutral: 0
        };

        const emotions: (keyof EmotionStats)[] = [
            'joy', 'sadness', 'anger', 'fear', 'surprise', 'trust', 'neutral'
        ];

        emotions.forEach(emotion => {
            if (hasJournalData && hasQuizData) {
                combined[emotion] = (journalStats[emotion] + quizStats[emotion]) / 2;
            } else if (hasJournalData) {
                combined[emotion] = journalStats[emotion];
            } else {
                combined[emotion] = quizStats[emotion];
            }
        });

        return combined;
    } catch (e) {
        console.error("Failed to fetch combined emotions", e);
        return {
            joy: 0, sadness: 0, anger: 0, fear: 0,
            surprise: 0, trust: 0, neutral: 0
        };
    }
};

export const getAvailableDates = async (): Promise<string[]> => {
    try {
        const response = await authFetch("/emotions/available-dates");
        if (response.success && response.dates) {
            return response.dates;
        }
        return [];
    } catch (e) {
        console.error("Failed to fetch available dates", e);
        return [];
    }
};