import { useEffect, useState } from "react";
import styles from "../styles/JournalPage.module.css";
import nova from "../assets/nova.png";

type NovaMessage = {
    text: string;
};

type NovaPhase = "intro" | "center" | "idle";

export default function NovaCompanion() {
    const [message, setMessage] = useState<NovaMessage | null>(null);
    const [phase, setPhase] = useState<NovaPhase>("intro");
    const [showOverlay, setShowOverlay] = useState(true);

    useEffect(() => {
        const runSequence = async () => {
            try {
                const res = await fetch("http://localhost:4000/api/nova-message");
                const data = await res.json();
                setMessage(data);
            } catch {
                setMessage({ text: "Nova e aici cu tine" });
            }
            setTimeout(() => setPhase("center"), 800);
            setTimeout(() => {
                setPhase("idle");
                setShowOverlay(false);
            }, 5000);
        };
        runSequence();
    }, []);


    return (
        <>
            {showOverlay && <div
                className={`${styles.novaOverlay} ${
                    !showOverlay ? styles.hidden : ""
                }`}
            />}

            <div className={`${styles.novaWrapper} ${styles[phase]}`}>
                <div className={styles.novaContent}>
                    <img
                        src={nova}
                        alt="Nova"
                        className={styles.novaFloating}
                    />

                    {phase === "center" && message && (
                        <div className={styles.novaCenterMessage}>
                            {message.text}
                        </div>
                    )}
                </div>
            </div>

        </>
    );
}
