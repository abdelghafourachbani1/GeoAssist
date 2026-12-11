import { useAuth } from '../context/AuthContext.jsx';
import SitesMapSection from '../components/SitesMapSection.jsx';
import SignalementsSection from '../components/SignalementsSection.jsx';
import ClientStatsSection from '../components/ClientStatsSection.jsx';

export default function ClientDashboardPage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-6 flex items-center justify-between">
        <div>
          <span className="text-lg font-bold text-white">GeoAssist</span>
          <span className="ml-2 rounded bg-sky-500/15 px-2 py-0.5 text-xs text-sky-300">
            Client
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-sm text-slate-300">{user?.nom || user?.email}</span>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <ClientStatsSection />
        <SitesMapSection />
        <SignalementsSection />
      </main>
    </div>
  );
}