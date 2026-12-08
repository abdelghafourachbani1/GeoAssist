import Secteur from '../models/Secteur.js';
import Site from '../models/Site.js';
import { AppError } from '../utils/AppError.js';
import { isValidGeoPoint } from '../utils/geojson.js';

export async function listClientSites(clientId) {
  return Site.find({ client: clientId }).populate('secteur', 'code libelle actif').sort({ createdAt: -1 }).lean();
}

export async function createClientSite(clientId, payload) {
  const { nom, adresse, secteurId, secteur, localisation } = payload;

  const targetSecteurId = secteurId || secteur;
  if (!targetSecteurId) {
    throw new AppError(400, 'Active sector is required');
  }

  const sectorDoc = await Secteur.findById(targetSecteurId);
  if (!sectorDoc) {
    throw new AppError(400, 'Selected sector does not exist');
  }
  if (!sectorDoc.actif) {
    throw new AppError(400, 'Cannot create a site in an inactive sector');
  }

  if (!isValidGeoPoint(localisation)) {
    throw new AppError(400, 'localisation must be a valid GeoJSON Point [longitude, latitude]');
  }

  const site = await Site.create({
    nom: String(nom).trim(),
    adresse: String(adresse).trim(),
    client: clientId,
    secteur: sectorDoc._id,
    localisation: {
      type: 'Point',
      coordinates: [...localisation.coordinates],
    },
  });

  return Site.findById(site._id).populate('secteur', 'code libelle actif').lean();
}