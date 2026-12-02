const { z } = require('zod');

const email = z.string().trim().toLowerCase().email('Enter a valid email');

const register = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50),
  email,
  // bcrypt only uses the first 72 bytes
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});

const login = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

const social = z.object({
  idToken: z.string().min(1, 'idToken is required'),
});

module.exports = { register, login, social };
