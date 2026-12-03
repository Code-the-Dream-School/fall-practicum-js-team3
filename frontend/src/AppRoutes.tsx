/*
  AppRoutes: decides which page to show for each address in the browser.
  /          -> the landing page for visitors, or the editor (App) for a logged-in user
  /register  -> the registration page
  /login     -> the sign-in page
  When the app starts, it also checks whether a saved login (token) is still valid,
  so a user who reloads the page stays logged in.
*/
import { useEffect } from 'react';
import { Route, Routes, useBlocker, useLocation } from 'react-router-dom';
import Header from './components/Header.tsx';
import AuthTopBar from './components/auth/AuthTopBar.tsx';
import { useAuthStore } from './hooks/useAuthStore.ts';
import { useDesignStore } from './hooks/useDesignStore.ts';
import { useShowLanding } from './hooks/useShowLanding.ts';
import LoginPage from './pages/LoginPage.tsx';
import RegisterPage from './pages/RegisterPage.tsx';
import MyProjectsPage from './pages/MyProjectsPage.tsx';
import NewProjectPage from './pages/NewProjectPage.tsx';
import EditorPage from './pages/EditorPage.tsx';
import ProtectedRoute from './components/auth/ProtectedRoute.tsx';
import HomeRoute from './components/auth/HomeRoute.tsx';

export default function AppRoutes() {
  const loadUser = useAuthStore((state) => state.loadUser);
  const user = useAuthStore((state) => state.user);
  const isDirty = useDesignStore((state) => state.isDirty);
  const discardDesign = useDesignStore((state) => state.reset);
  const { pathname } = useLocation();
  const showLanding = useShowLanding();
  
  // The landing, login and register pages have their own top bar, so the old Header is
  // hidden only while the visitor is logged out and there is no session error to show.
  const isAuthPage = pathname === '/login' || pathname === '/register';
  const hasOwnTopBar = pathname === '/' || isAuthPage;

  // The editor pages (logged-in user) have their own EditorHeader.
  const isEditorRoute =
    user !== null &&
    (
      (pathname === '/' && !showLanding) ||
      pathname === '/editor' ||
      pathname.startsWith('/editor/')
    );

  // The landing, login, register and editor pages have their own headers.
  const hideHeader = (hasOwnTopBar && showLanding) || isEditorRoute;
  const blocker = useBlocker(({ nextLocation, historyAction }) => {
    const navigationState: unknown = nextLocation.state;
    // History entries retain state, but consent only applies to the original Load navigation.
    const acceptedUnsavedChanges =
      historyAction === 'PUSH' &&
      typeof navigationState === 'object' &&
      navigationState !== null &&
      'acceptedUnsavedChanges' in navigationState &&
      navigationState.acceptedUnsavedChanges === true;
    // Allow the auth-recovery navigation to preserve the current unsaved design.
    const preserveUnsavedDesign =
      historyAction !== 'POP' &&
      typeof navigationState === 'object' &&
      navigationState !== null &&
      'preserveUnsavedDesign' in navigationState &&
      navigationState.preserveUnsavedDesign === true;

    return isDirty && !acceptedUnsavedChanges && !preserveUnsavedDesign;
  });

  // Runs once at startup. If the page closes first, the request is cancelled
  useEffect(() => {
    const controller = new AbortController();
    loadUser(controller.signal);
    return () => controller.abort();
  }, [loadUser]);

  // Protect in-app navigation, including links and browser Back/Forward.
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm('You have unsaved changes. Leave this page anyway?')) {
      discardDesign();
      blocker.proceed();
    } else {
      blocker.reset();
    }
  }, [blocker, discardDesign]);

  // Protect refresh, tab close, and navigation to another site.
  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [isDirty]);
  return (
    <>
      {!hideHeader && <Header />}
      {hideHeader && isAuthPage && <AuthTopBar />}
      <Routes>
        <Route path='/' element={<HomeRoute />} />
        <Route path='/register' element={<RegisterPage />} />
        <Route path='/login' element={<LoginPage />} />
        <Route
          path='/projects'
          element={
            <ProtectedRoute>
              <MyProjectsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path='/editor'
          element={
            <ProtectedRoute>
              <NewProjectPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path='/editor/:id'
          element={
            <ProtectedRoute>
              <EditorPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}
