import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware";
import { getAchievementsSummary } from "../controller/achievementsController";

const router = Router();

router.get("/summary", requireAuth, getAchievementsSummary);

export default router;
