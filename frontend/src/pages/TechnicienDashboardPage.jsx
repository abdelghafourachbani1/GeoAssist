import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import TechGeolocSection from '../components/TechGeolocSection.jsx';
import NearbySearchSection from '../components/NearbySearchSection.jsx';
import TechMissionsSection from '../components/TechMissionsSection.jsx';

export default function TechnicienDashboardPage() {
  const { user, logout, updateUser } = useAuth();
  const savedCoords = user?.localisation?.coordinates;
  const [coords, setCoords] = useState(
    Array.isArray(savedCoords) && savedCoords.length === 2
      ? { lat: savedCoords[1], lng: savedCoords[0] }
      : { lat: 33.5731, lng: -7.5898 }
  );
  const [disponible, setDisponible] = useState(Boolean(user?.disponible));

  function handleDisponibiliteChange(next) {
    setDisponible(next);
    updateUser({ disponible: next });
  }

  function handlePositionSaved(technicien) {
    if (!technicien) return;
    updateUser({
      localisation: technicien.localisation,
      dateMiseAJourPosition: technicien.dateMiseAJourPosition,
    });
  }

  return (
    <div>
      <header>
        <div>
          <span>GeoAssist</span>
          <span className="badge">
            Technicien
          </span>
        </div>
        <div className="row">
          <span className="muted">{user?.nom || user?.email}</span>
          <button
            type="button"
            onClick={logout}
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="page">
        <TechGeolocSection
          coords={coords}
          onCoordsChange={setCoords}
          disponible={disponible}
          onDisponibiliteChange={handleDisponibiliteChange}
          dateMiseAJourPosition={user?.dateMiseAJourPosition}
          onPositionSaved={handlePositionSaved}
        />
        <NearbySearchSection coords={coords} disponible={disponible} />
        <TechMissionsSection />
      </main>
    </div>
  );
}