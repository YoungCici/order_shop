import jwt from 'jsonwebtoken';
import config from '../config/config.js';

export const authenticate = async (ctx, next) => {
  try {
    const token = ctx.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      ctx.status = 401;
      ctx.body = {
        success: false,
        message: 'No token provided',
      };
      return;
    }

    const decoded = jwt.verify(token, config.jwt.secret);
    ctx.state.user = decoded;
    await next();
  } catch (error) {
    ctx.status = 401;
    ctx.body = {
      success: false,
      message: 'Invalid or expired token',
    };
  }
};
