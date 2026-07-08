import { useEffect, useState } from "react";
import styles from "../styles/JournalPage.module.css";
import { getProfileGoals, updateProfileGoals } from "../api/profile";
import NovaCompanion from "./NovaCompanion";
import Toast from "./Toast.tsx";

type Goals = {
    journals_per_week: number;
    emotional_checkins: number;
    meditation_sessions: number;
    quiz_answers_per_week: number;
};

const EMPTY_GOALS: Goals = {
    journals_per_week: 0,
    emotional_checkins: 0,
    meditation_sessions: 0,
    quiz_answers_per_week: 0,
};

export default function ProfileSection() {
    const [goals, setGoals] = useState<Goals>(EMPTY_GOALS);
    const [form, setForm] = useState<Goals>(EMPTY_GOALS);
    const [loading, setLoading] = useState(true);
    const [showGoalsForm, setShowGoalsForm] = useState(false);
    const [toast, setToast] = useState<{message: string; type: "error" | "success"} | null>(null);

    const loadGoals = async () => {
        const res = await getProfileGoals();

        if (res.success && res.goals) {
            setGoals(res.goals);
            setForm(res.goals);
        } else {
            setGoals(EMPTY_GOALS);
            setForm(EMPTY_GOALS);
        }

        setLoading(false);
    };

    useEffect(() => {
        loadGoals();
    }, []);

    const handleChange = (key: keyof Goals, value: number) => {
        setForm({ ...form, [key]: value });
    };

    const saveGoals = async () => {
        const res = await updateProfileGoals(form);

        if (!res.success) {
            setToast({ message: res.error, type: "error" });
            return;
        }

        setToast({ message: "Obiective salvate!", type: "success" });
        setShowGoalsForm(false);
        await loadGoals();
    };


    return (
        <div className={styles.profileContainer}>
            <h1 className={styles.sectionTitle}>
                <span>✨</span> Profilul meu</h1>

            <div className={styles.statCard}>
                <div
                    className={styles.collapsibleHeader}
                    onClick={() => setShowGoalsForm(prev => !prev)}
                >
                    <h2 className={styles.sectionQuestion}>
                        Setează obiectivele tale
                    </h2>

                    <span
                        className={`${styles.arrow} ${
                            showGoalsForm ? styles.arrowOpen : ""
                        }`}
                    >
            ▼
        </span>
                </div>

                {showGoalsForm && (
                    <div className={styles.collapsibleContent}>
                        {Object.entries(form).map(([key, value]) => (
                            <div className={styles.formGroup} key={key}>
                                <label>{key.replaceAll("_", " ")}</label>
                                <input
                                    type="number"
                                    value={value}
                                    onChange={e =>
                                        handleChange(key as keyof Goals, +e.target.value)
                                    }
                                />
                            </div>
                        ))}

                        <button
                            className={styles.sectionButton}
                            onClick={saveGoals}
                        >
                            Salvează obiectivele
                        </button>
                    </div>
                )}
            </div>


            <div className={styles.statCard}>
                <h2 className={styles.sectionQuestion}>Obiectivele mele</h2>

                <div className={styles.statGrid}>
                    <div className={`${styles.statCard} ${styles.statCards}`}>
                        <div className={styles.statValue}>📚 {goals.journals_per_week}</div>
                        <div className={styles.statLabel}>Jurnale / săptămână</div>
                    </div>

                    <div className={`${styles.statCard} ${styles.statCards}`}>
                        <div className={styles.statValue}>🌞 {goals.emotional_checkins}</div>
                        <div className={styles.statLabel}>Explorare emoţii / săptămână</div>
                    </div>

                    <div className={`${styles.statCard} ${styles.statCards}`}>
                        <div className={styles.statValue}>🧘 {goals.meditation_sessions}</div>
                        <div className={styles.statLabel}>Sesiuni meditație / săptămână</div>
                    </div>

                    <div className={`${styles.statCard} ${styles.statCards}`}>
                        <div className={styles.statValue}>⚖️ {goals.quiz_answers_per_week}</div>
                        <div className={styles.statLabel}>Întrebări Nova / săptămână </div>
                        <p></p>
                    </div>
                </div>
            </div>
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
            {!loading && <NovaCompanion />}
        </div>
    );
}
