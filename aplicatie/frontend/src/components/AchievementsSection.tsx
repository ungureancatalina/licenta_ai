import { useEffect, useMemo, useState } from "react";
import styles from "../styles/JournalPage.module.css";
import Toast from "./Toast";
import { getAchievementsSummary } from "../api/achievements";

type Period = "week" | "month" | "year";

function todayISO() {
    return new Date().toISOString().slice(0, 10);
}

function monthISO() {
    return new Date().toISOString().slice(0, 7);
}

function yearISO() {
    return String(new Date().getFullYear());
}

export default function AchievementsSection() {
    const [period, setPeriod] = useState<Period>("week");
    const [weekDate, setWeekDate] = useState(todayISO());
    const [month, setMonth] = useState(monthISO());
    const [year, setYear] = useState(yearISO());

    const [data, setData] = useState<any>(null);
    const [toast, setToast] = useState<{ message: string; type: "error" | "success" } | null>(null);

    const params = useMemo(() => {
        if (period === "week") return { period, date: weekDate };
        if (period === "month") return { period, month };
        return { period, year };
    }, [period, weekDate, month, year]);

    useEffect(() => {
        const load = async () => {
            const res = await getAchievementsSummary(params as any);
            if (!res.success) {
                setToast({ message: res.error, type: "error" });
                setData(null);
                return;
            }
            setData(res);
        };
        load();
    }, [params]);

    return (
        <div className={styles.sectionCenter}>
            <h1 className={styles.sectionTitle}>
                <span>✨</span> Realizări
            </h1>
            <p className={styles.sectionSubtitle}>
                Vezi progresul tău pe săptămână, lună sau an.
            </p>

            <div className={styles.statCard}>
                <div className={styles.achievementsControls}>
                    <label>Perioadă:</label>

                    <select
                        value={period}
                        onChange={(e) => setPeriod(e.target.value as Period)}
                    >
                        <option value="week">Săptămână</option>
                        <option value="month">Lună</option>
                        <option value="year">An</option>
                    </select>

                    {period === "week" && (
                        <input
                            type="date"
                            value={weekDate}
                            onChange={(e) => setWeekDate(e.target.value)}
                        />
                    )}

                    {period === "month" && (
                        <input
                            type="month"
                            value={month}
                            onChange={(e) => setMonth(e.target.value)}
                        />
                    )}

                    {period === "year" && (
                        <input
                            type="number"
                            value={year}
                            min={2000}
                            max={2100}
                            onChange={(e) => setYear(e.target.value)}
                        />
                    )}
                </div>
            </div>

            {data && (
                <div className={styles.achievementsWrapper}>
                    <div className={styles.statCard}>
                        <h2 className={styles.sectionQuestion}>
                            Perioada: {data.range.start} - {data.range.end}
                        </h2>

                        <div className={styles.statGrid}>
                            <div className={styles.statCard}>
                                <div className={styles.statValue}>🔥 {data.streakDays}</div>
                                <div className={styles.statLabel}>Zile active</div>
                            </div>

                            <div className={styles.statCard}>
                                <div className={styles.statValue}>📚 {data.counts.journals}</div>
                                <div className={styles.statLabel}>Jurnale</div>
                            </div>

                            <div className={styles.statCard}>
                                <div className={styles.statValue}>🌞 0</div>
                                <div className={styles.statLabel}>Explorare emoții</div>
                            </div>

                            <div className={styles.statCard}>
                                <div className={styles.statValue}>🧘 {data.counts.meditation}</div>
                                <div className={styles.statLabel}>Meditații</div>
                            </div>

                            <div className={styles.statCard}>
                                <div className={styles.statValue}>⚖️ {data.counts.quizCompleted}</div>
                                <div className={styles.statLabel}>Quiz-uri </div>
                            </div>
                        </div>
                    </div>

                    <div className={styles.statCard}>
                        <h2 className={styles.sectionQuestion}>
                            Goals (x{data.goals.factorWeeks} săptămâni)
                        </h2>

                        <div className={styles.statSection}>
                            {[
                                { label: "Jurnal", g: data.goals.journalStatus },
                                { label: "Emoții", g: data.goals.emotionalStatus },
                                { label: "Meditație", g: data.goals.meditationStatus },
                                { label: "Quiz", g: data.goals.quizStatus },
                            ].map(({ label, g }) => {
                                const pct = g.target > 0
                                    ? Math.min(100, (g.actual / g.target) * 100)
                                    : 0;

                                return (
                                    <div key={label} className={styles.goalRow}>
                                        <div className={styles.goalHeader}>
                                            <span>{label}</span>
                                            <span>{g.actual} / {g.target}</span>
                                        </div>

                                        <div className={styles.goalBar}>
                                            <div
                                                className={`${styles.goalProgress} ${styles[`goal-met`]}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className={styles.achievementMessage}>
                        {data.message}
                    </div>
                </div>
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
