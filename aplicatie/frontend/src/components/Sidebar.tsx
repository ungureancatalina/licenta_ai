import { useNavigate } from "react-router-dom";
import styles from "../styles/JournalPage.module.css";
import nova from "../assets/nova.png";
import {logout} from "../api/auth.ts";

interface SidebarProps {
    section: string;
    setSection: (value: string) => void;
}

export default function Sidebar({ section, setSection }: SidebarProps) {

    const navigate = useNavigate();

    const btn = (name: string, label: string) => (
        <button
            className={section === name ? styles.active : ""}
            onClick={() => setSection(name)}
        >
            {label}
        </button>
    );

    return (
        <div className={styles.sidebar}>
            <div className={styles.logoBox}>
                <img src={nova} className={styles.logoImg} alt="Nova" />
                <h2>Nova</h2>
            </div>

            <button onClick={() => navigate("/")}>
                Acasă
            </button>

            {btn("profile", "Profilul meu")}
            {btn("journal", "Scrie în jurnal")}
            {btn("meditate", "Meditează")}
            {btn("quiz", "Nova te întreabă")}
            {btn("constellation", "Constelația emoțiilor")}
            {btn("history", "Istoric jurnal")}
            {btn("emotions", "Explorare emoții")}
            {btn("achievements", "Realizări")}
            <button
                onClick={() => {
                    logout();
                    navigate("/");
                }}>
                Logout
            </button>
        </div>
    );
}
