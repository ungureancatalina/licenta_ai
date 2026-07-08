import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import journalRoutes from "./routes/journalRoutes";
import profileRoutes from "./routes/profileRoutes";
import novaRoutes from "./routes/novaRoutes";
import quizRoutes from "./routes/quizRoutes";
import meditationRoutes from "./routes/meditationRoutes";
import achievementsRoutes from "./routes/achievementsRoutes";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/journal", journalRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/nova-message", novaRoutes);
app.use("/api/quiz", quizRoutes);
app.use("/api/meditation", meditationRoutes);
app.use("/api/achievements", achievementsRoutes);

app.listen(4000, () => {
    console.log("Backend TS running on http://localhost:4000");
});
