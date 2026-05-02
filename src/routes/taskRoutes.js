import express from 'express';
import { createTask, deleteTask, listTasks, updateTask } from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(protect, listTasks).post(protect, createTask);
router.route('/:id').patch(protect, updateTask).delete(protect, deleteTask);

export default router;
