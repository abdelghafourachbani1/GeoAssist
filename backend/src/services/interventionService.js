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