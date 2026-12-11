import { getStatistiquesSecteurs } from '../services/statistiqueService.js';

export async function getStatsSecteurs(req, res, next) {
  try {
    const stats = await getStatistiquesSecteurs(req.user.id, req.query);
    return res.status(200).json(stats);
  } catch (err) {
    return next(err);
  }
}
