import express from 'express';
import { listUsers, updateRole } from '../controllers/userController.js';
import { adminOnly, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, listUsers);
router.patch('/:id/role', protect, adminOnly, updateRole);

export default router;
