import { useEffect, useState } from 'react';
import EmotionUniverse from './EmotionUniverse';
import { authFetch } from '../api/auth';
import styles from '../styles/UniverseSection.module.css';

type JournalData = {
    id: number;
    content: string;
    created_at: string;
    ai_joy: number;
    ai_sadness: number;
    ai_anger: number;
    ai_fear: number;
    ai_surprise: number;
    ai_trust: number;
    ai_neutral: number;
};

type QuizData = {
    id: number;
    created_at: string;
    ai_joy: number;
    ai_sadness: number;
    ai_anger: number;
    ai_fear: number;
    ai_surprise: number;
    ai_trust: number;
    ai_neutral: number;
};

export default function UniverseSection() {
    const [journals, setJournals] = useState<JournalData[]>([]);
    const [quizzes, setQuizzes] = useState<QuizData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [journalsRes, quizzesRes] = await Promise.all([
                    authFetch('/journal'),
                    authFetch('/quiz/all-emotions')
                ]);

                const journalsList = journalsRes.journals || [];
                const quizzesList = quizzesRes.quizzes || [];

                setJournals(journalsList);
                setQuizzes(quizzesList);
            } catch (error) {
                console.error('Error fetching universe data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);


    if (loading) {
        return (
            <div className={styles.loading}>
                <div className={styles.spinner} />
                <p>Se încarcă universul tău emoțional...</p>
            </div>
        );
    }

    if (journals.length === 0 && quizzes.length === 0) {
        return (
            <div className={styles.empty}>
                <h2>Universul tău este gol</h2>
                <p>Începe să scrii jurnale sau să completezi quiz-uri pentru a crea planete!</p>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1>Universul Emoțional</h1>
                <p>Fiecare planetă reprezintă o intrare în jurnalul sau quiz-ul tău</p>
            </div>

            <EmotionUniverse journals={journals} quizzes={quizzes} />
        </div>
    );
}
