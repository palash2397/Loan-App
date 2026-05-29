import express from "express";
const router = express.Router();

import { saveCallLogs, getCallLogs, deleteCallLog } from "../../controller/user/callLogController.js";
import { verifyUser } from "../../middleware/auth.js";

router.post("/", verifyUser, saveCallLogs);
router.get("/", verifyUser, getCallLogs);
router.delete("/:id", verifyUser, deleteCallLog);

export default router;
