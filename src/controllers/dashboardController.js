import Project from '../models/Project.js';
import Task from '../models/Task.js';

export async function getDashboard(req, res, next) {
  try {
    const projectQuery =
      req.user.role === 'Admin'
        ? {}
        : { $or: [{ owner: req.user._id }, { members: req.user._id }] };
    const projects = await Project.find(projectQuery).select('_id');
    const projectIds = projects.map((project) => project._id);
    const taskQuery = { project: { $in: projectIds } };
    const now = new Date();

    const [totalTasks, todo, inProgress, done, overdue, recentTasks] = await Promise.all([
      Task.countDocuments(taskQuery),
      Task.countDocuments({ ...taskQuery, status: 'Todo' }),
      Task.countDocuments({ ...taskQuery, status: 'In Progress' }),
      Task.countDocuments({ ...taskQuery, status: 'Done' }),
      Task.countDocuments({ ...taskQuery, status: { $ne: 'Done' }, dueDate: { $lt: now } }),
      Task.find(taskQuery)
        .populate('project', 'name')
        .populate('assignedTo', 'name email role')
        .sort({ updatedAt: -1 })
        .limit(6)
    ]);

    res.json({
      totalProjects: projects.length,
      totalTasks,
      status: { todo, inProgress, done },
      overdue,
      recentTasks
    });
  } catch (error) {
    next(error);
  }
}
