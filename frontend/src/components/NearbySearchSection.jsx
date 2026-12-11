import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import apiClient from '../api/client.js';

function Recenter({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng]);
  }, [map, lat, lng]);
  return null;
}

export default function NearbySearchSection({ coords, disponible }) {
  const queryClient = useQueryClient();
  const [rayon, setRayon] = useState(10);
  const [searchedRayon, setSearchedRayon] = useState(10);
  const [searchEnabled, setSearchEnabled] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const {
    data: prochesData = [],
    isFetching,
    error: searchError,
    refetch,
  } = useQuery({
    queryKey: ['proches', { rayon: searchedRayon, lat: coords.lat, lng: coords.lng }],
    enabled: searchEnabled && disponible,
    retry: false,
    queryFn: async () => {
      const { data } = await apiClient.get('/interventions/proches', {
        params: { rayon: searchedRayon },
      });
      return data.interventions || data || [];
    },
  });

  const proches = searchError ? [] : prochesData;

  const takeMutation = useMutation({
    mutationFn: async (interventionId) => {
      const { data } = await apiClient.patch(`/interventions/${interventionId}/prise-en-charge`, {
        rayon: Number(searchedRayon),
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
    if (searchEnabled && num === Number(searchedRayon)) {
      refetch();
    } else {
      setSearchedRayon(num);
      setSearchEnabled(true);
    }
  }

  return (
    <section>
      <div className="row">
        <div>
          <h2>Interventions à proximité</h2>
          <p className="muted">Recherche géospatiale dans le rayon défini.</p>
        </div>

        <form onSubmit={handleSearch} className="row">
          <label htmlFor="rayonInput">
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
          />
          <button
            type="submit"
            disabled={isFetching}
          >
            {isFetching ? 'Recherche...' : 'Rechercher'}
          </button>
        </form>
      </div>

      {feedback && (
        <p
          role="alert"
          className={feedback.type === 'error' ? 'msg error' : 'msg success'}
        >
          {feedback.text}
        </p>
      )}

      {searchError && (
        <p role="alert" className="error-text">
          {searchError.response?.data?.message || 'Erreur lors de la recherche.'}
        </p>
      )}

      <div className="map">
        <MapContainer center={[coords.lat, coords.lng]} zoom={12}>
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Recenter lat={coords.lat} lng={coords.lng} />
          <CircleMarker
            center={[coords.lat, coords.lng]}
            radius={9}
            pathOptions={{ color: '#000', fillColor: '#000', fillOpacity: 1 }}
          >
            <Popup>Ma position</Popup>
          </CircleMarker>
          {searchEnabled && (
            <Circle
              center={[coords.lat, coords.lng]}
              radius={Number(searchedRayon) * 1000}
              pathOptions={{ color: '#555', weight: 1, fillOpacity: 0.03 }}
            />
          )}
          {proches.map((item, idx) => {
            const c = item.localisation?.coordinates;
            if (!Array.isArray(c) || c.length < 2) return null;
            return (
              <CircleMarker
                key={item.id || item._id || idx}
                center={[c[1], c[0]]}
                radius={8}
                pathOptions={{ color: '#555', fillColor: '#fff', fillOpacity: 1, weight: 2 }}
              >
                <Popup>
                  <strong>{item.titre}</strong>
                  <div>{item.siteNom}</div>
                  <div>{item.secteur?.libelle}</div>
                  <div>Distance : {item.distanceKm} km</div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <div>
        {!isFetching && searchEnabled && !searchError && proches.length === 0 && (
          <p className="muted">Aucune intervention disponible dans ce rayon.</p>
        )}

        {proches.map((item) => {
          const id = item.id || item._id;
          return (
            <div
              key={id} className="card"
            >
              <div>
                <h3>{item.titre}</h3>
                <p className="muted">
                  {item.siteNom || 'Site'} · {item.secteur?.libelle || 'Secteur'} ·{' '}
                  <span>{item.distanceKm} km</span>
                </p>
              </div>

              <button
                type="button"
                disabled={takeMutation.isPending}
                onClick={() => takeMutation.mutate(id)}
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