import express from "express";
const router = express.Router();
import { deviceInformation } from "../../controller/user/deviceInformationController.js";
import { verifyUser } from "../../middleware/auth.js";


router.post("/", verifyUser, deviceInformation);

export default router;