export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'GeoAssist API',
    version: '1.0.0',
    description:
      'API REST de gestion d’interventions terrain géolocalisées (Clients, Techniciens, Sites, Secteurs, $geoNear, Attribution atomique & Statistiques).',
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Serveur local de développement',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      GeoPoint: {
        type: 'object',
        required: ['type', 'coordinates'],
        properties: {
          type: { type: 'string', enum: ['Point'], example: 'Point' },
          coordinates: {
            type: 'array',
            items: { type: 'number' },
            minItems: 2,
            maxItems: 2,
            example: [-9.2372, 32.2994],
            description: '[longitude, latitude]',
          },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Conflict: intervention already taken' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: 'Auth', description: 'Authentification et session' },
    { name: 'Secteurs', description: 'Catalogue des secteurs d’intervention' },
    { name: 'Sites', description: 'Sites clients et coordonnées GeoJSON' },
    { name: 'Techniciens', description: 'Disponibilité et position GPS du technicien' },
    { name: 'Interventions', description: 'Signalements, recherche $geoNear, attribution, exécution et statistiques' },
  ],
  paths: {
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Connexion utilisateur (client ou technicien)',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'motDePasse'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'client1@geoassist.ma' },
                  motDePasse: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Authentification réussie (retourne token JWT + user)' },
          401: { description: 'Identifiants invalides' },
        },
      },
    },

    '/api/secteurs': {
      get: {
        tags: ['Secteurs'],
        summary: 'Lister les secteurs d’intervention',
        parameters: [
          {
            name: 'actif',
            in: 'query',
            schema: { type: 'boolean' },
            description: 'Filtrer uniquement les secteurs actifs (ex: true)',
          },
        ],
        responses: {
          200: { description: 'Liste des secteurs' },
          401: { description: 'Non authentifié' },
        },
      },
    },

    '/api/sites': {
      get: {
        tags: ['Sites'],
        summary: 'Lister les sites du client connecté',
        responses: {
          200: { description: 'Liste des sites' },
          403: { description: 'Réservé aux clients' },
        },
      },
      post: {
        tags: ['Sites'],
        summary: 'Créer un nouveau site client',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['nom', 'localisation'],
                properties: {
                  nom: { type: 'string', example: 'Entrepôt Port Safi' },
                  adresse: { type: 'string', example: 'Zone Industrielle, Safi' },
                  localisation: { $ref: '#/components/schemas/GeoPoint' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Site créé' },
          400: { description: 'Données ou coordonnées GeoJSON invalides' },
        },
      },
    },

    '/api/sites/{id}': {
      patch: {
        tags: ['Sites'],
        summary: 'Modifier un site (coordonnées figées si des interventions existent)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  nom: { type: 'string' },
                  adresse: { type: 'string' },
                  localisation: { $ref: '#/components/schemas/GeoPoint' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Site mis à jour' },
          400: { description: 'Position figée ou payload invalide' },
          403: { description: 'Site n’appartenant pas au client' },
          404: { description: 'Site introuvable' },
        },
      },
    },

    '/api/techniciens/me/disponibilite': {
      patch: {
        tags: ['Techniciens'],
        summary: 'Activer ou désactiver la disponibilité du technicien',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['disponible'],
                properties: {
                  disponible: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Disponibilité mise à jour' },
          403: { description: 'Réservé aux techniciens' },
        },
      },
    },

    '/api/techniciens/me/position': {
      patch: {
        tags: ['Techniciens'],
        summary: 'Mettre à jour la position GPS (GeoJSON Point) du technicien',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['localisation'],
                properties: {
                  localisation: { $ref: '#/components/schemas/GeoPoint' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Position enregistrée' },
          400: { description: 'Coordonnées GeoJSON invalides' },
        },
      },
    },

    '/api/interventions': {
      get: {
        tags: ['Interventions'],
        summary: 'Lister les interventions (filtrées par rôle, statut et secteur)',
        parameters: [
          {
            name: 'statut',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['a_prendre_en_charge', 'affectee', 'en_cours', 'terminee'],
            },
          },
          { name: 'secteur', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Liste des interventions' },
        },
      },
      post: {
        tags: ['Interventions'],
        summary: 'Créer un signalement d’intervention (client)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['siteId', 'secteurId', 'titre'],
                properties: {
                  siteId: { type: 'string', example: '665f1a2b3c4d5e6f7a8b9c01' },
                  secteurId: { type: 'string', example: '665f1a2b3c4d5e6f7a8b9c02' },
                  titre: { type: 'string', example: 'Coupure réseau fibre bâtiment B' },
                  description: { type: 'string', example: 'Perte de connectivité depuis 08h30.' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Intervention créée (statut: a_prendre_en_charge)' },
          400: { description: 'Site ou secteur invalide/inactif' },
        },
      },
    },

    '/api/interventions/proches': {
      get: {
        tags: ['Interventions'],
        summary: 'Rechercher les interventions ouvertes à proximité ($geoNear, max 5)',
        parameters: [
          {
            name: 'rayon',
            in: 'query',
            required: true,
            schema: { type: 'number', minimum: 0.1, maximum: 50, example: 15 },
            description: 'Rayon de recherche en km (entre 0.1 et 50)',
          },
        ],
        responses: {
          200: { description: 'Top 5 interventions ouvertes triées par distance croissante' },
          400: { description: 'Rayon invalide ou position technicien manquante' },
          403: { description: 'Technicien indisponible ou rôle non autorisé' },
        },
      },
    },

    '/api/interventions/stats': {
      get: {
        tags: ['Interventions'],
        summary: 'Statistiques agrégées (par statut, par secteur et durée moyenne de résolution)',
        parameters: [
          {
            name: 'periode',
            in: 'query',
            schema: { type: 'string', enum: ['7d', '30d', 'all'], default: '30d' },
          },
        ],
        responses: {
          200: { description: 'Statistiques des interventions' },
        },
      },
    },

    '/api/interventions/{id}': {
      get: {
        tags: ['Interventions'],
        summary: 'Détail complet d’une intervention (historique + notes)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Détail de l’intervention' },
          403: { description: 'Accès refusé' },
          404: { description: 'Intervention introuvable' },
        },
      },
    },

    '/api/interventions/{id}/prise-en-charge': {
      patch: {
        tags: ['Interventions'],
        summary: 'Prendre en charge une intervention atomiquement (technicien)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  rayonKm: { type: 'number', default: 50, example: 15 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Intervention affectée au technicien' },
          400: { description: 'Hors rayon, technicien indisponible ou position manquante' },
          409: { description: 'Conflit : intervention déjà prise ou mission active existante' },
        },
      },
    },

    '/api/interventions/{id}/demarrer': {
      patch: {
        tags: ['Interventions'],
        summary: 'Démarrer l’intervention (affectee -> en_cours)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Intervention démarrée' },
          400: { description: 'Transition de statut invalide' },
          403: { description: 'Réservé au technicien assigné' },
        },
      },
    },

    '/api/interventions/{id}/notes': {
      post: {
        tags: ['Interventions'],
        summary: 'Ajouter une note (technicien assigné ou client auteur, tant que non terminée)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['contenu'],
                properties: {
                  contenu: { type: 'string', example: 'Diagnostic terminé, remplacement du câble en cours.' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Note ajoutée' },
          400: { description: 'Note vide ou intervention déjà terminée' },
          403: { description: 'Utilisateur non autorisé' },
        },
      },
    },

    '/api/interventions/{id}/cloturer': {
      patch: {
        tags: ['Interventions'],
        summary: 'Clôturer l’intervention (en_cours -> terminee)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'Intervention clôturée avec dateCloture' },
          400: { description: 'Impossible de clôturer hors statut en_cours' },
          403: { description: 'Réservé au technicien assigné' },
        },
      },
    },
  },
};