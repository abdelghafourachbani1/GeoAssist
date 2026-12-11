import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !motDePasse) {
      setError('Veuillez renseigner votre email et votre mot de passe.');
      return;
    }

    try {
      const loggedUser = await login({ email, motDePasse });
      const fromPath = location.state?.from?.pathname;

      if (fromPath) {
        navigate(fromPath, { replace: true });
        return;
      }

      if (loggedUser?.role === 'technicien') {
        navigate('/technicien', { replace: true });
      } else {
        navigate('/client', { replace: true });
      }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        (err.response?.status === 401
          ? 'Identifiants invalides.'
          : 'Erreur de connexion au serveur.');
      setError(message);
    }
  }

  return (
    <main className="login">
      <div>
        <h1>GeoAssist</h1>
        <p className="muted">
          Connectez-vous à votre espace client ou technicien.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="email">
              Adresse e-mail
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nom@exemple.com"
              required
            />
          </div>

          <div>
            <label htmlFor="motDePasse">
              Mot de passe
            </label>
            <input
              id="motDePasse"
              name="motDePasse"
              type="password"
              autoComplete="current-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </main>
  );
}