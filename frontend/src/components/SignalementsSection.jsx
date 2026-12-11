import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/client.js';

export default function SignalementsSection() {
  const queryClient = useQueryClient();

  const [siteId, setSiteId] = useState('');
  const [secteurId, setSecteurId] = useState('');
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [statutFilter, setStatutFilter] = useState('');
  const [secteurFilter, setSecteurFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);

  const { data: sites = [] } = useQuery({
    queryKey: ['sites'],
    queryFn: async () => {
      const { data } = await apiClient.get('/sites');
      return data.sites || data || [];
    },
  });

  const { data: secteurs = [] } = useQuery({
    queryKey: ['secteurs', { actif: true }],
    queryFn: async () => {
      const { data } = await apiClient.get('/secteurs', { params: { actif: true } });
      return data.secteurs || data || [];
    },
  });

  const { data: tousSecteurs = [] } = useQuery({
    queryKey: ['secteurs', 'all'],
    queryFn: async () => {
      const { data } = await apiClient.get('/secteurs');
      return data.secteurs || data || [];
    },
  });

  const { data: interventions = [], isLoading, error: listError } = useQuery({
    queryKey: ['interventions', { statut: statutFilter, secteur: secteurFilter }],
    queryFn: async () => {
      const params = {};
      if (statutFilter) params.statut = statutFilter;
      if (secteurFilter) params.secteur = secteurFilter;
      const { data } = await apiClient.get('/interventions', { params });
      return data.interventions || data || [];
    },
  });

  const { data: detail, error: detailError } = useQuery({
    queryKey: ['intervention', selectedId],
    enabled: Boolean(selectedId),
    queryFn: async () => {
      const { data } = await apiClient.get(`/interventions/${selectedId}`);
      return data.intervention || data;
    },
  });

  const createInterventionMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/interventions', payload);
      return data.intervention || data;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      setTitre('');
      setDescription('');
      setSelectedId(created?._id || created?.id || null);
      setStatusMessage({ type: 'success', text: 'Signalement créé.' });
    },
    onError: (err) => {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Erreur lors de la création.',
      });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ id, texte }) => {
      const { data } = await apiClient.post(`/interventions/${id}/notes`, { texte });
      return data.intervention || data;
    },
    onSuccess: (updated) => {
      setNoteText('');
      queryClient.setQueryData(['intervention', selectedId], updated);
      queryClient.invalidateQueries({ queryKey: ['interventions'] });
      setStatusMessage({ type: 'success', text: 'Note ajoutée au journal.' });
    },
    onError: (err) => {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Impossible d’ajouter la note.',
      });
    },
  });

  function handleCreate(e) {
    e.preventDefault();
    setStatusMessage(null);
    if (!siteId || !secteurId || !titre.trim() || !description.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Sélectionnez un site, un secteur, un titre et une description.',
      });
      return;
    }

    createInterventionMutation.mutate({
      siteId,
      secteurId,
      titre: titre.trim(),
      description: description.trim(),
    });
  }

  function handleAddNote(e) {
    e.preventDefault();
    if (!selectedId || !noteText.trim()) return;
    addNoteMutation.mutate({ id: selectedId, texte: noteText.trim() });
  }

  return (
    <section>
      <h2>Signalements d&apos;intervention</h2>

      <form onSubmit={handleCreate} className="row">
        <select
          value={siteId}
          onChange={(e) => {
            const nextSiteId = e.target.value;
            setSiteId(nextSiteId);
            const site = sites.find((s) => (s._id || s.id) === nextSiteId);
            const siteSecteurId = site?.secteur?._id || site?.secteur || '';
            setSecteurId(secteurs.some((sec) => sec._id === siteSecteurId) ? siteSecteurId : '');
          }}
        >
          <option value="">Choisir un site...</option>
          {sites.map((s) => (
            <option key={s._id || s.id} value={s._id || s.id}>
              {s.nom}
              {s.secteur?.actif === false ? ' (secteur inactif)' : ''}
            </option>
          ))}
        </select>

        <select
          value={secteurId}
          onChange={(e) => setSecteurId(e.target.value)}
          disabled
          title="Le secteur est celui du site sélectionné"
        >
          <option value="">
            {siteId ? 'Secteur du site inactif : signalement impossible' : 'Secteur (selon le site)...'}
          </option>
          {secteurs.map((sec) => (
            <option key={sec._id || sec.id} value={sec._id || sec.id}>
              {sec.libelle} ({sec.code})
            </option>
          ))}
        </select>

        <input
          type="text"
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          placeholder="Titre du signalement"
        />

        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description détaillée"
        />

        <button
          type="submit"
          disabled={createInterventionMutation.isPending}
        >
          {createInterventionMutation.isPending ? 'Envoi...' : 'Créer le signalement'}
        </button>
      </form>

      {statusMessage && (
        <p
          className={statusMessage.type === 'error' ? 'msg error' : 'msg success'}
        >
          {statusMessage.text}
        </p>
      )}

      <div className="row">
        <select
          value={statutFilter}
          onChange={(e) => setStatutFilter(e.target.value)}
        >
          <option value="">Tous les statuts</option>
          <option value="a_prendre_en_charge">À prendre en charge</option>
          <option value="affectee">Affectée</option>
          <option value="en_cours">En cours</option>
          <option value="terminee">Terminée</option>
        </select>

        <select
          value={secteurFilter}
          onChange={(e) => setSecteurFilter(e.target.value)}
        >
          <option value="">Tous les secteurs</option>
          {tousSecteurs.map((sec) => (
            <option key={sec._id || sec.id} value={sec._id || sec.id}>
              {sec.libelle}
            </option>
          ))}
        </select>
      </div>

      <div className="split">
        <div>
          {isLoading && <p className="muted">Chargement...</p>}
          {listError && (
            <p className="error-text">
              {listError.response?.data?.message || 'Erreur lors du chargement des signalements.'}
            </p>
          )}
          {detailError && (
            <p className="error-text">
              {detailError.response?.data?.message || 'Impossible de charger le détail.'}
            </p>
          )}
          {!isLoading && interventions.length === 0 && (
            <p className="muted">Aucun signalement trouvé.</p>
          )}
          {interventions.map((item) => {
            const id = item._id || item.id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(id)}
                className={selectedId === id ? 'item selected' : 'item'}
              >
                <div className="row">
                  <span>{item.titre}</span>
                  <span className="badge">
                    {item.statut}
                  </span>
                </div>
                <p className="muted">
                  {item.site?.nom || item.siteNom || 'Site'} · {item.secteur?.libelle || 'Secteur'}
                </p>
              </button>
            );
          })}
        </div>

        {detail && (
          <div className="card">
            <div className="row">
              <div>
                <h3>{detail.titre}</h3>
                <p className="muted">{detail.description}</p>
                <p className="muted">
                  Site : {detail.site?.nom || '—'}
                  {detail.site?.adresse ? ` (${detail.site.adresse})` : ''} · Secteur :{' '}
                  {detail.secteur?.libelle || '—'}
                </p>
                <p className="muted">
                  Technicien : {detail.technicien?.nom || 'non affecté'}
                  {detail.dateCloture
                    ? ` · Clôturée le ${new Date(detail.dateCloture).toLocaleString('fr-FR')}`
                    : ''}
                </p>
              </div>
              <span className="badge">
                {detail.statut}
              </span>
            </div>

            <div>
              <h4>
                Journal d&apos;historique
              </h4>
              <ul>
                {(detail.historique || []).map((entry, idx) => (
                  <li key={idx} className="line">
                    <span>
                      Statut : {entry.statut}
                      {entry.acteur?.nom ? ` — ${entry.acteur.nom}` : ''}
                    </span>
                    <span className="muted">
                      {entry.date ? new Date(entry.date).toLocaleString('fr-FR') : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4>
                Notes ({(detail.notes || []).length})
              </h4>
              <ul>
                {(detail.notes || []).map((n, idx) => (
                  <li key={idx} className="card">
                    <p>{n.texte}</p>
                    <span className="muted">
                      {n.auteur?.nom || 'Utilisateur'}
                      {n.date ? ` · ${new Date(n.date).toLocaleString('fr-FR')}` : ''}
                    </span>
                  </li>
                ))}
              </ul>

              {detail.statut !== 'terminee' && (
                <form onSubmit={handleAddNote} className="row">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    maxLength={1000}
                    placeholder="Ajouter une note..."
                  />
                  <button
                    type="submit"
                    disabled={addNoteMutation.isPending}
                  >
                    Publier
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}