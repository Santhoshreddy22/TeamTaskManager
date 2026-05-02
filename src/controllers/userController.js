import User from '../models/User.js';

export async function listUsers(req, res, next) {
  try {
    const users = await User.find().select('-password').sort({ name: 1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
}

export async function updateRole(req, res, next) {
  try {
    const { role } = req.body;
    if (!['Admin', 'Member'].includes(role)) {
      res.status(400);
      throw new Error('Role must be Admin or Member');
    }

    const adminCount = await User.countDocuments({ role: 'Admin' });
    const target = await User.findById(req.params.id);
    if (!target) {
      res.status(404);
      throw new Error('User not found');
    }

    if (target.role === 'Admin' && role === 'Member' && adminCount <= 1) {
      res.status(400);
      throw new Error('At least one Admin is required');
    }

    target.role = role;
    await target.save();
    res.json({ id: target._id, name: target.name, email: target.email, role: target.role });
  } catch (error) {
    next(error);
  }
}
