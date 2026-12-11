import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/client.js';

export default function ClientStatsSection() {
  const [periode, setPeriode] = useState('30d');

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['stats', { periode }],
    queryFn: async () => {
      const { data } = await apiClient.get('/interventions/stats', {
        params: { periode },
      });
      return data.stats || data;
    },
  });

  if (isLoading) {
    return (
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 text-sm text-slate-400">
        Chargement des statistiques...
      </section>
    );
  }

  if (error || !stats) {
    return (
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 text-sm text-rose-400">
        Impossible de charger les statistiques.
      </section>
    );
  }

  const byStatut = stats.byStatut || {};
  const bySecteur = stats.bySecteur || [];

  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">Tableau de bord & statistiques</h2>
        <select
          aria-label="Sélectionner une période"
          value={periode}
          onChange={(e) => setPeriode(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
        >
          <option value="7d">7 derniers jours</option>
          <option value="30d">30 derniers jours</option>
          <option value="all">Toute la période</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="text-xs text-slate-400">Total</div>
          <div className="mt-1 text-2xl font-bold text-white">{stats.total ?? 0}</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="text-xs text-slate-400">En cours</div>
          <div className="mt-1 text-2xl font-bold text-amber-400">{byStatut.en_cours ?? 0}</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="text-xs text-slate-400">Terminées</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">{byStatut.terminee ?? 0}</div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="text-xs text-slate-400">Résolution moy.</div>
          <div className="mt-1 text-2xl font-bold text-sky-400">
            {stats.avgResolutionHours ?? 0} h
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-950 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Secteur</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3 text-right">Interventions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 bg-slate-900/50">
            {bySecteur.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-4 text-center text-slate-400">
                  Aucune donnée par secteur.
                </td>
              </tr>
            ) : (
              bySecteur.map((row, index) => (
                <tr key={row.secteurId || index}>
                  <td className="px-4 py-3 font-medium text-white">{row.libelle}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">{row.code}</td>
                  <td className="px-4 py-3 text-right font-semibold text-sky-300">
                    {row.count}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}