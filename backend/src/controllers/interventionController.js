import { createIntervention } from '../services/interventionService.js';

export async function postIntervention(req, res, next) {
  try {
    const intervention = await createIntervention(req.user.id, req.body);
    return res.status(201).json({ intervention });
  } catch (err) {
    return next(err);
  }
}