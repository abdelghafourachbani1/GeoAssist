import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import Intervention from '../src/models/Intervention.js';
import { buildPriseEnChargeUpdate, verifierEligibilite } from '../src/services/eligibilityService.js';
import { cloturerIntervention } from '../src/services/interventionService.js';

const technicienId = new mongoose.Types.ObjectId().toString();
const position = { type: 'Point', coordinates: [-7.5898, 33.5731] };
const interventionOuverte = {
  statut: 'a_prendre_en_charge',
  localisation: { type: 'Point', coordinates: [-7.5945, 33.575] },
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Prise en charge', () => {
  test('une prise en charge valide prépare le statut, le technicien et l’entrée d’historique', () => {
    const eligibility = verifierEligibilite({
      technicien: { disponible: true, localisation: position },
      intervention: interventionOuverte,
      activeMissionsCount: 0,
      rayonKm: 10,
    });
    expect(eligibility.eligible).toBe(true);

    const date = new Date('2026-12-08T10:00:00.000Z');
    const update = buildPriseEnChargeUpdate(technicienId, date);

    expect(update.$set.statut).toBe('affectee');
    expect(update.$set.technicien.toString()).toBe(technicienId);
    expect(update.$push.historique).toEqual({
      statut: 'affectee',
      acteur: update.$set.technicien,
      date,
    });
  });

  test.each([
    ['indisponible', { disponible: false, localisation: position }, 0, 'TECHNICIEN_INDISPONIBLE'],
    ['déjà occupé', { disponible: true, localisation: position }, 1, 'MISSION_ACTIVE_EXISTANTE'],
  ])('un technicien %s ne peut pas prendre une nouvelle intervention', (_label, technicien, activeMissionsCount, reason) => {
    const result = verifierEligibilite({
      technicien,
      intervention: interventionOuverte,
      activeMissionsCount,
      rayonKm: 10,
    });
    expect(result).toEqual({ eligible: false, reason });
  });
});

describe('Cycle de vie', () => {
  test('le technicien affecté ne peut pas clôturer une intervention encore au statut affectée', async () => {
    const save = jest.fn();
    jest.spyOn(Intervention, 'findById').mockResolvedValue({
      technicien: new mongoose.Types.ObjectId(technicienId),
      statut: 'affectee',
      historique: [],
      save,
    });

    await expect(cloturerIntervention(technicienId, new mongoose.Types.ObjectId().toString()))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(save).not.toHaveBeenCalled();
  });
});
