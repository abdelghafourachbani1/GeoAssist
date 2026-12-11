import mongoose from 'mongoose';
import { getDistance } from 'geolib';
import Intervention from '../models/Intervention.js';
import { AppError } from '../utils/AppError.js';
import { isValidGeoPoint } from '../utils/geojson.js';

export function calculerDistanceKm(pointA, pointB) {
  if (!isValidGeoPoint(pointA) || !isValidGeoPoint(pointB)) return null;

  const meters = getDistance(
    { latitude: pointA.coordinates[1], longitude: pointA.coordinates[0] },
    { latitude: pointB.coordinates[1], longitude: pointB.coordinates[0] }
  );

  return meters / 1000;
}

export function verifierEligibilite({
  technicien,
  intervention,
  activeMissionsCount = 0,
  rayonKm = 50,
}) {
  if (!technicien?.disponible) {
    return { eligible: false, reason: 'TECHNICIEN_INDISPONIBLE' };
  }
  if (!isValidGeoPoint(technicien.localisation)) {
    return { eligible: false, reason: 'POSITION_MANQUANTE' };
  }
  if (activeMissionsCount > 0) {
    return { eligible: false, reason: 'MISSION_ACTIVE_EXISTANTE' };
  }
  if (!intervention || intervention.statut !== 'a_prendre_en_charge') {
    return { eligible: false, reason: 'STATUT_INVALIDE' };
  }
  if (!isValidGeoPoint(intervention.localisation)) {
    return { eligible: false, reason: 'LOCALISATION_INTERVENTION_INVALIDE' };
  }

  const distanceKm = calculerDistanceKm(technicien.localisation, intervention.localisation);
  if (distanceKm === null || distanceKm > rayonKm) {
    return { eligible: false, reason: 'HORS_RAYON' };
  }

  return { eligible: true, distanceKm: Number(distanceKm.toFixed(2)) };
}

export function buildPriseEnChargeUpdate(technicienId, date = new Date()) {
  const technicienObjectId = new mongoose.Types.ObjectId(technicienId);
  return {
    $set: {
      statut: 'affectee',
      technicien: technicienObjectId,
    },
    $push: {
      historique: {
        statut: 'affectee',
        acteur: technicienObjectId,
        date,
      },
    },
  };
}

export function verifierTransitionStatut(statutActuel, statutCible) {
  const transitions = { affectee: 'en_cours', en_cours: 'terminee' };
  return transitions[statutActuel] === statutCible;
}

export async function verifierInterventionDansRayon({ technicien, interventionId, rayonKm = 50 }) {
  if (!isValidGeoPoint(technicien?.localisation)) {
    throw new AppError(400, 'Technician position is not set');
  }
  if (!mongoose.Types.ObjectId.isValid(interventionId)) {
    throw new AppError(400, 'Invalid intervention id');
  }

  const [match] = await Intervention.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: technicien.localisation.coordinates },
        distanceField: 'distanceMeters',
        maxDistance: rayonKm * 1000,
        spherical: true,
        query: {
          _id: new mongoose.Types.ObjectId(interventionId),
          statut: 'a_prendre_en_charge',
        },
      },
    },
    { $limit: 1 },
  ]);

  return {
    inRange: Boolean(match),
    distanceKm: match ? Number((match.distanceMeters / 1000).toFixed(2)) : null,
  };
}