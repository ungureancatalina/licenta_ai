import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware";
import {createJournalEntry, getJournals, getEmotionsSummary} from '../controller/journalController';

const router = Router();

router.post("/", requireAuth, createJournalEntry);
router.get("/", requireAuth, getJournals);
router.get("/emotions/summary", requireAuth, getEmotionsSummary);

export default router;
