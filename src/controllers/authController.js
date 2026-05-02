import User from '../models/User.js';
import { sendAuthUser } from '../utils/token.js';

export async function signup(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Name, email, and password are required');
    }

    const exists = await User.findOne({ email });
    if (exists) {
      res.status(409);
      throw new Error('Email is already registered');
    }

    const userCount = await User.countDocuments();
    const user = await User.create({
      name,
      email,
      password,
      role: userCount === 0 ? 'Admin' : 'Member'
    });

    res.status(201);
    sendAuthUser(res, user);
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400);
      throw new Error('Email and password are required');
    }

    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    sendAuthUser(res, user);
  } catch (error) {
    next(error);
  }
}

export async function me(req, res) {
  res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role
  });
}
