import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Secteur from '../models/Secteur.js';
import Site from '../models/Site.js';
import Intervention from '../models/Intervention.js';

function minsAfter(baseIso, minutes) {
  return new Date(new Date(baseIso).getTime() + minutes * 60_000);
}

export async function runSeed() {
  const passwordHash = await bcrypt.hash('Pass1234!', 10);

  await Intervention.deleteMany({});
  await Site.deleteMany({});
  await Secteur.deleteMany({});
  await User.deleteMany({});

  const [client1, client2, tech1, tech2, tech3] = await User.insertMany([
    {
      nom: 'Youssef El Mansouri',
      email: 'client1@geoassist.ma',
      motDePasse: passwordHash,
      role: 'client',
    },
    {
      nom: 'Salma Benali',
      email: 'client2@geoassist.ma',
      motDePasse: passwordHash,
      role: 'client',
    },
    {
      nom: 'Karim Tazi',
      email: 'tech1@geoassist.ma',
      motDePasse: passwordHash,
      role: 'technicien',
      disponible: false,
      localisation: { type: 'Point', coordinates: [-7.5898, 33.5731] },
      dateMiseAJourPosition: new Date('2026-12-08T08:00:00.000Z'),
    },
    {
      nom: 'Mehdi Alaoui',
      email: 'tech2@geoassist.ma',
      motDePasse: passwordHash,
      role: 'technicien',
      disponible: false,
      localisation: { type: 'Point', coordinates: [-7.62, 33.58] },
      dateMiseAJourPosition: new Date('2026-12-08T08:00:00.000Z'),
    },
    {
      nom: 'Nadia Chraibi',
      email: 'tech3@geoassist.ma',
      motDePasse: passwordHash,
      role: 'technicien',
      disponible: false,
      localisation: { type: 'Point', coordinates: [-7.65, 33.42] },
      dateMiseAJourPosition: new Date('2026-12-08T08:00:00.000Z'),
    },
  ]);

  const [secteurCvc, secteurElec, secteurArchive] = await Secteur.insertMany([
    { code: 'cvc', libelle: 'Climatisation et CVC', actif: true },
    { code: 'elec', libelle: 'Électricité industrielle', actif: true },
    { code: 'legacy', libelle: 'Ancien parc (inactif)', actif: false },
  ]);

  const [siteCentre, siteMaarif, siteAinSebaa, siteBouskoura, siteMohammedia, siteSud] =
    await Site.insertMany([
      {
        nom: 'Agence Centre-Ville',
        adresse: 'Boulevard Mohammed V, Casablanca',
        client: client1._id,
        secteur: secteurCvc._id,
        localisation: { type: 'Point', coordinates: [-7.5945, 33.575] }, 
      },
      {
        nom: 'Atelier Maarif',
        adresse: 'Rue Zerktouni, Maarif, Casablanca',
        client: client1._id,
        secteur: secteurElec._id,
        localisation: { type: 'Point', coordinates: [-7.611, 33.5731] }, 
      },
      {
        nom: 'Dépôt Aïn Sebaâ',
        adresse: 'Route de Rabat, Aïn Sebaâ, Casablanca',
        client: client1._id,
        secteur: secteurCvc._id,
        localisation: { type: 'Point', coordinates: [-7.515, 33.605] }, 
      },
      {
        nom: 'Plateforme Bouskoura',
        adresse: 'Zone Industrielle Bouskoura',
        client: client2._id,
        secteur: secteurElec._id,
        localisation: { type: 'Point', coordinates: [-7.65, 33.41] }, 
      },
      {
        nom: 'Unité Mohammedia',
        adresse: 'Zone Portuaire, Mohammedia',
        client: client2._id,
        secteur: secteurCvc._id,
        localisation: { type: 'Point', coordinates: [-7.383, 33.686] }, 
      },
      {
        nom: 'Antenne Berrechid / Settat',
        adresse: 'Axe Sud RN9, Casablanca-Sud',
        client: client1._id,
        secteur: secteurArchive._id,
        localisation: { type: 'Point', coordinates: [-7.5898, 33.03] }, 
      },
    ]);

  const t1 = '2026-12-08T09:00:00.000Z';
  const t2 = '2026-12-08T10:00:00.000Z';
  const t3 = '2026-12-08T11:00:00.000Z';

  await Intervention.syncIndexes();

  await Intervention.insertMany([
    {
      titre: 'Fuite climatisation bureau accueil',
      description: 'Condensation anormale sur unité murale principale.',
      client: client1._id,
      site: siteCentre._id,
      secteur: secteurCvc._id,
      technicien: null,
      localisation: { ...siteCentre.localisation },
      statut: 'a_prendre_en_charge',
      dateCreation: new Date(t1),
      dateCloture: null,
      historique: [{ statut: 'a_prendre_en_charge', acteur: client1._id, date: new Date(t1) }],
      notes: [{ texte: 'Panne constatée à l’ouverture.', auteur: client1._id, date: new Date(t1) }],
    },
    {
      titre: 'Disjoncteur tableau secondaire',
      description: 'Coupure récurrente sur la ligne atelier.',
      client: client1._id,
      site: siteMaarif._id,
      secteur: secteurElec._id,
      technicien: null,
      localisation: { ...siteMaarif.localisation },
      statut: 'a_prendre_en_charge',
      dateCreation: new Date(t1),
      dateCloture: null,
      historique: [{ statut: 'a_prendre_en_charge', acteur: client1._id, date: new Date(t1) }],
      notes: [],
    },
    {
      titre: 'Ventilation extraction stock',
      description: 'Bruit important sur le extracteur d’air.',
      client: client1._id,
      site: siteAinSebaa._id,
      secteur: secteurCvc._id,
      technicien: null,
      localisation: { ...siteAinSebaa.localisation },
      statut: 'a_prendre_en_charge',
      dateCreation: new Date(t2),
      dateCloture: null,
      historique: [{ statut: 'a_prendre_en_charge', acteur: client1._id, date: new Date(t2) }],
      notes: [],
    },
    {
      titre: 'Variateur ligne conditionnement',
      description: 'Code erreur sur variateur principal.',
      client: client2._id,
      site: siteBouskoura._id,
      secteur: secteurElec._id,
      technicien: null,
      localisation: { ...siteBouskoura.localisation },
      statut: 'a_prendre_en_charge',
      dateCreation: new Date(t2),
      dateCloture: null,
      historique: [{ statut: 'a_prendre_en_charge', acteur: client2._id, date: new Date(t2) }],
      notes: [],
    },
    {
      titre: 'Contrôle ancien groupe froid',
      description: 'Vérification dossier existant sur secteur archivé.',
      client: client1._id,
      site: siteSud._id,
      secteur: secteurArchive._id,
      technicien: null,
      localisation: { ...siteSud.localisation },
      statut: 'a_prendre_en_charge',
      dateCreation: new Date(t2),
      dateCloture: null,
      historique: [{ statut: 'a_prendre_en_charge', acteur: client1._id, date: new Date(t2) }],
      notes: [],
    },
    {
      titre: 'Thermostat zone logistique',
      description: 'Régulation température instable.',
      client: client2._id,
      site: siteMohammedia._id,
      secteur: secteurCvc._id,
      technicien: tech2._id,
      localisation: { ...siteMohammedia.localisation },
      statut: 'affectee',
      dateCreation: new Date(t1),
      dateCloture: null,
      historique: [
        { statut: 'a_prendre_en_charge', acteur: client2._id, date: new Date(t1) },
        { statut: 'affectee', acteur: tech2._id, date: minsAfter(t1, 10) },
      ],
      notes: [],
    },
    {
      titre: 'Armoire commande pompe',
      description: 'Remplacement relais thermique en cours.',
      client: client2._id,
      site: siteBouskoura._id,
      secteur: secteurElec._id,
      technicien: tech3._id,
      localisation: { ...siteBouskoura.localisation },
      statut: 'en_cours',
      dateCreation: new Date(t2),
      dateCloture: null,
      historique: [
        { statut: 'a_prendre_en_charge', acteur: client2._id, date: new Date(t2) },
        { statut: 'affectee', acteur: tech3._id, date: minsAfter(t2, 5) },
        { statut: 'en_cours', acteur: tech3._id, date: minsAfter(t2, 15) },
      ],
      notes: [{ texte: 'Diagnostic sur place démarré.', auteur: tech3._id, date: minsAfter(t2, 15) }],
    },
    {
      titre: 'Remise en route split salle réunion',
      description: 'Nettoyage filtres et redémarrage.',
      client: client1._id,
      site: siteCentre._id,
      secteur: secteurCvc._id,
      technicien: tech1._id,
      localisation: { ...siteCentre.localisation },
      statut: 'terminee',
      dateCreation: new Date(t1),
      dateCloture: minsAfter(t1, 30),
      historique: [
        { statut: 'a_prendre_en_charge', acteur: client1._id, date: new Date(t1) },
        { statut: 'affectee', acteur: tech1._id, date: minsAfter(t1, 5) },
        { statut: 'en_cours', acteur: tech1._id, date: minsAfter(t1, 10) },
        { statut: 'terminee', acteur: tech1._id, date: minsAfter(t1, 30) },
      ],
      notes: [{ texte: 'Clôturé après 30 min.', auteur: tech1._id, date: minsAfter(t1, 30) }],
    },
    {
      titre: 'Équilibrage débit gaine principale',
      description: 'Réglage registres et mesure débit.',
      client: client1._id,
      site: siteAinSebaa._id,
      secteur: secteurCvc._id,
      technicien: tech1._id,
      localisation: { ...siteAinSebaa.localisation },
      statut: 'terminee',
      dateCreation: new Date(t3),
      dateCloture: minsAfter(t3, 90),
      historique: [
        { statut: 'a_prendre_en_charge', acteur: client1._id, date: new Date(t3) },
        { statut: 'affectee', acteur: tech1._id, date: minsAfter(t3, 10) },
        { statut: 'en_cours', acteur: tech1._id, date: minsAfter(t3, 25) },
        { statut: 'terminee', acteur: tech1._id, date: minsAfter(t3, 90) },
      ],
      notes: [],
    },
    {
      titre: 'Remplacement sonde température quai',
      description: 'Capteur remplacé et calibré.',
      client: client2._id,
      site: siteMohammedia._id,
      secteur: secteurCvc._id,
      technicien: tech2._id,
      localisation: { ...siteMohammedia.localisation },
      statut: 'terminee',
      dateCreation: new Date(t1),
      dateCloture: minsAfter(t1, 45),
      historique: [
        { statut: 'a_prendre_en_charge', acteur: client2._id, date: new Date(t1) },
        { statut: 'affectee', acteur: tech2._id, date: minsAfter(t1, 5) },
        { statut: 'en_cours', acteur: tech2._id, date: minsAfter(t1, 12) },
        { statut: 'terminee', acteur: tech2._id, date: minsAfter(t1, 45) },
      ],
      notes: [],
    },
  ]);

  console.log('Seed complete: 5 users (2 clients, 3 techniciens), 3 sectors, 6 sites, 10 interventions.');
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');

if (isDirectRun) {
  connectDB()
    .then(() => runSeed())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}