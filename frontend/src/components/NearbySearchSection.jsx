import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import apiClient from '../api/client.js';

export default function NearbySearchSection({ coords, disponible }) {
  const queryClient = useQueryClient();
  const [rayon, setRayon] = useState(10);
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const {
    data: proches = [],
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['proches', { rayon, lat: coords.lat, lng: coords.lng }],
    enabled: searchEnabled && disponible,
    queryFn: async () => {
      const { data } = await apiClient.get('/interventions/proches', {
        params: { rayon },
      });
      return data.interventions || data || [];
    },
  });

  const takeMutation = useMutation({
    mutationFn: async (interventionId) => {
      const { data } = await apiClient.patch(`/interventions/${interventionId}/prise-en-charge`, {
        rayonKm: Number(rayon),
      });
      return data.intervention || data;
    },
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Intervention prise en charge avec succès.' });
      queryClient.invalidateQueries({ queryKey: ['proches'] });
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
    },
    onError: (err) => {
      const isConflict = err.response?.status === 409;
      setFeedback({
        type: 'error',
        text: isConflict
          ? 'Conflit (409) : intervention déjà prise ou mission active en cours.'
          : err.response?.data?.message || 'Impossible de prendre en charge cette intervention.',
      });
    },
  });

  function handleSearch(e) {
    e.preventDefault();
    setFeedback(null);
    const num = Number(rayon);
    if (Number.isNaN(num) || num < 0.1 || num > 50) {
      setFeedback({ type: 'error', text: 'Le rayon doit être compris entre 0.1 et 50 km.' });
      return;
    }
    if (!disponible) {
      setFeedback({ type: 'error', text: 'Activez votre disponibilité avant de rechercher.' });
      return;
    }
    setSearchEnabled(true);
    refetch();
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Interventions à proximité</h2>
          <p className="text-xs text-slate-400">Recherche géospatiale dans le rayon défini.</p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <label htmlFor="rayonInput" className="text-xs text-slate-300">
            Rayon (km)
          </label>
          <input
            id="rayonInput"
            type="number"
            step="0.1"
            min="0.1"
            max="50"
            value={rayon}
            onChange={(e) => setRayon(e.target.value)}
            className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white"
          />
          <button
            type="submit"
            disabled={isFetching}
            className="rounded-lg bg-sky-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-sky-500"
          >
            {isFetching ? 'Recherche...' : 'Rechercher'}
          </button>
        </form>
      </div>

      {feedback && (
        <p
          role="alert"
          className={`rounded-lg px-3 py-2 text-sm ${
            feedback.type === 'error'
              ? 'bg-rose-500/15 text-rose-300'
              : 'bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="h-64 w-full overflow-hidden rounded-lg border border-slate-700">
        <MapContainer center={[coords.lat, coords.lng]} zoom={12} className="h-full w-full">
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {proches.map((item, idx) => {
            const c = item.localisation?.coordinates;
            if (!Array.isArray(c) || c.length < 2) return null;
            return (
              <CircleMarker
                key={item.id || item._id || idx}
                center={[c[1], c[0]]}
                radius={8}
                pathOptions={{ color: '#38bdf8', fillOpacity: 0.8 }}
              >
                <Popup>
                  <strong>{item.titre}</strong>
                  <div>Distance : {item.distanceKm} km</div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <div className="space-y-2">
        {!isFetching && searchEnabled && proches.length === 0 && (
          <p className="text-sm text-slate-400">Aucune intervention disponible dans ce rayon.</p>
        )}

        {proches.map((item) => {
          const id = item.id || item._id;
          return (
            <div
              key={id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/80 p-3"
            >
              <div>
                <h3 className="font-medium text-white">{item.titre}</h3>
                <p className="text-xs text-slate-400">
                  {item.siteNom || 'Site'} · {item.secteur?.libelle || 'Secteur'} ·{' '}
                  <span className="text-sky-300 font-medium">{item.distanceKm} km</span>
                </p>
              </div>

              <button
                type="button"
                disabled={takeMutation.isPending}
                onClick={() => takeMutation.mutate(id)}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                Prendre en charge
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}