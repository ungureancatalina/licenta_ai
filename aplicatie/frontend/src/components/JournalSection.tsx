import styles from "../styles/JournalPage.module.css";
import {useState} from "react";
import Toast from "./Toast.tsx";
import { authFetch } from "../api/auth";

export default function JournalSection() {

    const [content, setContent] = useState("");
    const [toastMessage, setToastMessage] = useState<{message: string; type: "error" | "success"} | null>(null);

    const handleSave = async () => {
        if (content.trim().length < 10) {
            setToastMessage({
                message: "Scrie minim 10 caractere.",
                type: "error"
            });
            return;
        }

        const textToSend = content;
        setContent("");
        setToastMessage({
            message: "Jurnal salvat cu succes!",
            type: "success"
        });

        authFetch("/journal", {
            method: "POST",
            body: JSON.stringify({ content: textToSend })
        }).catch(() => {
            setToastMessage({
                message: "Eroare la salvare.",
                type: "error"
            });
        });
    };


    return (
        <>
            <h1 className={styles.sectionTitle}>
                <span>✨</span> Scrie în jurnalul tău stelar
            </h1>

            <p className={styles.sectionSubtitle}>
                Un loc sigur unde îți poți așterne gândurile, emoțiile și momentele importante ale zilei.
            </p>

            <textarea
                className={`${styles.textarea} ${styles.journalTextarea}`}
                placeholder="Scrie aici ceea ce simți..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
            ></textarea>

            <button className={styles.sectionButton} onClick={handleSave}>
                Salvează în jurnal
            </button>
            {toastMessage && (
                <Toast
                    message={toastMessage.message}
                    type={toastMessage.type}
                    onClose={() => setToastMessage(null)}
                />
            )}
        </>
    );
}
