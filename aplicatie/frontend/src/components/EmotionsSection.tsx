import { useEffect, useState, useMemo } from "react";
import styles from "../styles/JournalPage.module.css";
import {
    getJournalEmotionsSummary,
    getQuizEmotionsSummary,
    getCombinedEmotionsSummary,
    type EmotionFilters
} from "../api/emotions.ts";

const EMOTION_CONFIG: Record<string, { label: string; color: string; desc: string }> = {
    joy: { label: "Bucurie", color: "#eed95c", desc: "O energie luminoasă și expansivă." },
    sadness: { label: "Tristețe", color: "#4697ce", desc: "Reflecție interioară și sensibilitate." },
    anger: { label: "Furie", color: "#ee6060", desc: "Energie intensă care cere schimbare." },
    fear: { label: "Frica", color: "#8469e5", desc: "Stare de alertă și nevoie de siguranță." },
    surprise: { label: "Surpriză", color: "#cf68d2", desc: "Deschidere către neprevăzut." },
    trust: { label: "Încredere", color: "#46cb46", desc: "Siguranță de sine, acceptare și conexiune." },
    neutral: { label: "Neutru", color: "rgb(213,210,207)", desc: "Calm și stabilitate." }
};

type DataSource = 'combined' | 'journal' | 'quiz';
type PeriodType = 'all' | 'day' | 'week' | 'month';

function todayISO() {
    return new Date().toISOString().slice(0, 10);
}

function monthISO() {
    return new Date().toISOString().slice(0, 7);
}

