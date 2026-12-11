import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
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

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng]);
  }, [map, lat, lng]);
  return null;
}

export default function TechGeolocSection({
  coords,
  onCoordsChange,
  disponible,
  onDisponibiliteChange,
  dateMiseAJourPosition,
  onPositionSaved,
}) {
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
    onSuccess: (data) => {
      onPositionSaved?.(data.technicien);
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
    onError: (err) => {
      setGeoNotice(err.response?.data?.message || 'Erreur de mise à jour de la disponibilité.');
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
    <section>
      <div className="row">
        <div>
          <h2>Géolocalisation & disponibilité</h2>
          <p className="muted">
            Position actuelle : {coords.lat}, {coords.lng}
            {dateMiseAJourPosition
              ? ` · enregistrée le ${new Date(dateMiseAJourPosition).toLocaleString('fr-FR')}`
              : ' · non enregistrée'}
          </p>
          <p className="muted">Cliquez sur la carte pour définir la position manuellement.</p>
        </div>

        <div className="row">
          <button
            type="button"
            onClick={() => dispoMutation.mutate(!disponible)}
            disabled={dispoMutation.isPending}
          >
            {disponible ? 'Disponible' : 'Indisponible'}
          </button>

          <button
            type="button"
            onClick={requestBrowserLocation}
            disabled={positionMutation.isPending}
          >
            {positionMutation.isPending ? 'Localisation...' : 'Me localiser'}
          </button>
        </div>
      </div>

      {geoNotice && (
        <p className="muted">
          {geoNotice}
        </p>
      )}

      <div className="map">
        <MapContainer center={[coords.lat, coords.lng]} zoom={13}>
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Recenter lat={coords.lat} lng={coords.lng} />
          <PositionPicker onPick={handleMapClick} />
          <Marker position={[coords.lat, coords.lng]} icon={techIcon}>
            <Popup>Position technicien</Popup>
          </Marker>
        </MapContainer>
      </div>
    </section>
  );
}