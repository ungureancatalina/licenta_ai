import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware";
import { getProfileGoals } from "../controller/profileController";
import { updateProfileGoals } from "../controller/profileController";

const router = Router();

router.get("/", requireAuth, getProfileGoals);
router.put("/goals", requireAuth, updateProfileGoals);

export default router;
