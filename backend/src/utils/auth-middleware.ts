import { Request, Response, NextFunction } from 'express';
import { firebaseAdmin } from '../services/firebase-admin';

export interface AuthenticatedRequest extends Request {
  requestId?: string;
  user?: {
    uid: string;
    email: string;
    email_verified: boolean;
  };
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        error: 'Access denied',
        message: 'No authentication token provided'
      });
      return;
    }

    // Verify token with Firebase Admin
    const verification = await firebaseAdmin.verifyToken(token);

    if (!verification.valid) {
      res.status(401).json({
        error: 'Access denied',
        message: verification.error || 'Invalid authentication token'
      });
      return;
    }

    // Add user info to request
    req.user = verification.user;
    next();

  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      error: 'Authentication error',
      message: 'Internal server error during authentication'
    });
  }
};

// Optional authentication middleware (doesn't block if Firebase is not configured)
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    // If no token provided, continue without authentication
    if (!token) {
      next();
      return;
    }

    // If Firebase Admin is not initialized, continue without verification
    if (!firebaseAdmin.isInitialized()) {
      console.warn('Firebase Admin not initialized - skipping server-side auth verification');
      next();
      return;
    }

    // Verify token if provided
    const verification = await firebaseAdmin.verifyToken(token);

    if (verification.valid) {
      req.user = verification.user;
    } else {
      console.warn('Token verification failed:', verification.error);
      // Don't block the request, just log the warning
    }

    next();

  } catch (error) {
    console.error('Optional auth middleware error:', error);
    // Don't block the request on auth errors in optional mode
    next();
  }
};

// Middleware to check if user is authenticated (for protected routes)
export const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  // If Firebase Admin is not initialized, skip auth requirement
  if (!firebaseAdmin.isInitialized()) {
    console.warn('Firebase Admin not initialized - skipping auth requirement');
    next();
    return;
  }

  if (!req.user) {
    res.status(401).json({
      error: 'Authentication required',
      message: 'You must be logged in to access this resource'
    });
    return;
  }
  next();
};