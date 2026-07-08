import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware";
import {getQuizEmotionsSummary, getQuizHistory, getQuizQuestions, saveQuizAnswers, getAllQuizEmotions} from "../controller/quizController";

const router = Router();

router.get("/questions", requireAuth, getQuizQuestions);
router.post("/", requireAuth, saveQuizAnswers);
router.get("/history", requireAuth, getQuizHistory);
router.get("/emotions/summary", requireAuth, getQuizEmotionsSummary);
router.get('/all-emotions', requireAuth, getAllQuizEmotions);


export default router;
