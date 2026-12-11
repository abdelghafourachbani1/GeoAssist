import { jest } from '@jest/globals';

const mockUserFindOne = jest.fn();
const mockInterventionCountDocuments = jest.fn();
const mockInterventionFindById = jest.fn();
const mockInterventionFindOneAndUpdate = jest.fn();
const mockInterventionAggregate = jest.fn();

jest.unstable_mockModule('../src/models/User.js', () => ({
  default: {
    findOne: mockUserFindOne,
  },
}));

jest.unstable_mockModule('../src/models/Intervention.js', () => ({
  default: {
    countDocuments: mockInterventionCountDocuments,
    findById: mockInterventionFindById,
    findOneAndUpdate: mockInterventionFindOneAndUpdate,
    aggregate: mockInterventionAggregate,
  },
}));

const { verifierEligibilite } = await import('../src/services/eligibilityService.js');
const {
  cloturerIntervention,
  prendreEnChargeIntervention,
} = await import('../src/services/interventionService.js');

describe('GEOAS-7 — Unit Tests (GEOAS-70, GEOAS-71, GEOAS-72)', () => {
  const techId = '507f1f77bcf86cd799439011';
  const interventionId = '507f1f77bcf86cd799439099';
  const safiPoint = { type: 'Point', coordinates: [-9.2372, 32.2994] };
  const nearbyPoint = { type: 'Point', coordinates: [-9.232, 32.302] };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // GEOAS-70: Prise en charge valide
  test('GEOAS-70 — valid take-charge sets status affectee, technician, and history entry', async () => {
    mockUserFindOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: techId,
        role: 'technicien',
        disponible: true,
        localisation: safiPoint,
      }),
    });

    mockInterventionCountDocuments.mockResolvedValue(0);

    mockInterventionFindById.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        _id: interventionId,
        statut: 'a_prendre_en_charge',
        technicien: null,
        localisation: nearbyPoint,
      }),
    });

    mockInterventionAggregate.mockResolvedValue([
      {
        _id: interventionId,
        statut: 'a_prendre_en_charge',
        distanceMeters: 620,
      },
    ]);

    const updatedDoc = {
      _id: interventionId,
      statut: 'affectee',
      technicien: { _id: techId, nom: 'Tech Safi' },
      historique: [
        {
          statut: 'affectee',
          acteur: techId,
          date: new Date('2026-12-11T10:00:00.000Z'),
        },
      ],
    };

    const populateChain = {
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(updatedDoc),
    };
    mockInterventionFindOneAndUpdate.mockReturnValue(populateChain);

    const result = await prendreEnChargeIntervention(techId, interventionId, 15);

    expect(mockInterventionFindOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        statut: 'a_prendre_en_charge',
        technicien: null,
      }),
      expect.objectContaining({
        $set: expect.objectContaining({
          statut: 'affectee',
        }),
        $push: expect.objectContaining({
          historique: expect.objectContaining({
            statut: 'affectee',
          }),
        }),
      }),
      { new: true }
    );

    expect(result.statut).toBe('affectee');
    expect(result.historique).toHaveLength(1);
    expect(result.historique[0].statut).toBe('affectee');
  });

  test.each([
    {
      caseName: 'technician unavailable',
      technicien: { disponible: false, localisation: safiPoint },
      activeMissionsCount: 0,
      expectedReason: 'TECHNICIEN_INDISPONIBLE',
    },
    {
      caseName: 'technician already busy with active mission',
      technicien: { disponible: true, localisation: safiPoint },
      activeMissionsCount: 1,
      expectedReason: 'MISSION_ACTIVE_EXISTANTE',
    },
  ])(
    'GEOAS-71 — refuses eligibility when $caseName',
    ({ technicien, activeMissionsCount, expectedReason }) => {
      const verdict = verifierEligibilite({
        technicien,
        intervention: {
          statut: 'a_prendre_en_charge',
          localisation: nearbyPoint,
        },
        activeMissionsCount,
        rayonKm: 25,
      });

      expect(verdict).toEqual({
        eligible: false,
        reason: expectedReason,
      });
    }
  );

  test('GEOAS-72 — refuses closing an intervention that is still affectee', async () => {
    const saveMock = jest.fn();
    const doc = {
      _id: interventionId,
      statut: 'affectee',
      technicien: techId,
      historique: [{ statut: 'affectee', acteur: techId, date: new Date() }],
      save: saveMock,
    };

    mockInterventionFindById.mockResolvedValue(doc);

    await expect(cloturerIntervention(techId, interventionId)).rejects.toThrow();
    expect(saveMock).not.toHaveBeenCalled();
  });
});