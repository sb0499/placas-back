import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: string;
    localId?: number | null;
  };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Acceso denegado. Token no provisto.' });
    return;
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET as string) as any;
    req.user = verified;
    next();
  } catch (err) {
    res.status(403).json({ error: 'Token inválido.' });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPERADMIN') {
    res.status(403).json({ error: 'Acceso denegado. Se requiere rol ADMIN o SUPERADMIN.' });
    return;
  }
  next();
};

export const requireSuperadmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'SUPERADMIN') {
    res.status(403).json({ error: 'Acceso denegado. Se requiere rol SUPERADMIN.' });
    return;
  }
  next();
};

export const requireAdminOrUrba = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPERADMIN' && req.user?.role !== 'URBA') {
    res.status(403).json({ error: 'Se requieren permisos adecuados para esta acción.' });
    return;
  }
  next();
};
