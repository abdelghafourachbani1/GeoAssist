import {createIntervention,getInterventionDetail,listUserInterventions , findNearbyOpenInterventions , demarrerIntervention , cloturerIntervention , prendreEnChargeIntervention , changerStatutIntervention , ajouterNoteIntervention} from '../services/interventionService.js';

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

export async function patchPriseEnCharge(req, res, next) {
  try {
    const rayon = req.body?.rayon ?? req.body?.rayonKm;
    const intervention = await prendreEnChargeIntervention(req.user.id, req.params.id, rayon);
    return res.status(200).json({ intervention });
  } catch (err) {
    return next(err);
  }
}

export async function patchStatut(req, res, next) {
  try {
    const intervention = await changerStatutIntervention(req.user.id, req.params.id, req.body?.statut);
    return res.status(200).json({ intervention });
  } catch (err) {
    return next(err);
  }
}

export async function postNote(req, res, next) {
  try {
    const intervention = await ajouterNoteIntervention(req.user, req.params.id, req.body?.texte);
    return res.status(201).json({ intervention });
  } catch (err) {
    return next(err);
  }
}
