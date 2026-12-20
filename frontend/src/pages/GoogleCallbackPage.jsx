import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/common/StateViews';

export function GoogleCallbackPage() {
  const [searchParams] = useSearchParams();
  const { setToken, refreshUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      navigate('/login?oauth_error=google_failed', { replace: true });
      return;
    }

    setToken(token);
    refreshUser().then((user) => {
      if (!user) {
        navigate('/login?oauth_error=google_failed', { replace: true });
        return;
      }

      if (user.video_chat_eligibility?.eligible) {
        navigate('/chat', { replace: true });
      } else {
        navigate('/settings', { replace: true });
      }
    });
  }, [searchParams, setToken, refreshUser, navigate]);

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <LoadingState message="Menyelesaikan login Google Anda..." />
    </div>
  );
}
