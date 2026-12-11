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

  const { data: interventions = [], isLoading } = useQuery({
    queryKey: ['interventions', { statut: statutFilter, secteur: secteurFilter }],
    queryFn: async () => {
      const params = {};
      if (statutFilter) params.statut = statutFilter;
      if (secteurFilter) params.secteur = secteurFilter;
      const { data } = await apiClient.get('/interventions', { params });
      return data.interventions || data || [];
    },
  });

  const { data: detail } = useQuery({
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
    mutationFn: async ({ id, contenu }) => {
      const { data } = await apiClient.post(`/interventions/${id}/notes`, { contenu });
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
    if (!siteId || !secteurId || !titre.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Sélectionnez un site, un secteur et un titre.',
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
    addNoteMutation.mutate({ id: selectedId, contenu: noteText.trim() });
  }

  return (
    <section className="space-y-6 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-white">Signalements d&apos;intervention</h2>

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <select
          value={siteId}
          onChange={(e) => setSiteId(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        >
          <option value="">Choisir un site...</option>
          {sites.map((s) => (
            <option key={s._id || s.id} value={s._id || s.id}>
              {s.nom}
            </option>
          ))}
        </select>

        <select
          value={secteurId}
          onChange={(e) => setSecteurId(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        >
          <option value="">Choisir un secteur actif...</option>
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
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />

        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description détaillée"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />

        <button
          type="submit"
          disabled={createInterventionMutation.isPending}
          className="md:col-span-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          {createInterventionMutation.isPending ? 'Envoi...' : 'Créer le signalement'}
        </button>
      </form>

      {statusMessage && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            statusMessage.type === 'error'
              ? 'bg-rose-500/15 text-rose-300'
              : 'bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {statusMessage.text}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <select
          value={statutFilter}
          onChange={(e) => setStatutFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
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
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        >
          <option value="">Tous les secteurs</option>
          {secteurs.map((sec) => (
            <option key={sec._id || sec.id} value={sec._id || sec.id}>
              {sec.libelle}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          {isLoading && <p className="text-sm text-slate-400">Chargement...</p>}
          {!isLoading && interventions.length === 0 && (
            <p className="text-sm text-slate-400">Aucun signalement trouvé.</p>
          )}
          {interventions.map((item) => {
            const id = item._id || item.id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(id)}
                className={`w-full text-left rounded-lg border p-3 transition ${
                  selectedId === id
                    ? 'border-sky-500 bg-slate-800/80'
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-white">{item.titre}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-sky-300">
                    {item.statut}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {item.site?.nom || item.siteNom || 'Site'} · {item.secteur?.libelle || 'Secteur'}
                </p>
              </button>
            );
          })}
        </div>

        {detail && (
          <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-950/90 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-white">{detail.titre}</h3>
                <p className="text-xs text-slate-400">{detail.description}</p>
              </div>
              <span className="rounded bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300">
                {detail.statut}
              </span>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Journal d&apos;historique
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                {(detail.historique || []).map((entry, idx) => (
                  <li key={idx} className="flex justify-between border-b border-slate-800/70 pb-1">
                    <span>Statut : {entry.statut}</span>
                    <span className="text-slate-500">
                      {entry.date ? new Date(entry.date).toLocaleString('fr-FR') : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Notes ({(detail.notes || []).length})
              </h4>
              <ul className="mt-2 space-y-1.5">
                {(detail.notes || []).map((n, idx) => (
                  <li key={idx} className="rounded bg-slate-900 p-2 text-xs text-slate-200">
                    <p>{n.contenu}</p>
                    <span className="text-[11px] text-slate-500">
                      {n.auteur?.nom || 'Utilisateur'}
                    </span>
                  </li>
                ))}
              </ul>

              {detail.statut !== 'terminee' && (
                <form onSubmit={handleAddNote} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Ajouter une note..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white"
                  />
                  <button
                    type="submit"
                    disabled={addNoteMutation.isPending}
                    className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-500"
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