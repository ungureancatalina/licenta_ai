import { useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../styles/LoginPage.module.css";
import StarsBackground from "../components/StarsBackground";
import { register } from "../api/auth";

export default function RegisterPage() {
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const handleRegister = async () => {
        const data = await register(name, email, password);

        if (!data.success) {
            alert(data.error);
            return;
        }

        navigate("/login");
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
                <h1 className={styles.loginTitle}>Creează-ți un cont</h1>

                <div className={styles.inputGroup}>
                    <label>Nume</label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>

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


                <button className={styles.loginButton} onClick={handleRegister}>
                    Creează cont
                </button>

                <p className={styles.switchText}>
                    Ai deja cont? <span onClick={() => navigate("/login")}>Conectează-te</span>
                </p>
            </div>
        </div>
    );
}
