import mongoose from 'mongoose';
import Intervention from '../models/Intervention.js';
import { AppError } from '../utils/AppError.js';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function parseBorne(value, { endOfDay = false } = {}) {
  if (value === undefined || value === null || value === '') return null;
  const raw = String(value);
  const date = DATE_ONLY.test(raw)
    ? new Date(`${raw}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`)
    : new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, `Invalid date: ${raw}`);
  }
  return date;
}

export async function getStatistiquesSecteurs(clientId, { dateDebut, dateFin } = {}) {
  const debut = parseBorne(dateDebut);
  const fin = parseBorne(dateFin, { endOfDay: true });
  if (debut && fin && debut > fin) {
    throw new AppError(400, 'dateDebut must be before dateFin');
  }

  const match = { client: new mongoose.Types.ObjectId(clientId) };
  if (debut || fin) {
    match.dateCreation = {};
    if (debut) match.dateCreation.$gte = debut;
    if (fin) match.dateCreation.$lte = fin;
  }

  const isTerminee = {
    $and: [{ $eq: ['$statut', 'terminee'] }, { $ne: [{ $ifNull: ['$dateCloture', null] }, null] }],
  };

  const secteurs = await Intervention.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$secteur',
        total: { $sum: 1 },
        terminees: { $sum: { $cond: [isTerminee, 1, 0] } },
        delaiMoyenMinutes: {
          $avg: {
            $cond: [
              isTerminee,
              { $divide: [{ $subtract: ['$dateCloture', '$dateCreation'] }, 60000] },
              null,
            ],
          },
        },
      },
    },
    { $lookup: { from: 'secteurs', localField: '_id', foreignField: '_id', as: 'secteurDoc' } },
    { $unwind: { path: '$secteurDoc', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        secteurId: { $toString: '$_id' },
        code: '$secteurDoc.code',
        libelle: '$secteurDoc.libelle',
        actif: '$secteurDoc.actif',
        total: 1,
        terminees: 1,
        delaiMoyenMinutes: { $round: ['$delaiMoyenMinutes', 1] },
      },
    },
    { $sort: { libelle: 1 } },
  ]);

  return {
    periode: { dateDebut: debut, dateFin: fin },
    secteurs,
  };
}
