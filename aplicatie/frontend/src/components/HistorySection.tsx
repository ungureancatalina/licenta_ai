import {useEffect, useMemo, useState} from "react";
import styles from "../styles/JournalPage.module.css";
import {getJournalHistory, type JournalEntry} from "../api/journal";
import {getQuizHistory, type QuizEntry} from "../api/quiz";
import Toast from "./Toast";

export default function HistorySection() {
    const [journals, setJournals] = useState<JournalEntry[]>([]);
    const [quizzes, setQuizzes] = useState<QuizEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState<{message: string; type: "error" | "success"} | null>(null);
    const [activeTab, setActiveTab] = useState<"journal" | "quiz">("journal");
    const [selectedDate, setSelectedDate] = useState<string>("");

    useEffect(() => {
        const load = async () => {
            try {
                const [resJournal, resQuiz] = await Promise.all([
                    getJournalHistory(),
                    getQuizHistory()
                ]);

                if (resJournal.success) setJournals(resJournal.journals);
                if (resQuiz.success) setQuizzes(resQuiz.history);

            } catch (e) {
                setToast({ message: "Eroare la încărcarea datelor.", type: "error" });
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    useEffect(() => {
        setSelectedDate("");
    }, [activeTab]);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('ro-RO', {
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit'
        }).format(date);
    };

    const availableDates = useMemo(() => {
        const sourceData = activeTab === "journal" ? journals : quizzes;
        const allDates = sourceData.map(item => item.created_at.slice(0, 10));
        const uniqueDates = new Set(allDates);

        return Array.from(uniqueDates).sort().reverse();
    }, [activeTab, journals, quizzes]);

    const filteredJournals = selectedDate
        ? journals.filter(j => j.created_at.startsWith(selectedDate))
        : journals;

    const filteredQuizzes = selectedDate
        ? quizzes.filter(q => q.created_at.startsWith(selectedDate))
        : quizzes;

    if (loading) {
        return <div className={styles.sectionCenter}><p>Se încarcă amintirile...</p></div>;
    }

    return (
        <div className={styles.achievementsWrapper}>
            <h1 className={styles.sectionTitle}>
                <span>✨</span> Istoric Jurnal
            </h1>

            <div className={styles.historyTabs}>
                <button
                    className={`${styles.tabButton} ${activeTab === 'journal' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('journal')}
                >
                    Jurnal
                </button>
                <button
                    className={`${styles.tabButton} ${activeTab === 'quiz' ? styles.tabActive : ''}`}
                    onClick={() => setActiveTab('quiz')}
                >
                    Quiz Nova
                </button>
            </div>

            <div className={styles.statCard}>
                <div className={styles.achievementsControls}>
                    <label>Arată intrările din:</label>
                    <select
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                    >
                        <option value="">Toate zilele</option>
                        {availableDates.map(date => (
                            <option key={date} value={date}>
                                {new Date(date).toLocaleDateString('ro-RO', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric'
                                })}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {activeTab === "journal" && (
                <>
                    {filteredJournals.length === 0 ? (
                        <div className={styles.statCard}>
                            <p style={{ opacity: 0.7 }}>
                                {journals.length === 0
                                    ? "Nu ai intrări în jurnal încă."
                                    : "Nu există intrări pentru data selectată."}
                            </p>
                        </div>
                    ) : (
                        <div className={styles.historyList}>
                            {filteredJournals.map((entry) => (
                                <div key={entry.id} className={`${styles.statCard} ${styles.historyCard}`}>
                                    <div className={styles.historyHeader}>
                                        <span className={styles.historyDate}>
                                            📅 {formatDate(entry.created_at)}
                                        </span>
                                    </div>
                                    <p className={styles.historyContent}>
                                        {entry.content}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {activeTab === "quiz" && (
                <>
                    {filteredQuizzes.length === 0 ? (
                        <div className={styles.statCard}>
                            <p style={{ opacity: 0.7 }}>
                                {quizzes.length === 0
                                    ? "Nu ai răspuns la întrebările Nova încă."
                                    : "Nu există răspunsuri pentru data selectată."}
                            </p>
                        </div>
                    ) : (
                        <div className={styles.historyList}>
                            {filteredQuizzes.map((entry) => (
                                <div key={entry.id} className={`${styles.statCard} ${styles.historyCard}`}>

                                    <div className={styles.historyHeader}>
                                        <span className={styles.historyDate}>
                                            📅 {formatDate(entry.created_at)}
                                        </span>
                                    </div>

                                    <p className={styles.historyQuestion}>
                                        {entry.question}
                                    </p>

                                    <p className={styles.historyContent}>
                                        {entry.answer}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </div>
    );
}