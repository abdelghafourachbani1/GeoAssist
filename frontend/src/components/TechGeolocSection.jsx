import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import apiClient from '../api/client.js';

const techIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function PositionPicker({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

export default function TechGeolocSection({ coords, onCoordsChange, disponible, onDisponibiliteChange }) {
  const [geoNotice, setGeoNotice] = useState('');

  const positionMutation = useMutation({
    mutationFn: async (nextCoords) => {
      const { data } = await apiClient.patch('/techniciens/me/position', {
        localisation: {
          type: 'Point',
          coordinates: [Number(nextCoords.lng), Number(nextCoords.lat)],
        },
      });
      return data;
    },
    onSuccess: () => {
      setGeoNotice('Position enregistrée avec succès.');
    },
    onError: (err) => {
      setGeoNotice(err.response?.data?.message || 'Erreur de mise à jour de position.');
    },
  });

  const dispoMutation = useMutation({
    mutationFn: async (nextDispo) => {
      const { data } = await apiClient.patch('/techniciens/me/disponibilite', {
        disponible: nextDispo,
      });
      return data;
    },
    onSuccess: (_, nextDispo) => {
      onDisponibiliteChange(nextDispo);
      setGeoNotice(nextDispo ? 'Vous êtes disponible.' : 'Vous êtes indisponible.');
    },
  });

  function requestBrowserLocation() {
    setGeoNotice('');
    if (!navigator.geolocation) {
      setGeoNotice('Géolocalisation non supportée : cliquez sur la carte manuellement.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        onCoordsChange(next);
        positionMutation.mutate(next);
      },
      () => {
        setGeoNotice(
          'Permission refusée ou indisponible : cliquez sur la carte pour définir votre position.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function handleMapClick(next) {
    onCoordsChange(next);
    positionMutation.mutate(next);
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Géolocalisation & disponibilité</h2>
          <p className="text-xs text-slate-400">
            Position actuelle : {coords.lat}, {coords.lng}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => dispoMutation.mutate(!disponible)}
            disabled={dispoMutation.isPending}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              disponible
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {disponible ? 'Disponible' : 'Indisponible'}
          </button>

          <button
            type="button"
            onClick={requestBrowserLocation}
            disabled={positionMutation.isPending}
            className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            {positionMutation.isPending ? 'Localisation...' : 'Me localiser'}
          </button>
        </div>
      </div>

      {geoNotice && (
        <p className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-amber-300">
          {geoNotice}
        </p>
      )}

      <div className="h-64 w-full overflow-hidden rounded-lg border border-slate-700">
        <MapContainer center={[coords.lat, coords.lng]} zoom={13} className="h-full w-full">
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <PositionPicker onPick={handleMapClick} />
          <Marker position={[coords.lat, coords.lng]} icon={techIcon}>
            <Popup>Position technicien</Popup>
          </Marker>
        </MapContainer>
      </div>
    </section>
  );
}