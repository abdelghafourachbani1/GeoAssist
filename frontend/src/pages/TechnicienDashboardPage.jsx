import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import TechGeolocSection from '../components/TechGeolocSection.jsx';
import NearbySearchSection from '../components/NearbySearchSection.jsx';
import TechMissionsSection from '../components/TechMissionsSection.jsx';

export default function TechnicienDashboardPage() {
  const { user, logout } = useAuth();
  const [coords, setCoords] = useState({ lat: 32.2994, lng: -9.2372 });
  const [disponible, setDisponible] = useState(Boolean(user?.disponible));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-6 flex items-center justify-between">
        <div>
          <span className="text-lg font-bold text-white">GeoAssist</span>
          <span className="ml-2 rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
            Technicien
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-sm text-slate-300">{user?.nom || user?.email}</span>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <TechGeolocSection
          coords={coords}
          onCoordsChange={setCoords}
          disponible={disponible}
          onDisponibiliteChange={setDisponible}
        />
        <NearbySearchSection coords={coords} disponible={disponible} />
        <TechMissionsSection />
      </main>
    </div>
  );
}