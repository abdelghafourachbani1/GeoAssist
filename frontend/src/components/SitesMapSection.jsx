import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import apiClient from '../api/client.js';

const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function MapClickPicker({ onSelectCoords }) {
  useMapEvents({
    click(e) {
      onSelectCoords({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

export default function SitesMapSection({ onSelectSite }) {
  const queryClient = useQueryClient();
  const [nom, setNom] = useState('');
  const [adresse, setAdresse] = useState('');
  const [pickedCoords, setPickedCoords] = useState({ lat: 32.2994, lng: -9.2372 });
  const [feedback, setFeedback] = useState(null);

  const { data: sites = [], isLoading, error } = useQuery({
    queryKey: ['sites'],
    queryFn: async () => {
      const { data } = await apiClient.get('/sites');
      return data.sites || data || [];
    },
  });

  const createSiteMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/sites', payload);
      return data.site || data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      setNom('');
      setAdresse('');
      setFeedback({ type: 'success', text: 'Site créé avec succès.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Impossible de créer le site.',
      });
    },
  });

  function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

    if (!nom.trim()) {
      setFeedback({ type: 'error', text: 'Le nom du site est obligatoire.' });
      return;
    }

    createSiteMutation.mutate({
      nom: nom.trim(),
      adresse: adresse.trim(),
      localisation: {
        type: 'Point',
        coordinates: [Number(pickedCoords.lng), Number(pickedCoords.lat)],
      },
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">Mes sites & carte</h2>
          <p className="text-xs text-slate-400">
            Cliquez sur la carte pour positionner un nouveau site.
          </p>
        </div>
        <span className="rounded bg-slate-800 px-2.5 py-1 text-xs font-mono text-sky-300">
          {pickedCoords.lat}, {pickedCoords.lng}
        </span>
      </div>

      <div className="h-72 w-full overflow-hidden rounded-lg border border-slate-700">
        <MapContainer
          center={[pickedCoords.lat, pickedCoords.lng]}
          zoom={13}
          className="h-full w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickPicker onSelectCoords={setPickedCoords} />
          <Marker position={[pickedCoords.lat, pickedCoords.lng]} icon={defaultIcon}>
            <Popup>Nouveau site sélectionné</Popup>
          </Marker>
          {sites.map((site) => {
            const coords = site.localisation?.coordinates;
            if (!Array.isArray(coords) || coords.length < 2) return null;
            const [lng, lat] = coords;
            return (
              <Marker key={site._id || site.id} position={[lat, lng]} icon={defaultIcon}>
                <Popup>
                  <strong>{site.nom}</strong>
                  {site.adresse && <div>{site.adresse}</div>}
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input
          type="text"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder="Nom du site"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          type="text"
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
          placeholder="Adresse (optionnel)"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <button
          type="submit"
          disabled={createSiteMutation.isPending}
          className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
        >
          {createSiteMutation.isPending ? 'Création...' : 'Ajouter le site'}
        </button>
      </form>

      {feedback && (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm ${
            feedback.type === 'error'
              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
          }`}
        >
          {feedback.text}
        </p>
      )}

      {isLoading && <p className="text-sm text-slate-400">Chargement des sites...</p>}
      {error && (
        <p className="text-sm text-rose-400">Erreur lors du chargement des sites.</p>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {sites.map((site) => {
          const id = site._id || site.id;
          return (
            <div
              key={id}
              onClick={() => onSelectSite?.(site)}
              className="cursor-pointer rounded-lg border border-slate-800 bg-slate-950/70 p-3 hover:border-sky-500/60"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium text-white truncate">{site.nom}</h3>
                {site.localisationFigee && (
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                    Position figée
                  </span>
                )}
              </div>
              {site.adresse && (
                <p className="mt-1 text-xs text-slate-400 truncate">{site.adresse}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}