import Intervention from '../models/Intervention.js';
import Secteur from '../models/Secteur.js';
import Site from '../models/Site.js';
import { AppError } from '../utils/AppError.js';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { isValidGeoPoint } from '../utils/geojson.js';
import { verifierEligibilite, verifierInterventionDansRayon } from './eligibilityService.js';

export async function createIntervention(clientId, { titre, description, siteId, site }) {
  const targetSiteId = siteId || site;
  if (!targetSiteId) {
    throw new AppError(400, 'Site is required');
  }

  const siteDoc = await Site.findById(targetSiteId);
  if (!siteDoc) {
    throw new AppError(404, 'Site not found');
  }

  if (siteDoc.client.toString() !== clientId.toString()) {
    throw new AppError(403, 'Forbidden: site belongs to another client');
  }

  const secteurDoc = await Secteur.findById(siteDoc.secteur);
  if (!secteurDoc || !secteurDoc.actif) {
    throw new AppError(400, 'Cannot create an intervention on an inactive sector');
  }

  const now = new Date();

  const intervention = await Intervention.create({
    titre: String(titre || '').trim(),
    description: String(description || '').trim(),
    client: clientId,
    site: siteDoc._id,
    secteur: secteurDoc._id,
    technicien: null,
    localisation: {
      type: 'Point',
      coordinates: [...siteDoc.localisation.coordinates],
    },
    statut: 'a_prendre_en_charge',
    dateCreation: now,
    dateCloture: null,
    historique: [
      {
        statut: 'a_prendre_en_charge',
        acteur: clientId,
        date: now,
      },
    ],
    notes: [],
  });

  return Intervention.findById(intervention._id)
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .lean();
}

const VALID_STATUSES = ['a_prendre_en_charge', 'affectee', 'en_cours', 'terminee'];

export async function listUserInterventions(user, { statut, secteur } = {}) {
  const filter = user.role === 'client' ? { client: user.id } : { technicien: user.id };

  if (statut !== undefined && statut !== '') {
    if (!VALID_STATUSES.includes(statut)) {
      throw new AppError(400, `Invalid statut filter: ${statut}`);
    }
    filter.statut = statut;
  }

  if (secteur !== undefined && secteur !== '') {
    filter.secteur = secteur;
  }

  return Intervention.find(filter)
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .populate('technicien', 'nom email')
    .sort({ dateCreation: -1 })
    .lean();
}

export async function getInterventionDetail(user, interventionId) {
  const intervention = await Intervention.findById(interventionId)
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .populate('client', 'nom email')
    .populate('technicien', 'nom email')
    .populate('historique.acteur', 'nom role')
    .populate('notes.auteur', 'nom role')
    .lean();

  if (!intervention) {
    throw new AppError(404, 'Intervention not found');
  }

  const isAuthor = user.role === 'client' && intervention.client?._id?.toString() === user.id.toString();

  const isAssignedTech = user.role === 'technicien' && intervention.technicien?._id?.toString() === user.id.toString();

  if (!isAuthor && !isAssignedTech) {
    throw new AppError(403, 'Forbidden: you do not have access to this intervention');
  }

  return intervention;
}

