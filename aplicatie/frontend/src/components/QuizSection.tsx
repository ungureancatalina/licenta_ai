import { useEffect, useState } from "react";
import styles from "../styles/JournalPage.module.css";
import Toast from "./Toast";
import { getQuizQuestions, saveQuizAnswers } from "../api/quiz";

type Question = {
    id: number;
    question: string;
};

export default function QuizSection() {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [answers, setAnswers] = useState<string[]>([]);
    const [toast, setToast] = useState<{ message: string; type: "error" | "success" } | null>(null);

    useEffect(() => {
        const loadQuestions = async () => {
            const res = await getQuizQuestions();

            if (!res.success) {
                setToast({ message: res.error, type: "error" });
                return;
            }

            setQuestions(res.questions);
            setAnswers(Array(res.questions.length).fill(""));
        };

        loadQuestions();
    }, []);

    const handleSave = async () => {
        if (answers.some(a => a.trim().length < 3)) {
            setToast({
                message: "Răspunde la toate întrebările (minim 3 caractere).",
                type: "error"
            });
            return;
        }

        const payload = questions.map((q, i) => ({
            question_id: q.id,
            answer: answers[i]
        }));

        setAnswers(Array(questions.length).fill(""));
        setToast({
            message: "Răspunsurile au fost salvate! Analizăm emoțiile...",
            type: "success"
        });

        saveQuizAnswers(payload).catch(() => {
            setToast({
                message: "Eroare la salvare.",
                type: "error"
            });
        });
    };

    return (
        <>
            <h1 className={styles.sectionTitle}>
                <span>✨</span> Nova te întreabă
            </h1>

            {questions.map((q, index) => (
                <div key={q.id} style={{ marginBottom: "40px" }}>
                    <h2 className={styles.sectionQuestion}>{q.question}</h2>

                    <textarea
                        className={styles.textarea}
                        value={answers[index] || ""}
                        onChange={e => {
                            const copy = [...answers];
                            copy[index] = e.target.value;
                            setAnswers(copy);
                        }}
                        placeholder="Răspunsul tău..."
                    />
                </div>
            ))}

            <button className={styles.sectionButton} onClick={handleSave}>
                Salvează răspunsurile
            </button>

            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </>
    );
}
