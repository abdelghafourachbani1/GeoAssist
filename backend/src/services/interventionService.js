import Intervention from '../models/Intervention.js';
import Secteur from '../models/Secteur.js';
import Site from '../models/Site.js';
import { AppError } from '../utils/AppError.js';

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