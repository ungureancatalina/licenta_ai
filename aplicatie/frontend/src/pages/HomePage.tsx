import { useNavigate } from "react-router-dom";
import styles from "../styles/HomePage.module.css";
import nova from "../assets/nova.png";
import jurnalImg from "../assets/jurnal.png";
import StarsBackground from "../components/StarsBackground.tsx";
import {isAuthenticated} from "../api/auth.ts";

export default function HomePage() {
    const navigate = useNavigate();

    return (
        <div className={styles.homePage}>
            <StarsBackground id="journalStars" />
            <div className={styles.topBar}>
                <div className={styles.heart}>🤍</div>
                <div className={styles.logo}>Nova</div>
            </div>

            <div className={styles.topSection}>
                <img src={nova} alt="Nova" className={styles.astronaut} />
                <h1 className={styles.title}>
                    Explorează emoțiile și descoperă <br />
                    galaxia alături de <span className={styles.novaGlow}>Nova</span>!
                </h1>
            </div>

            <div className={styles.allSection}>
                <div className={styles.allLeft}>
                    <h2>Jurnalul tău stelar</h2>
                    <p>
                        Un spațiu sigur, creat pentru tine.
                        Aici îți poți așterne gândurile, emoțiile și momentele importante ale fiecărei zile.
                        Nova te ajută să descoperi tipare, să înțelegi ce simți și să evoluezi cu blândețe,
                        în propriul tău ritm.
                    </p>
                </div>

                <div className={styles.allRight}>
                    <div
                        className={styles.journalCardImage}
                        onClick={() =>
                            navigate(
                                isAuthenticated()
                                    ? "/journal"
                                    : "/login",
                                { state: { redirectTo: "/journal" } }
                            )
                        }
                    >
                        <img src={jurnalImg} alt="Jurnal" className={styles.journalImage} />
                        <p className={styles.allText}>
                            Apasă aici ca să începi să scrii
                        </p>
                    </div>
                </div>
            </div>

            <div className={styles.allSection}>

                <div className={styles.allLeft}>
                    <h2>Respiră</h2>
                    <p>
                        În spațiul de meditație al lui Nova, găsești exerciții de respirație,
                        ghidare calmă și energie cosmică ce te învăluie cu liniște.
                        Un loc unde mintea se oprește, iar sufletul capătă claritate.
                        Oferă-ți câteva momente pentru a te centra și a respira cu adevărat.
                    </p>
                </div>

                <div className={styles.meditationRight}>
                    <div
                        className={styles.pulseDot}
                        onClick={() =>
                            navigate(
                                isAuthenticated()
                                    ? "/journal?section=meditate"
                                    : "/login",
                                { state: { redirectTo: "/journal?section=meditate" } }
                            )
                        }
                    ></div>
                    <p className={styles.allText}>
                        Intră în modul de meditație
                    </p>
                </div>
            </div>
        </div>
    );
}
