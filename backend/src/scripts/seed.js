import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Secteur from '../models/Secteur.js';
import Site from '../models/Site.js';
import Intervention from '../models/Intervention.js';

export async function runSeed() {
  const passwordHash = await bcrypt.hash('Pass1234!', 10);

  await Intervention.deleteMany({});
  await Site.deleteMany({});
  await Secteur.deleteMany({});
  await User.deleteMany({});

  const [client1, client2, tech1, tech2] = await User.insertMany([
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
  ]);

  const [secteurCvc, secteurElec, secteurArchive] = await Secteur.insertMany([
    { code: 'cvc', libelle: 'Climatisation et CVC', actif: true },
    { code: 'elec', libelle: 'Électricité industrielle', actif: true },
    { code: 'legacy', libelle: 'Ancien parc (inactif)', actif: false },
  ]);

  const sites = await Site.insertMany([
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

  return {
    users: { client1, client2, tech1, tech2 },
    secteurs: { secteurCvc, secteurElec, secteurArchive },
    sites,
  };
}