export default function EmotionsSection() {
    const [stats, setStats] = useState<Record<string, number>>({
        joy: 0, sadness: 0, anger: 0, fear: 0, surprise: 0, trust: 0, neutral: 0
    });

    const [loading, setLoading] = useState(true);
    const [dataSource, setDataSource] = useState<DataSource>('combined');
    const [periodType, setPeriodType] = useState<PeriodType>('all');

    const [selectedDay, setSelectedDay] = useState<string>(todayISO());
    const [selectedWeek, setSelectedWeek] = useState<string>(todayISO());
    const [selectedMonth, setSelectedMonth] = useState<string>(monthISO());

    const getWeekRange = (date: string): { startDate: string; endDate: string } => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);

        const monday = new Date(d.setDate(diff));
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        return {
            startDate: monday.toISOString().split('T')[0],
            endDate: sunday.toISOString().split('T')[0]
        };
    };

    const getMonthRange = (monthStr: string): { startDate: string; endDate: string } => {
        const [year, month] = monthStr.split('-').map(Number);
        const firstDay = new Date(year, month - 1, 1);
        const lastDay = new Date(year, month, 0);

        return {
            startDate: firstDay.toISOString().split('T')[0],
            endDate: lastDay.toISOString().split('T')[0]
        };
    };

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);

            let filters: EmotionFilters = {};

            if (periodType === 'day') {
                filters.startDate = selectedDay;
                filters.endDate = selectedDay;
            } else if (periodType === 'week') {
                const { startDate, endDate } = getWeekRange(selectedWeek);
                filters.startDate = startDate;
                filters.endDate = endDate;
            } else if (periodType === 'month') {
                const { startDate, endDate } = getMonthRange(selectedMonth);
                filters.startDate = startDate;
                filters.endDate = endDate;
            }

            const [journalData, quizData] = await Promise.all([
                getJournalEmotionsSummary(filters),
                getQuizEmotionsSummary(filters)
            ]);

            const journalHasData = Object.values(journalData).some(v => v > 0);
            const quizHasData = Object.values(quizData).some(v => v > 0);

            let data;
            if (dataSource === 'combined') {
                if (journalHasData && quizHasData) {
                    data = await getCombinedEmotionsSummary(filters);
                } else {
                    data = {
                        joy: 0, sadness: 0, anger: 0, fear: 0,
                        surprise: 0, trust: 0, neutral: 0
                    };
                }
            } else if (dataSource === 'journal') {
                data = journalData;
            } else {
                data = quizData;
            }

            setStats(data);
            setLoading(false);
        };

        loadData();
    }, [dataSource, periodType, selectedDay, selectedWeek, selectedMonth]);

    const hasData = useMemo(() => {
        const total = Object.values(stats).reduce((a, b) => a + b, 0);
        return total > 0;
    }, [stats]);

    const sortedEmotions = useMemo(() => {
        return Object.entries(stats)
            .sort(([, a], [, b]) => b - a)
            .map(([key, value]) => ({
                key,
                value,
                ...EMOTION_CONFIG[key]
            }));
    }, [stats]);

    const primary = sortedEmotions[0];
    const secondary = sortedEmotions[1];

    const getInsightMessage = () => {
        if (!primary) return null;

        const pLabel = primary.label.toLowerCase();
        const sLabel = secondary ? secondary.label.toLowerCase() : "";

        const heavyEmotions = ["sadness", "fear", "anger"];
        const lightEmotions = ["joy", "trust", "surprise"];

        if (secondary && secondary.value > 0.15) {
            return (
                <>
                    Textele tale dezvăluie o lume interioară complexă, unde <strong>{pLabel}</strong> se împletește cu <strong>{sLabel}</strong>.
                    Este perfect normal să simți acest contrast, înseamnă că procesezi lucrurile profund.
                    <br/><br/>
                    Dacă simți că balanța înclină spre o zonă dificilă, te încurajez să folosești <strong>Nova te întreabă</strong>.
                </>
            );
        }

        if (heavyEmotions.includes(primary.key)) {
            return (
                <>
                    Pari să traversezi o perioadă marcată de <strong>{pLabel}</strong>. Vreau să știi că această emoție nu este un inamic, ci un mesager care îți spune că inima ta are nevoie de grijă.
                    <br/><br/>
                    Pentru a transforma această stare în claritate, încearcă să răspunzi la întrebările din <strong>Nova te întreabă</strong>.
                </>
            );
        }

        if (lightEmotions.includes(primary.key)) {
            return (
                <>
                    Radiezi o stare de <strong>{pLabel}</strong> care se simte în fiecare cuvânt scris! Este un moment minunat pentru a construi și a te bucura de prezent.
                    <br/><br/>
                    Folosește acest momentum. Prin <strong>Nova te întreabă</strong>, poți descoperi ce anume îți alimentează această stare de bine.
                </>
            );
        }

        return (
            <>
                Te afli într-o zonă de <strong>{pLabel}</strong> și stabilitate. Este un punct de plecare excelent, o "pânză albă" pentru orice îți propui.
                <br/><br/>
                Dacă simți nevoia de mai multă profunzime sau scânteie, <strong>Nova te întreabă</strong> te poate ajuta să explorezi noi perspective.
            </>
        );
    };
    if (loading) return <div className={styles.sectionCenter}><p>Se analizează frecvențele...</p></div>;

    return (
        <div className={styles.achievementsWrapper}>
            <h1 className={styles.sectionTitle}>
                <span>✨</span> Explorare Emoții
            </h1>
            <p className={styles.sectionSubtitle}>
                Analiza sentimentelor extrase din jurnalele și răspunsurile tale.
            </p>

            <div className={styles.historyTabs}>
                <button
                    className={`${styles.tabButton} ${dataSource === 'journal' ? styles.tabActive : ''}`}
                    onClick={() => setDataSource('journal')}
                >
                    Jurnal
                </button>
                <button
                    className={`${styles.tabButton} ${dataSource === 'quiz' ? styles.tabActive : ''}`}
                    onClick={() => setDataSource('quiz')}
                >
                    Quiz Nova
                </button>
                <button
                    className={`${styles.tabButton} ${dataSource === 'combined' ? styles.tabActive : ''}`}
                    onClick={() => setDataSource('combined')}
                >
                    Ambele
                </button>
            </div>

            <div className={styles.statCard}>
                <div className={styles.achievementsControls}>
                    <label>Arată intrările din:</label>
                    <select
                        value={periodType}
                        onChange={(e) => setPeriodType(e.target.value as PeriodType)}
                    >
                        <option value="all">Toate datele</option>
                        <option value="day">Zi specifică</option>
                        <option value="week">Săptămână</option>
                        <option value="month">Lună</option>
                    </select>

                    {periodType === 'day' && (
                        <>
                            <label>Selectează ziua:</label>
                            <input
                                type="date"
                                value={selectedDay}
                                onChange={(e) => setSelectedDay(e.target.value)}
                            />
                        </>
                    )}

                    {periodType === 'week' && (
                        <>
                            <label>Selectează săptămâna:</label>
                            <input
                                type="date"
                                value={selectedWeek}
                                onChange={(e) => setSelectedWeek(e.target.value)}
                            />
                        </>
                    )}

                    {periodType === 'month' && (
                        <>
                            <label>Selectează luna:</label>
                            <input
                                type="month"
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(e.target.value)}
                            />
                        </>
                    )}
                </div>
            </div>

            {!hasData ? (
                <div className={styles.emptyStateCard}>
                    <h2 style={{ marginBottom: '15px' }}>Încă nu avem suficiente date</h2>
                    <p style={{ opacity: 0.8, maxWidth: '600px', margin: '0 auto 20px auto' }}>
                        Nova are nevoie de mai multe intrări în jurnal sau răspunsuri la quiz pentru a detecta tiparele tale emoționale.
                        Continuă să scrii și să fii sincer cu tine însuți.
                    </p>
                </div>
            ) : (
                <>
                    <div className={styles.emotionsDashboard}>
                        <div
                            className={styles.emotionMainCard}
                            style={{
                                borderColor: primary.color,
                                boxShadow: `0 0 30px ${primary.color}20`
                            }}
                        >
                            <div className={styles.emotionIcon} style={{ textShadow: `0 0 25px ${primary.color}` }}>
                                ●
                            </div>
                            <h2 style={{ fontSize: '2rem', margin: 0 }}>{primary.label}</h2>
                            <div className={styles.emotionPercentage}>
                                {(primary.value * 100).toFixed(0)}%
                            </div>
                            <p className={styles.emotionDescription}>{primary.desc}</p>
                        </div>

                        <div className={styles.emotionList}>
                            <h3 style={{ marginBottom: '25px', opacity: 0.9 }}>Spectrul tău emoțional</h3>

                            {sortedEmotions.filter(e => e.value > 0.01).slice(0, 5).map((item) => (
                                <div key={item.key} className={styles.emotionBarContainer}>
                                    <div className={styles.emotionBarLabel}>
                                        <span>{item.label}</span>
                                        <span>{(item.value * 100).toFixed(0)}%</span>
                                    </div>
                                    <div className={styles.emotionBarTrack}>
                                        <div
                                            className={styles.emotionBarFill}
                                            style={{
                                                width: `${item.value * 100}%`,
                                                backgroundColor: item.color,
                                                boxShadow: `0 0 10px ${item.color}66`
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={styles.emotionInsight}>
                        <h4 style={{ color: '#b39aff', marginBottom: '10px', fontSize: '1.2rem' }}>
                            Rezonanță AI
                        </h4>
                        <p style={{ fontSize: '1.1rem', lineHeight: '1.6' }}>
                            {getInsightMessage()}
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}
