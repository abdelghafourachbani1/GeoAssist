# GeoAssist

GeoAssist is a full-stack web application for managing geolocated field interventions across **Clients** and **Technicians**, built with **React**, **Node.js**, **Express.js**, and **MongoDB**.

## Key Features

- **Authentication & Role-Based Access:** JWT authentication (with bearer tokens kept in memory on the React client) and role guards (`client`, `technicien`), returning `401` on unauthenticated/expired sessions and `403` on unauthorized actions.
- **Sector Catalog & Client Sites:** Active sector filtering (`GET /api/secteurs?actif=true`), client-owned sites positioned via an interactive **React Leaflet** map (`[lng, lat]` GeoJSON `Point`), and automatic coordinate freeze once interventions reference a site.
- **Intervention Lifecycle & Audit Trail:** Status progression (`a_prendre_en_charge` -> `affectee` -> `en_cours` -> `terminee`) with full status `historique`, timestamps, closing date (`dateCloture`), and notes restricted to the assigned technician or client author while not `terminee`.
- **Geospatial Search (`$geoNear`) & Atomic Assignment:** Finds open interventions within a validated radius (`0.1 <= rayon <= 50` km) sorted by distance (up to 5 results), checks eligibility (`verifierEligibilite` + `geolib`), and uses atomic `findOneAndUpdate` (`{ statut: 'a_prendre_en_charge', technicien: null }`) with `409` conflict handling on race conditions or active missions.
- **Statistics Dashboard:** Aggregated counts by `statut`, breakdown by `secteur`, and average resolution time in hours for `terminee` interventions (`GET /api/interventions/stats`).
- **Interactive Swagger Documentation:** OpenAPI 3.0 spec served via Swagger UI at `/api-docs`.

## Tech Stack

- **Backend:** Node.js, Express.js, Mongoose, `geolib`, JWT, `swagger-ui-express`, Jest
- **Frontend:** React, Vite, React Router, TanStack Query, Axios, React Leaflet, Tailwind CSS
- **Database:** MongoDB (`2dsphere` geospatial index on `Intervention.localisation`)

## Project Structure

```text
GeoAssist/
├── backend/
│   ├── src/
│   │   ├── app.js
│   │   ├── docs/swagger.js
│   │   ├── models/
│   │   ├── routes/
│   │   ├── controllers/
│   │   └── services/
│   └── tests/
├── frontend/
│   └── src/
│       ├── api/client.js
│       ├── context/AuthContext.jsx
│       ├── components/
│       └── pages/
└── docs/