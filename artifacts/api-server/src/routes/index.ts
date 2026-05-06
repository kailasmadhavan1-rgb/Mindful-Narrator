import { Router, type IRouter } from "express";
import healthRouter from "./health";
import lifeAreasRouter from "./lifeAreas";
import gratitudeRouter from "./gratitude";
import storiesRouter from "./stories";
import affirmationsRouter from "./affirmations";
import voiceRouter from "./voice";
import dashboardRouter from "./dashboard";
import openaiRouter from "./openai";
import voiceBotRouter from "./voiceBot";
import progressRouter from "./progress";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(lifeAreasRouter);
router.use(gratitudeRouter);
router.use(storiesRouter);
router.use(affirmationsRouter);
router.use(voiceRouter);
router.use(dashboardRouter);
router.use(openaiRouter);
router.use(voiceBotRouter);
router.use(progressRouter);
router.use(notificationsRouter);

export default router;