const ACTIVE_INTERVENTION_STATUSES = ['affectee', 'en_cours'];
export async function ajouterNoteIntervention(user, interventionId, contenu) {
  const trimmedContenu = typeof contenu === 'string' ? contenu.trim() : '';
  if (!trimmedContenu) {
    throw new AppError(400, 'Note text is required and cannot be empty');
  }

  const intervention = await Intervention.findById(interventionId);
  if (!intervention) {
    throw new AppError(404, 'Intervention not found');
  }

  const isAuthor =
    user.role === 'client' &&
    intervention.client?.toString() === user.id.toString();

  const isAssignedTech =
    user.role === 'technicien' &&
    intervention.technicien?.toString() === user.id.toString();

  if (!isAuthor && !isAssignedTech) {
    throw new AppError(
      403,
      'Forbidden: only the assigned technician or client author can add notes'
    );
  }

  if (intervention.statut === 'terminee') {
    throw new AppError(
      400,
      'Cannot add notes to a completed intervention (terminee)'
    );
  }

  intervention.notes.push({
    contenu: trimmedContenu,
    auteur: user.id,
    date: new Date(),
  });

  await intervention.save();

  return Intervention.findById(intervention._id)
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .populate('client', 'nom email')
    .populate('technicien', 'nom email')
    .populate('historique.acteur', 'nom role')
    .populate('notes.auteur', 'nom role')
    .lean();
}
export async function findNearbyOpenInterventions(technicienId, rayonInput) {

    const rayon = rayonInput === undefined ? 10 : Number(rayonInput);
    if (!Number.isFinite(rayon) || rayon < 0.1 || rayon > 50) {
        throw new AppError(400, 'rayon must be a number between 0.1 and 50 km');
    }

    const tech = await User.findOne({_id : technicienId , role : 'technicien'}).lean();
    if(!tech){
        throw new AppError(404 , 'technicien not found');
    }
    if(!tech.disponible){
        throw new AppError(403, 'technicien must be available ');
    }
    if(!isValidGeoPoint(tech.localisation)) {
        throw new AppError(400, 'technicien position is not set');
    }

    const hasActiveMission = await Intervention.exists({
        technicien : new mongoose.Types.ObjectId(technicienId),
        statut : {$in : ACTIVE_INTERVENTION_STATUSES},
    });
    if (hasActiveMission) {
        throw new AppError(409, 'Technician already has an active intervention');
    }

    const pipeline = [
        {
        $geoNear: {
            near: {
            type: 'Point',
            coordinates: [...tech.localisation.coordinates],
            },
            distanceField: 'distanceMeters',
            maxDistance: rayon * 1000,
            spherical: true,
            query: { statut: 'a_prendre_en_charge' },
        },
        },
        { $limit: 5 },
        {
        $lookup: {
            from: 'sites',
            localField: 'site',
            foreignField: '_id',
            as: 'siteDoc',
        },
        },
        {
        $unwind: {
            path: '$siteDoc',
            preserveNullAndEmptyArrays: true,
        },
        },
        {
        $lookup: {
            from: 'secteurs',
            localField: 'secteur',
            foreignField: '_id',
            as: 'secteurDoc',
        },
        },
        {
        $unwind: {
            path: '$secteurDoc',
            preserveNullAndEmptyArrays: true,
        },
        },
        {
        $project: {
            _id: 0,
            id: { $toString: '$_id' },
            titre: 1,
            statut: 1,
            siteNom: { $ifNull: ['$siteDoc.nom', ''] },
            secteur: {
            id: { $toString: '$secteurDoc._id' },
            code: '$secteurDoc.code',
            libelle: '$secteurDoc.libelle',
            },
            distanceKm: {
            $round: [{ $divide: ['$distanceMeters', 1000] }, 2],
            },
            localisation: 1,
            dateCreation: 1,
        },
        },
    ];

  return Intervention.aggregate(pipeline);
}

export async function prendreEnChargeIntervention(technicienId, interventionId, rayonKm = 50) {
  const tech = await User.findOne({ _id: technicienId, role: 'technicien' }).lean();
  if (!tech) {
    throw new AppError(404, 'Technician not found');
  }

  const activeMissionsCount = await Intervention.countDocuments({
    technicien: new mongoose.Types.ObjectId(technicienId),
    statut: { $in: ACTIVE_INTERVENTION_STATUSES },
  });

  if (activeMissionsCount > 0) {
    throw new AppError(409, 'Conflict: technician already has an active intervention');
  }

  const intervention = await Intervention.findById(interventionId).lean();
  if (!intervention) {
    throw new AppError(404, 'Intervention not found');
  }

  const eligibility = verifierEligibilite({
    technicien: tech,
    intervention,
    activeMissionsCount,
    rayonKm,
  });

  if (!eligibility.eligible) {
    if (eligibility.reason === 'MISSION_ACTIVE_EXISTANTE') {
      throw new AppError(409, 'Conflict: technician already has an active intervention');
    }
    if (eligibility.reason === 'STATUT_INVALIDE') {
      throw new AppError(409, 'Conflict: intervention is no longer open for assignment');
    }
    throw new AppError(400, `Cannot take charge: ${eligibility.reason}`);
  }

  const geoCheck = await verifierInterventionDansRayon({
    technicien: tech,
    interventionId,
    rayonKm,
  });

  if (!geoCheck.inRange) {
    throw new AppError(400, 'Intervention is outside the allowed radius');
  }

  const now = new Date();

  const claimed = await Intervention.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(interventionId),
      statut: 'a_prendre_en_charge',
      technicien: null,
    },
    {
      $set: {
        statut: 'affectee',
        technicien: new mongoose.Types.ObjectId(technicienId),
      },
      $push: {
        historique: {
          statut: 'affectee',
          acteur: new mongoose.Types.ObjectId(technicienId),
          date: now,
        },
      },
    },
    { new: true }
  )
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .populate('technicien', 'nom email')
    .lean();

  if (!claimed) {
    throw new AppError(409, 'Conflict: intervention was already taken by another technician');
  }

  return claimed;
}

export async function demarrerIntervention(technicienId, interventionId) {
  const intervention = await Intervention.findById(interventionId);
  if (!intervention) {
    throw new AppError(404, 'Intervention not found');
  }

  if (!intervention.technicien || intervention.technicien.toString() !== technicienId.toString() ) {
    throw new AppError(
      403,
      'Forbidden: only the assigned technician can start this intervention'
    );
  }

  if (intervention.statut !== 'affectee') {
    throw new AppError(
      400,
      `Cannot start intervention from status '${intervention.statut}'`
    );
  }

  const now = new Date();
  intervention.statut = 'en_cours';
  intervention.historique.push({ statut: 'en_cours',acteur: technicienId,date: now,});
  await intervention.save();

  return Intervention.findById(intervention._id)
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .populate('client', 'nom email')
    .populate('technicien', 'nom email')
    .populate('historique.acteur', 'nom role')
    .lean();
}  

