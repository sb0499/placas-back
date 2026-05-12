import { Request, Response, NextFunction } from 'express';

export const requireApiKey = (req: Request, res: Response, next: NextFunction): void => {
  const apiKey = req.headers['x-api-key'];
  const validApiKey = process.env.URBAPARK_API_KEY;

  if (!apiKey || apiKey !== validApiKey) {
    res.status(401).json({ error: 'Unauthorized. API Key inválida o no proporcionada.' });
    return;
  }

  next();
};
