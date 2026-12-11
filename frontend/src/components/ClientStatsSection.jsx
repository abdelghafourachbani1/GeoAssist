import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/client.js';

function toInputDate(date) {
  return date.toISOString().slice(0, 10);
}

function defaultDebut() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return toInputDate(d);
}

function formatDelai(minutes) {
  return minutes === null || minutes === undefined ? '—' : `${minutes} min`;
}

export default function ClientStatsSection() {
  const [dateDebut, setDateDebut] = useState(defaultDebut);
  const [dateFin, setDateFin] = useState(() => toInputDate(new Date()));

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['stats', { dateDebut, dateFin }],
    queryFn: async () => {
      const params = {};
      if (dateDebut) params.dateDebut = dateDebut;
      if (dateFin) params.dateFin = dateFin;
      const { data } = await apiClient.get('/statistiques/secteurs', { params });
      return data;
    },
  });

  const secteurs = stats?.secteurs || [];
  const total = secteurs.reduce((sum, row) => sum + row.total, 0);
  const terminees = secteurs.reduce((sum, row) => sum + row.terminees, 0);
  const sommeDelais = secteurs.reduce(
    (sum, row) => (row.delaiMoyenMinutes === null ? sum : sum + row.delaiMoyenMinutes * row.terminees),
    0
  );
  const delaiGlobal = terminees > 0 ? Math.round((sommeDelais / terminees) * 10) / 10 : null;

  return (
    <section>
      <div className="row">
        <h2>Tableau de bord par secteur</h2>
        <div className="row">
          <label htmlFor="dateDebut">Du</label>
          <input
            id="dateDebut"
            type="date"
            value={dateDebut}
            onChange={(e) => setDateDebut(e.target.value)}
          />
          <label htmlFor="dateFin">au</label>
          <input
            id="dateFin"
            type="date"
            value={dateFin}
            onChange={(e) => setDateFin(e.target.value)}
          />
        </div>
      </div>

      {isLoading && <p className="muted">Chargement des statistiques...</p>}

      {error && (
        <p className="error-text">
          {error.response?.data?.message || 'Impossible de charger les statistiques.'}
        </p>
      )}

      {!isLoading && !error && (
        <>
          <div className="grid">
            <div className="card">
              <div className="muted">Total</div>
              <div className="big">{total}</div>
            </div>
            <div className="card">
              <div className="muted">Terminées</div>
              <div className="big">{terminees}</div>
            </div>
            <div className="card">
              <div className="muted">Délai moyen de résolution</div>
              <div className="big">{formatDelai(delaiGlobal)}</div>
            </div>
          </div>

          <div>
            <table>
              <thead>
                <tr>
                  <th>Secteur</th>
                  <th>Code</th>
                  <th className="num">Total</th>
                  <th className="num">Terminées</th>
                  <th className="num">Délai moyen</th>
                </tr>
              </thead>
              <tbody>
                {secteurs.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      Aucune intervention sur la période.
                    </td>
                  </tr>
                ) : (
                  secteurs.map((row) => (
                    <tr key={row.secteurId}>
                      <td>
                        {row.libelle}
                        {row.actif === false && (
                          <span className="badge">
                            inactif
                          </span>
                        )}
                      </td>
                      <td>{row.code}</td>
                      <td className="num">{row.total}</td>
                      <td className="num">{row.terminees}</td>
                      <td className="num">
                        {formatDelai(row.delaiMoyenMinutes)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
