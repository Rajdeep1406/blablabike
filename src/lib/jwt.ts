import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'blablabike_super_secret_key_123!';

export const signToken = (payload: object) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};

export const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};
