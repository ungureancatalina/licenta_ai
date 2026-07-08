import { useState } from "react";
import styles from "../styles/JournalPage.module.css";
import Sidebar from "../components/Sidebar";
import StarsBackground from "../components/StarsBackground";
import QuizSection from "../components/QuizSection";
import {useSearchParams} from "react-router-dom";
import JournalSection from "../components/JournalSection.tsx";
import MeditateSection from "../components/MeditateSection.tsx";
import ProfileSection from "../components/ProfileSection.tsx";
import AchievementsSection from "../components/AchievementsSection.tsx";
import HistorySection from "../components/HistorySection.tsx";
import EmotionsSection from "../components/EmotionsSection.tsx";
import UniverseSection from "../components/UniverseSection.tsx";

export default function JournalPage() {

    const [searchParams] = useSearchParams();
    const initialSection = searchParams.get("section") || "journal";
    const [section, setSection] = useState(initialSection);
    const isUniverseSection = section === "constellation";


    return (
        <div className={styles.page}>
            {!isUniverseSection && <StarsBackground id="journalStars" />}
            <Sidebar section={section} setSection={setSection} />

            <div className={isUniverseSection ? styles.contentFullscreen : styles.content}>
                {section === "profile" && <ProfileSection />}
                {section === "journal" && <JournalSection />}
                {section === "quiz" && <QuizSection />}
                {section === "meditate" && <MeditateSection />}
                {section === "constellation" && <UniverseSection/>}
                {section === "history" && <HistorySection />}
                {section === "emotions" && <EmotionsSection />}
                {section === "achievements" && <AchievementsSection />}
            </div>
        </div>
    );
}
