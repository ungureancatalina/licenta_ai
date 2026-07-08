import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware";
import { saveMeditationSession } from "../controller/meditationController";

const router = Router();

router.post("/complete", requireAuth, saveMeditationSession);

export default router;
