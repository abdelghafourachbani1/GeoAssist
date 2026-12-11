import Secteur from '../models/Secteur.js';
import Site from '../models/Site.js';
import { AppError } from '../utils/AppError.js';
import { isValidGeoPoint } from '../utils/geojson.js';
import Intervention from '../models/Intervention.js';

export async function listClientSites(clientId) {
  const sites = await Site.find({ client: clientId }).populate('secteur', 'code libelle actif').sort({ createdAt: -1 }).lean();
  const sitesAvecIntervention = new Set(
    (await Intervention.distinct('site', { site: { $in: sites.map((s) => s._id) } })).map(String)
  );
  return sites.map((site) => ({ ...site, localisationFigee: sitesAvecIntervention.has(String(site._id)) }));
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

export async function updateClientSite(clientId, siteId, payload) {
  const site = await Site.findById(siteId);
  if (!site) {
    throw new AppError(404, 'Site not found');
  }

  if (site.client.toString() !== clientId.toString()) {
    throw new AppError(403, 'Forbidden: site belongs to another client');
  }

  const hasInterventions = await Intervention.exists({ site: site._id });
  const touchesSecteur =
    (payload.secteur !== undefined || payload.secteurId !== undefined) &&
    String(payload.secteur || payload.secteurId) !== site.secteur.toString();
  const touchesLocalisation =
    payload.localisation !== undefined &&
    JSON.stringify(payload.localisation.coordinates) !== JSON.stringify(site.localisation.coordinates);

  if (hasInterventions && (touchesSecteur || touchesLocalisation)) {
    throw new AppError(
      409,
      'Cannot modify secteur or localisation once an intervention exists on this site'
    );
  }

  if (payload.nom !== undefined) {
    const trimmedNom = String(payload.nom).trim();
    if (!trimmedNom) {
      throw new AppError(400, 'Site name cannot be empty');
    }
    site.nom = trimmedNom;
  }

  if (payload.adresse !== undefined) {
    const trimmedAdresse = String(payload.adresse).trim();
    if (!trimmedAdresse) {
      throw new AppError(400, 'Site address cannot be empty');
    }
    site.adresse = trimmedAdresse;
  }

  if (!hasInterventions) {
    const nextSecteurId = payload.secteurId || payload.secteur;
    if (nextSecteurId !== undefined && nextSecteurId.toString() !== site.secteur.toString()) {
      const sectorDoc = await Secteur.findById(nextSecteurId);
      if (!sectorDoc) {
        throw new AppError(400, 'Selected sector does not exist');
      }
      if (!sectorDoc.actif) {
        throw new AppError(400, 'Cannot assign an inactive sector');
      }
      site.secteur = sectorDoc._id;
    }

    if (payload.localisation !== undefined) {
      if (!isValidGeoPoint(payload.localisation)) {
        throw new AppError(
          400,
          'localisation must be a valid GeoJSON Point [longitude, latitude]'
        );
      }
      site.localisation = {
        type: 'Point',
        coordinates: [...payload.localisation.coordinates],
      };
    }
  }

  await site.save();
  return Site.findById(site._id).populate('secteur', 'code libelle actif').lean();
}