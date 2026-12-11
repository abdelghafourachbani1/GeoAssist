import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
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
  const [secteurId, setSecteurId] = useState('');
  const [pickedCoords, setPickedCoords] = useState({ lat: 33.5731, lng: -7.5898 });
  const [feedback, setFeedback] = useState(null);
  const [editing, setEditing] = useState(null);

  const { data: sites = [], isLoading, error } = useQuery({
    queryKey: ['sites'],
    queryFn: async () => {
      const { data } = await apiClient.get('/sites');
      return data.sites || data || [];
    },
  });

  const { data: secteursActifs = [] } = useQuery({
    queryKey: ['secteurs', { actif: true }],
    queryFn: async () => {
      const { data } = await apiClient.get('/secteurs', { params: { actif: true } });
      return data.secteurs || data || [];
    },
  });

  const { data: interventions = [] } = useQuery({
    queryKey: ['interventions', { statut: '', secteur: '' }],
    queryFn: async () => {
      const { data } = await apiClient.get('/interventions');
      return data.interventions || data || [];
    },
  });

  const updateSiteMutation = useMutation({
    mutationFn: async ({ id, nom: nextNom, adresse: nextAdresse }) => {
      const { data } = await apiClient.patch(`/sites/${id}`, { nom: nextNom, adresse: nextAdresse });
      return data.site || data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
      setEditing(null);
      setFeedback({ type: 'success', text: 'Site modifié avec succès.' });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Impossible de modifier le site.',
      });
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
      setSecteurId('');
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

    if (!nom.trim() || !adresse.trim() || !secteurId) {
      setFeedback({ type: 'error', text: 'Le nom, l’adresse et le secteur du site sont obligatoires.' });
      return;
    }

    createSiteMutation.mutate({
      nom: nom.trim(),
      adresse: adresse.trim(),
      secteur: secteurId,
      localisation: {
        type: 'Point',
        coordinates: [Number(pickedCoords.lng), Number(pickedCoords.lat)],
      },
    });
  }

  return (
    <section>
      <div className="row">
        <div>
          <h2>Mes sites & carte</h2>
          <p className="muted">
            Cliquez sur la carte pour positionner un nouveau site.
          </p>
        </div>
        <span className="badge">
          {pickedCoords.lat}, {pickedCoords.lng}
        </span>
      </div>

      <div className="map">
        <MapContainer
          center={[pickedCoords.lat, pickedCoords.lng]}
          zoom={13}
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
          {interventions.map((item) => {
            const coords = item.localisation?.coordinates;
            if (!Array.isArray(coords) || coords.length < 2) return null;
            return (
              <CircleMarker
                key={`int-${item._id}`}
                center={[coords[1], coords[0]]}
                radius={7}
                pathOptions={{ color: '#333', fillColor: '#fff', fillOpacity: 1, weight: 2 }}
              >
                <Popup>
                  <strong>{item.titre}</strong>
                  <div>{item.site?.nom}</div>
                  <div>Statut : {item.statut}</div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <p className="muted">
        Épingles : sites · Cercles : interventions
      </p>

      <form onSubmit={handleSubmit} className="row">
        <input
          type="text"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder="Nom du site"
        />
        <input
          type="text"
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
          placeholder="Adresse"
        />
        <select
          value={secteurId}
          onChange={(e) => setSecteurId(e.target.value)}
        >
          <option value="">Secteur actif...</option>
          {secteursActifs.map((sec) => (
            <option key={sec._id} value={sec._id}>
              {sec.libelle} ({sec.code})
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={createSiteMutation.isPending}
        >
          {createSiteMutation.isPending ? 'Création...' : 'Ajouter le site'}
        </button>
      </form>

      {feedback && (
        <p
          role="status"
          className={feedback.type === 'error' ? 'msg error' : 'msg success'}
        >
          {feedback.text}
        </p>
      )}

      {isLoading && <p className="muted">Chargement des sites...</p>}
      {error && (
        <p className="error-text">Erreur lors du chargement des sites.</p>
      )}

      <div className="grid">
        {sites.map((site) => {
          const id = site._id || site.id;
          return (
            <div
              key={id}
              onClick={() => onSelectSite?.(site)} className="card"
            >
              <div className="row">
                <h3>{site.nom}</h3>
                {site.localisationFigee && (
                  <span className="badge">
                    Position figée
                  </span>
                )}
              </div>
              {site.adresse && (
                <p className="muted">{site.adresse}</p>
              )}
              <p className="muted">
                {site.secteur?.libelle || 'Secteur'}
                {site.secteur && site.secteur.actif === false ? ' (inactif)' : ''}
              </p>

              {editing?.id === id ? (
                <form
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!editing.nom.trim() || !editing.adresse.trim()) {
                      setFeedback({ type: 'error', text: 'Le nom et l’adresse ne peuvent pas être vides.' });
                      return;
                    }
                    updateSiteMutation.mutate({
                      id,
                      nom: editing.nom.trim(),
                      adresse: editing.adresse.trim(),
                    });
                  }}
                >
                  <input
                    type="text"
                    value={editing.nom}
                    onChange={(e) => setEditing((prev) => ({ ...prev, nom: e.target.value }))}
                  />
                  <input
                    type="text"
                    value={editing.adresse}
                    onChange={(e) => setEditing((prev) => ({ ...prev, adresse: e.target.value }))}
                  />
                  <div className="row">
                    <button
                      type="submit"
                      disabled={updateSiteMutation.isPending}
                    >
                      Enregistrer
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing({ id, nom: site.nom, adresse: site.adresse || '' });
                  }}
                >
                  Modifier
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}