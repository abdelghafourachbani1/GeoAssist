import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/client.js';

function MissionJournal({ id }) {
  const { data: detail, isLoading, error } = useQuery({
    queryKey: ['intervention', id],
    queryFn: async () => {
      const { data } = await apiClient.get(`/interventions/${id}`);
      return data.intervention || data;
    },
  });

  if (isLoading) return <p className="muted">Chargement du journal...</p>;
  if (error || !detail) {
    return (
      <p className="error-text">
        {error?.response?.data?.message || 'Impossible de charger le journal.'}
      </p>
    );
  }

  return (
    <div className="card">
      <p className="muted">
        {detail.description}
        <br />
        Site : {detail.site?.nom} ({detail.site?.adresse}) · Secteur : {detail.secteur?.libelle} · Client :{' '}
        {detail.client?.nom}
      </p>
      <div>
        <h4>Historique</h4>
        <ul>
          {(detail.historique || []).map((entry, idx) => (
            <li key={idx} className="line">
              <span>
                {entry.statut}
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
      </div>
    </div>
  );
}

export default function TechMissionsSection() {
  const queryClient = useQueryClient();
  const [noteByMission, setNoteByMission] = useState({});
  const [openJournalId, setOpenJournalId] = useState(null);
  const [message, setMessage] = useState(null);

  const { data: missions = [], isLoading } = useQuery({
    queryKey: ['interventions', 'tech-missions'],
    queryFn: async () => {
      const { data } = await apiClient.get('/interventions');
      return data.interventions || data || [];
    },
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['interventions'] });
    queryClient.invalidateQueries({ queryKey: ['intervention'] });
    queryClient.invalidateQueries({ queryKey: ['proches'] });
    queryClient.invalidateQueries({ queryKey: ['stats'] });
  };

  const startMutation = useMutation({
    mutationFn: async (id) => {
      const { data } = await apiClient.patch(`/interventions/${id}/statut`, { statut: 'en_cours' });
      return data;
    },
    onSuccess: () => {
      setMessage({ type: 'success', text: 'Intervention démarrée (en_cours).' });
      refreshAll();
    },
    onError: (err) => {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Impossible de démarrer la mission.',
      });
    },
  });

  const finishMutation = useMutation({
    mutationFn: async (id) => {
      const { data } = await apiClient.patch(`/interventions/${id}/statut`, { statut: 'terminee' });
      return data;
    },
    onSuccess: () => {
      setMessage({ type: 'success', text: 'Intervention clôturée (terminee).' });
      refreshAll();
    },
    onError: (err) => {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Impossible de clôturer la mission.',
      });
    },
  });

  const noteMutation = useMutation({
    mutationFn: async ({ id, texte }) => {
      const { data } = await apiClient.post(`/interventions/${id}/notes`, { texte });
      return data;
    },
    onSuccess: (_, vars) => {
      setNoteByMission((prev) => ({ ...prev, [vars.id]: '' }));
      setMessage({ type: 'success', text: 'Note enregistrée.' });
      refreshAll();
    },
    onError: (err) => {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Erreur lors de l’ajout de la note.',
      });
    },
  });

  return (
    <section>
      <h2>Mes missions</h2>

      {message && (
        <p
          className={message.type === 'error' ? 'msg error' : 'msg success'}
        >
          {message.text}
        </p>
      )}

      {isLoading && <p className="muted">Chargement des missions...</p>}
      {!isLoading && missions.length === 0 && (
        <p className="muted">Aucune mission assignée pour le moment.</p>
      )}

      <div>
        {missions.map((mission) => {
          const id = mission._id || mission.id;
          const noteValue = noteByMission[id] || '';

          return (
            <div
              key={id} className="card"
            >
              <div className="row">
                <div>
                  <h3>{mission.titre}</h3>
                  <p className="muted">
                    Statut : <span>{mission.statut}</span> ·{' '}
                    {mission.site?.nom || 'Site'} · {mission.secteur?.libelle || 'Secteur'}
                  </p>
                </div>

                <div className="row">
                  <button
                    type="button"
                    onClick={() => setOpenJournalId(openJournalId === id ? null : id)}
                  >
                    {openJournalId === id ? 'Masquer le journal' : 'Journal'}
                  </button>
                  {mission.statut === 'affectee' && (
                    <button
                      type="button"
                      onClick={() => startMutation.mutate(id)}
                      disabled={startMutation.isPending}
                    >
                      Démarrer
                    </button>
                  )}

                  {mission.statut === 'en_cours' && (
                    <button
                      type="button"
                      onClick={() => finishMutation.mutate(id)}
                      disabled={finishMutation.isPending}
                    >
                      Terminer
                    </button>
                  )}
                </div>
              </div>

              {openJournalId === id && <MissionJournal id={id} />}

              {mission.statut !== 'terminee' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!noteValue.trim()) return;
                    noteMutation.mutate({ id, texte: noteValue.trim() });
                  }} className="row"
                >
                  <input
                    type="text"
                    value={noteValue}
                    onChange={(e) =>
                      setNoteByMission((prev) => ({ ...prev, [id]: e.target.value }))
                    }
                    placeholder="Ajouter une note d'exécution..."
                    maxLength={1000}
                  />
                  <button
                    type="submit"
                    disabled={noteMutation.isPending}
                  >
                    Note
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}