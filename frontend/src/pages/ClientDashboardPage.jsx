import { useAuth } from '../context/AuthContext.jsx';
import SitesMapSection from '../components/SitesMapSection.jsx';
import SignalementsSection from '../components/SignalementsSection.jsx';
import ClientStatsSection from '../components/ClientStatsSection.jsx';

export default function ClientDashboardPage() {
  const { user, logout } = useAuth();

  return (
    <div>
      <header>
        <div>
          <span>GeoAssist</span>
          <span className="badge">
            Client
          </span>
        </div>
        <div className="row">
          <span className="muted">{user?.nom || user?.email}</span>
          <button
            type="button"
            onClick={logout}
          >
            Déconnexion
          </button>
        </div>
      </header>

      <main className="page">
        <ClientStatsSection />
        <SitesMapSection />
        <SignalementsSection />
      </main>
    </div>
  );
}