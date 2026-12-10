import { useAuthStore } from '../../hooks/useAuthStore.ts';
import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const isLoading = useAuthStore((state) => state.isLoading);
  const sessionError = useAuthStore((state) => state.sessionError);
  const sessionExpired = useAuthStore((state) => state.sessionExpired);

  if (isLoading) {
    // wait
    return <p>Authenticating...</p>;
  }

  if (sessionError) {
    // block protected content, but don't redirect
    return null;
  }

  if (!user) {
    //redirect to /login
    return (
      <Navigate
        to='/login'
        state={{ from: location, preserveUnsavedDesign: sessionExpired }}
        replace={true}
      />
    );
  }

  return children;
}

export default ProtectedRoute;
