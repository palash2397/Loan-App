import express from 'express';
const router = express.Router();

import { verifyAdmin } from "../../middleware/admin/auth.js";
import {
  createTerms,
  getActiveTerms,
  getAllTerms,
  updateTerms
} from '../../controller/admin/termsController.js';

// Admin routes (protected)
router.post('/create', verifyAdmin, createTerms);
router.put('/:id', verifyAdmin, updateTerms);

// Public route for active terms
router.get('/all',  getAllTerms);
router.get('/active', getActiveTerms);

export default router;