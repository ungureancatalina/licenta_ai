import { Router } from "express";
import { getNovaMessage } from "../controller/novaController";

const router = Router();

router.get("/", getNovaMessage);

export default router;
