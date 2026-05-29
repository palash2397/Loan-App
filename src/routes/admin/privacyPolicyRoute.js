import express from 'express';
import { verifyAdmin } from "../../middleware/admin/auth.js";
import {
    createPrivacyPolicy,
    getActivePrivacyPolicy,
    updatePrivacyPolicy
} from '../../controller/admin/privacyPolicyController.js';
const router = express.Router();

// Protected admin routes - require admin authentication
router.post('/create', verifyAdmin, createPrivacyPolicy);
router.get('/all', verifyAdmin, getActivePrivacyPolicy);
router.put('/:id', verifyAdmin, updatePrivacyPolicy);

// Public route
router.get('/active', getActivePrivacyPolicy);

export default router;