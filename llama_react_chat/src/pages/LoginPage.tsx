import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Login } from '../components/Login';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { isAuthenticated, loginSuccess } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/chat');
    }
  }, [isAuthenticated, navigate]);

  const handleLoginSuccess = () => {
    loginSuccess();
    navigate('/chat');
  };

  return <Login onLoginSuccess={handleLoginSuccess} />;
}
