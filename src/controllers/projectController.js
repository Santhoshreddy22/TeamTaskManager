import Project from '../models/Project.js';
import Task from '../models/Task.js';

function canAccessProject(user, project) {
  return (
    user.role === 'Admin' ||
    project.owner.equals(user._id) ||
    project.members.some((member) => member.equals(user._id))
  );
}

export async function listProjects(req, res, next) {
  try {
    const query =
      req.user.role === 'Admin'
        ? {}
        : { $or: [{ owner: req.user._id }, { members: req.user._id }] };
    const projects = await Project.find(query)
      .populate('owner', 'name email role')
      .populate('members', 'name email role')
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    next(error);
  }
}

export async function createProject(req, res, next) {
  try {
    const { name, description, members = [] } = req.body;
    if (!name) {
      res.status(400);
      throw new Error('Project name is required');
    }

    const uniqueMembers = [...new Set([req.user._id.toString(), ...members])];
    const project = await Project.create({
      name,
      description,
      owner: req.user._id,
      members: uniqueMembers
    });

    const populated = await project.populate([
      { path: 'owner', select: 'name email role' },
      { path: 'members', select: 'name email role' }
    ]);
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
}

export async function updateProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    if (req.user.role !== 'Admin' && !project.owner.equals(req.user._id)) {
      res.status(403);
      throw new Error('Only Admins or project owners can update projects');
    }

    project.name = req.body.name ?? project.name;
    project.description = req.body.description ?? project.description;
    if (Array.isArray(req.body.members)) {
      project.members = [...new Set([project.owner.toString(), ...req.body.members])];
    }

    await project.save();
    const populated = await project.populate([
      { path: 'owner', select: 'name email role' },
      { path: 'members', select: 'name email role' }
    ]);
    res.json(populated);
  } catch (error) {
    next(error);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    if (req.user.role !== 'Admin' && !project.owner.equals(req.user._id)) {
      res.status(403);
      throw new Error('Only Admins or project owners can delete projects');
    }

    await Task.deleteMany({ project: project._id });
    await project.deleteOne();
    res.json({ message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email role')
      .populate('members', 'name email role');
    if (!project) {
      res.status(404);
      throw new Error('Project not found');
    }

    if (!canAccessProject(req.user, project)) {
      res.status(403);
      throw new Error('You do not have access to this project');
    }

    res.json(project);
  } catch (error) {
    next(error);
  }
}
