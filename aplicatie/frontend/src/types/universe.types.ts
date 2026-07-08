export type EmotionColors = {
    primary: string;
    secondary: string;
    tertiary: string;
};

export type JournalPlanet = {
    id: number;
    type: 'journal';
    date: string;
    content: string;
    emotions: Record<string, number>;
    dominantEmotions: string[];
    colors: EmotionColors;
    position: [number, number, number];
    size: number;
};

export type QuizPlanet = {
    id: number;
    type: 'quiz';
    date: string;
    emotions: Record<string, number>;
    dominantEmotions: string[];
    colors: EmotionColors;
    position: [number, number, number];
    size: number;
};

export type Planet = JournalPlanet | QuizPlanet;

export const EMOTION_COLORS: Record<string, string> = {
    joy: '#FFD700',
    sadness: '#4A90E2',
    anger: '#E74C3C',
    fear: '#9B59B6',
    surprise: '#F39C12',
    trust: '#2ECC71',
    neutral: '#95A5A6'
};
