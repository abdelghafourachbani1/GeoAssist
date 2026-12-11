import { validationResult } from "express-validator";
import { AppError } from "../utils/AppError.js";

export function validateRequest(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((e) => e.msg);
    return next(new AppError(400, details.join('; ')));
  }
  return next();
}