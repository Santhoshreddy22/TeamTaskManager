import Project from '../models/Project.js';
import Task from '../models/Task.js';

async function loadProjectForTask(projectId, user) {
  const project = await Project.findById(projectId);
  if (!project) return null;
  const allowed =
    user.role === 'Admin' ||
    project.owner.equals(user._id) ||
    project.members.some((member) => member.equals(user._id));
  return allowed ? project : false;
}

export async function listTasks(req, res, next) {
  try {
    const projectQuery =
      req.user.role === 'Admin'
        ? {}
        : { $or: [{ owner: req.user._id }, { members: req.user._id }] };
    const projects = await Project.find(projectQuery).select('_id');
    const projectIds = projects.map((project) => project._id);
    const query = { project: { $in: projectIds } };

    if (req.query.project) query.project = req.query.project;
    if (req.query.status) query.status = req.query.status;
    if (req.user.role !== 'Admin' && req.query.mine === 'true') query.assignedTo = req.user._id;

    const tasks = await Task.find(query)
      .populate('project', 'name')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role')
      .sort({ dueDate: 1 });
    res.json(tasks);
  } catch (error) {
    next(error);
  }
}

export async function createTask(req, res, next) {
  try {
    const { title, description, project, assignedTo, status, priority, dueDate } = req.body;
    if (!title || !project || !assignedTo || !dueDate) {
      res.status(400);
      throw new Error('Title, project, assignee, and due date are required');
    }

    const allowedProject = await loadProjectForTask(project, req.user);
    if (allowedProject === null) {
      res.status(404);
      throw new Error('Project not found');
    }
    if (!allowedProject) {
      res.status(403);
      throw new Error('You do not have access to this project');
    }

    const memberIds = allowedProject.members.map((member) => member.toString());
    if (!memberIds.includes(assignedTo) && !allowedProject.owner.equals(assignedTo)) {
      res.status(400);
      throw new Error('Assignee must belong to the project team');
    }

    const task = await Task.create({
      title,
      description,
      project,
      assignedTo,
      status,
      priority,
      dueDate,
      createdBy: req.user._id
    });

    const populated = await task.populate([
      { path: 'project', select: 'name' },
      { path: 'assignedTo', select: 'name email role' },
      { path: 'createdBy', select: 'name email role' }
    ]);
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
}

export async function updateTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    const allowedProject = await loadProjectForTask(task.project, req.user);
    if (!allowedProject) {
      res.status(403);
      throw new Error('You do not have access to this task');
    }

    const memberCanOnlyChangeStatus = req.user.role !== 'Admin' && !task.createdBy.equals(req.user._id);
    if (memberCanOnlyChangeStatus) {
      task.status = req.body.status ?? task.status;
    } else {
      task.title = req.body.title ?? task.title;
      task.description = req.body.description ?? task.description;
      task.assignedTo = req.body.assignedTo ?? task.assignedTo;
      task.status = req.body.status ?? task.status;
      task.priority = req.body.priority ?? task.priority;
      task.dueDate = req.body.dueDate ?? task.dueDate;
    }

    await task.save();
    const populated = await task.populate([
      { path: 'project', select: 'name' },
      { path: 'assignedTo', select: 'name email role' },
      { path: 'createdBy', select: 'name email role' }
    ]);
    res.json(populated);
  } catch (error) {
    next(error);
  }
}

export async function deleteTask(req, res, next) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    if (req.user.role !== 'Admin' && !task.createdBy.equals(req.user._id)) {
      res.status(403);
      throw new Error('Only Admins or task creators can delete tasks');
    }

    await task.deleteOne();
    res.json({ message: 'Task deleted' });
  } catch (error) {
    next(error);
  }
}
