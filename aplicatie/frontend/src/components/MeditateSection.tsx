import { useEffect, useState } from "react";
import styles from "../styles/JournalPage.module.css";
import { saveMeditationSession } from "../api/meditation";

export default function MeditateSection() {
    const phases = [
        { label: "Inspiră", duration: 4000 },
        { label: "Ține", duration: 2000 },
        { label: "Expiră", duration: 4000 },
    ];

    const [phaseIndex, setPhaseIndex] = useState(0);
    const [isRunning, setIsRunning] = useState(false);
    const [timeLeft, setTimeLeft] = useState(120000);
    const [showCongrats, setShowCongrats] = useState(false);
    const [hasStarted, setHasStarted] = useState(false);

    useEffect(() => {
        if (!isRunning) return;
        const interval = setInterval(() => {
            setTimeLeft(prev => prev - 1000);
        }, 1000);
        return () => clearInterval(interval);
    }, [isRunning, timeLeft]);

    useEffect(() => {
        if (!isRunning) return;
        const timeout = setTimeout(() => {
            setPhaseIndex(prev => (prev + 1) % phases.length);
        }, phases[phaseIndex].duration);
        return () => clearTimeout(timeout);
    }, [phaseIndex, isRunning]);

    const startSession = async () => {
        if (hasStarted) return;
        setHasStarted(true);
        setTimeLeft(120000);
        setPhaseIndex(0);
        setShowCongrats(false);
        setIsRunning(true);

        const res = await saveMeditationSession();
        console.log("Meditation session saved:", res);
    };

    useEffect(() => {
        if (isRunning && timeLeft <= 0) {
            setIsRunning(false);
            setShowCongrats(true);
            setHasStarted(false);
        }
    }, [timeLeft, isRunning]);

    const formatTime = () => {
        const sec = Math.floor(timeLeft / 1000);
        return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
    };

    return (
        <div className={styles.sectionCenter}>

            <h1 className={styles.sectionTitle}>
                <span>✨</span> Respiră alături de Nova
            </h1>

            {!isRunning && !showCongrats && (
                <>
                    <p className={styles.sectionSubtitle}>
                        Sesiunea durează 2 minute. Apasă pe Start pentru a începe.
                    </p>

                    <button className={styles.sectionButton} onClick={startSession}>
                        Start
                    </button>
                </>
            )}

            {isRunning && (
                <>
                    <p className={styles.sectionSubtitle}>
                        Timp rămas: {formatTime()}
                    </p>

                    <h2 className={styles.breathText}>
                        {phases[phaseIndex].label}
                    </h2>

                    <div className={styles.breathCircle}></div>
                </>
            )}

            {showCongrats && (
                <div className={styles.sectionCenter}>
                    <h2 className={styles.breathText}>Felicitări!</h2>
                    <p className={styles.sectionSubtitle}>
                        Ai terminat sesiunea de respirație cu Nova.
                    </p>

                    <button className={styles.sectionButton} onClick={startSession}>
                        Începe din nou
                    </button>
                </div>
            )}

        </div>
    );
}
