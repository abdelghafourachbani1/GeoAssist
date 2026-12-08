import { updateTechnicienDisponibilite,updateTechnicienPosition,} from '../services/technicienService.js';

export async function patchPosition(req, res, next) {
  try {
    const localisation = req.body.localisation ;
    const technicien = await updateTechnicienPosition(req.user.id, localisation);
    return res.status(200).json({ technicien });
  } catch (err) {
    return next(err);
  }
}



export async function patchDisponibilite(req, res, next) {
  try {
    const technicien = await updateTechnicienDisponibilite(
      req.user.id,
      req.body.disponible
    );
    return res.status(200).json({ technicien });
  } catch (err) {
    return next(err);
  }
}