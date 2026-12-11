import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/client.js';

export default function TechMissionsSection() {
  const queryClient = useQueryClient();
  const [noteByMission, setNoteByMission] = useState({});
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
    queryClient.invalidateQueries({ queryKey: ['proches'] });
    queryClient.invalidateQueries({ queryKey: ['stats'] });
  };

  const startMutation = useMutation({
    mutationFn: async (id) => {
      const { data } = await apiClient.patch(`/interventions/${id}/demarrer`);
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
      const { data } = await apiClient.patch(`/interventions/${id}/cloturer`);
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
    mutationFn: async ({ id, contenu }) => {
      const { data } = await apiClient.post(`/interventions/${id}/notes`, { contenu });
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
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-white">Mes missions</h2>

      {message && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            message.type === 'error'
              ? 'bg-rose-500/15 text-rose-300'
              : 'bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {message.text}
        </p>
      )}

      {isLoading && <p className="text-sm text-slate-400">Chargement des missions...</p>}
      {!isLoading && missions.length === 0 && (
        <p className="text-sm text-slate-400">Aucune mission assignée pour le moment.</p>
      )}

      <div className="space-y-3">
        {missions.map((mission) => {
          const id = mission._id || mission.id;
          const noteValue = noteByMission[id] || '';

          return (
            <div
              key={id}
              className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/80 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-white">{mission.titre}</h3>
                  <p className="text-xs text-slate-400">
                    Statut : <span className="text-sky-300">{mission.statut}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {mission.statut === 'affectee' && (
                    <button
                      type="button"
                      onClick={() => startMutation.mutate(id)}
                      disabled={startMutation.isPending}
                      className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
                    >
                      Start
                    </button>
                  )}

                  {mission.statut === 'en_cours' && (
                    <button
                      type="button"
                      onClick={() => finishMutation.mutate(id)}
                      disabled={finishMutation.isPending}
                      className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Finish
                    </button>
                  )}
                </div>
              </div>

              {mission.statut !== 'terminee' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!noteValue.trim()) return;
                    noteMutation.mutate({ id, contenu: noteValue.trim() });
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={noteValue}
                    onChange={(e) =>
                      setNoteByMission((prev) => ({ ...prev, [id]: e.target.value }))
                    }
                    placeholder="Ajouter une note d'exécution..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={noteMutation.isPending}
                    className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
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