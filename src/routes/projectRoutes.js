import express from 'express';
import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject
} from '../controllers/projectController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').get(protect, listProjects).post(protect, createProject);
router.route('/:id').get(protect, getProject).patch(protect, updateProject).delete(protect, deleteProject);

export default router;
