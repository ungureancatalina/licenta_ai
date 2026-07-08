import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import styles from "../styles/LoginPage.module.css";
import StarsBackground from "../components/StarsBackground";
import { login } from "../api/auth";
import Toast from "../components/Toast";

export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.redirectTo || "/journal";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [toastMessage, setToastMessage] = useState<{message: string; type: "error" | "success"} | null>(null);

    const handleLogin = async () => {
        const data = await login(email, password);

        if (!data.success) {
            setToastMessage({message: data.error!, type: "error"});
            return;
        }
        setToastMessage({ message: "Autentificat!", type: "success" });

        localStorage.setItem("token", data.token!);
        navigate(redirectTo);
    };

    const revealPassword = () => {
        setShowPassword(true);

        setTimeout(() => {
            setShowPassword(false);
        }, 5000);
    };


    return (
        <div className={styles.loginPage}>
            <StarsBackground />

            <div className={styles.loginCard}>
                <h1 className={styles.loginTitle}>Bine ai venit</h1>

                <div className={styles.inputGroup}>
                    <label>Email</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                <div className={styles.inputGroup}>
                    <label>Parola</label>

                    <div className={styles.passwordWrapper}>
                        <input
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />

                        <button
                            type="button"
                            className={styles.showPasswordButton}
                            onClick={revealPassword}
                        >
                             Afișează
                        </button>
                    </div>
                </div>

                <button className={styles.loginButton} onClick={handleLogin}>
                    Conectează-te
                </button>

                <p className={styles.switchText}>
                    Nu ai cont? <span onClick={() => navigate("/register")}>Creează unul</span>
                </p>
            </div>
            {toastMessage && (
                <Toast
                    message={toastMessage.message}
                    type={toastMessage.type}
                    onClose={() => setToastMessage(null)}
                />
            )}
        </div>
    );
}