export async function ajouterNoteIntervention(user, interventionId, contenu) {
  const trimmedContenu = typeof contenu === 'string' ? contenu.trim() : '';
  if (!trimmedContenu) {
    throw new AppError(400, 'Note text is required and cannot be empty');
  }

  const intervention = await Intervention.findById(interventionId);
  if (!intervention) {
    throw new AppError(404, 'Intervention not found');
  }

  const isAuthor = user.role === 'client' && intervention.client?.toString() === user.id.toString();

  const isAssignedTech = user.role === 'technicien' && intervention.technicien?.toString() === user.id.toString();

  if (!isAuthor && !isAssignedTech) {
    throw new AppError(
      403,
      'Forbidden: only the assigned technician or client author can add notes'
    );
  }

  if (intervention.statut === 'terminee') {
    throw new AppError(
      400,
      'Cannot add notes to a completed intervention (terminee)'
    );
  }

  intervention.notes.push({
    contenu: trimmedContenu,
    auteur: user.id,
    date: new Date(),
  });

  await intervention.save();

  return Intervention.findById(intervention._id)
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .populate('client', 'nom email')
    .populate('technicien', 'nom email')
    .populate('historique.acteur', 'nom role')
    .populate('notes.auteur', 'nom role')
    .lean();
}

export async function cloturerIntervention(technicienId, interventionId) {
  const intervention = await Intervention.findById(interventionId);
  if (!intervention) {
    throw new AppError(404, 'Intervention not found');
  }

  if (!intervention.technicien || intervention.technicien.toString() !== technicienId.toString() ) {
    throw new AppError(403,
      'Forbidden: only the assigned technician can close this intervention'
    );
  }

  if (intervention.statut !== 'en_cours') {
    throw new AppError(
      400,
      `Cannot close intervention from status '${intervention.statut}'`
    );
  }

  const now = new Date();
  intervention.statut = 'terminee';
  intervention.dateCloture = now;
  intervention.historique.push({
    statut: 'terminee',
    acteur: technicienId,
    date: now,
  });

  await intervention.save();

  return Intervention.findById(intervention._id)
    .populate('site', 'nom adresse localisation')
    .populate('secteur', 'code libelle actif')
    .populate('client', 'nom email')
    .populate('technicien', 'nom email')
    .populate('historique.acteur', 'nom role')
    .populate('notes.auteur', 'nom role')
    .lean();
}

export async function getInterventionStats(user) {
  const matchStage = user.role === 'client'
      ? { client: new mongoose.Types.ObjectId(user.id) }
      : user.role === 'technicien'
        ? { technicien: new mongoose.Types.ObjectId(user.id) }
        : {};

  const [byStatut, bySecteur, durationStats] = await Promise.all([
    Intervention.aggregate([
      { $match: matchStage },
      { $group: { _id: '$statut', count: { $sum: 1 } } },
    ]),
    Intervention.aggregate([
      { $match: matchStage },
      { $group: { _id: '$secteur', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'secteurs',
          localField: '_id',
          foreignField: '_id',
          as: 'secteurDoc',
        },
      },
      {
        $unwind: {
          path: '$secteurDoc',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          secteurId: { $toString: '$_id' },
          code: { $ifNull: ['$secteurDoc.code', 'NON_DEFINI'] },
          libelle: { $ifNull: ['$secteurDoc.libelle', 'Non défini'] },
          count: 1,
        },
      },
    ]),
    Intervention.aggregate([
      {
        $match: {
          ...matchStage,
          statut: 'terminee',
          dateCloture: { $ne: null },
        },
      },
      {
        $project: {
          startDate: { $ifNull: ['$dateCreation', '$createdAt'] },
          endDate: '$dateCloture',
        },
      },
      {
        $match: {
          startDate: { $ne: null },
        },
      },
      {
        $project: {
          durationHours: {
            $divide: [{ $subtract: ['$endDate', '$startDate'] }, 1000 * 60 * 60],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionHours: { $avg: '$durationHours' },
          completedCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countsByStatut = { a_prendre_en_charge: 0, affectee: 0,en_cours: 0,terminee: 0,};

  for (const row of byStatut) {
    if (row._id && Object.prototype.hasOwnProperty.call(countsByStatut, row._id)) {
      countsByStatut[row._id] = row.count;
    }
  }

  const total = Object.values(countsByStatut).reduce((sum, n) => sum + n, 0);
  const avgResolutionHours = durationStats[0]?.avgResolutionHours
    ? Number(durationStats[0].avgResolutionHours.toFixed(2))
    : 0;

  return {total,byStatut: countsByStatut,bySecteur,avgResolutionHours,};
}

