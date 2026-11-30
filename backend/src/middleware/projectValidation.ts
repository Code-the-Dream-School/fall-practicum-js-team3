import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { validateDesign, type DesignInput } from '../validation/projectDesign';

export interface CreateProjectBody {
  name: string;
  design: DesignInput;
}

const reject = (res: Response, message: string): void => {
  res.status(400).json({ error: { code: 'VALIDATION_ERROR', message } });
};

export const validateCreateProjectBody = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const body: unknown = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    reject(res, 'A JSON object with name and design is required.');
    return;
  }

  const raw = body as Record<string, unknown>;
  if (typeof raw.name !== 'string' || raw.name.trim().length < 1 || raw.name.trim().length > 100) {
    reject(res, 'name must be 1 to 100 characters.');
    return;
  }

  const designResult = validateDesign(raw.design);
  if (!designResult.valid) {
    if (designResult.code === 'SHAPE_LIMIT_REACHED') {
      res.status(409).json({ error: { code: designResult.code, message: designResult.message } });
      return;
    }
    reject(res, designResult.message);
    return;
  }

  // Keep only fields the create contract accepts. In particular, owner is never
  // copied from client input; the controller reads it from the verified JWT.
  req.body = { name: raw.name.trim(), design: raw.design as DesignInput } satisfies CreateProjectBody;
  next();
};

export const validateProjectId = (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
): void => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    reject(res, 'id must be a valid project id.');
    return;
  }

  next();
};
