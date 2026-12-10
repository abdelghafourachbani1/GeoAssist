import {createIntervention,getInterventionDetail,listUserInterventions , findNearbyOpenInterventions , demarrerIntervention , cloturerIntervention} from '../services/interventionService.js';

export async function postIntervention(req, res, next) {
  try {
    const intervention = await createIntervention(req.user.id, req.body);
    return res.status(201).json({ intervention });
  } catch (err) {
    return next(err);
  } 
}

export async function getInterventions(req, res, next) {
  try {
    const interventions = await listUserInterventions(req.user, req.query);
    return res.status(200).json({ interventions });
  } catch (err) {
    return next(err);
  }
}

export async function getInterventionById(req, res, next) {
  try {
    const intervention = await getInterventionDetail(req.user, req.params.id);
    return res.status(200).json({ intervention });
  } catch (err) {
    return next(err);
  }
}

export async function getProchesInterventions(req, res, next) {
  try {
    const interventions = await findNearbyOpenInterventions(req.user.id, req.query.rayon);
    return res.status(200).json({ interventions });
  } catch (err) {
    return next(err);
  }
}

export async function patchDemarrer(req, res, next) {
  try {
    const intervention = await demarrerIntervention(req.user.id, req.params.id);
    return res.status(200).json({ intervention });
  } catch (err) {
    return next(err);
  }
}

export async function patchCloturer(req, res, next) {
  try {
    const intervention = await cloturerIntervention(req.user.id, req.params.id);
    return res.status(200).json({ intervention });
  } catch (err) {
    return next(err);
  }
}

