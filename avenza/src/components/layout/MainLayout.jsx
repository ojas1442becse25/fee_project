import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectPersistenceError } from '../../store/appSlice';
import Navbar from './Navbar';

function RouteContent() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const main = useRef(null);
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToTarget = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };

      if (!scrollToTarget()) {
        let attempts = 0;
        const timer = setInterval(() => {
          attempts += 1;
          if (scrollToTarget() || attempts >= 20) {
            clearInterval(timer);
          }
        }, 50);
        return () => clearInterval(timer);
      }
    } else if (lastPath.current !== pathname && navigationType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      main.current?.focus({ preventScroll: true });
    }
    lastPath.current = pathname;
  }, [pathname, hash, navigationType]);

  return (
    <main ref={main} className="main-content" id="main-content" tabIndex={-1}>
      <Outlet />
    </main>
  );
}

function MainLayout() {
  const persistenceError = useSelector(selectPersistenceError);
  return (
    <div className="main-layout">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      {persistenceError && (
        <p className="storage-notice" role="alert">
          Browser storage is unavailable. Changes may be lost on refresh.
        </p>
      )}
      <Suspense fallback={<p className="route-loading" role="status">Loading page…</p>}>
        <RouteContent />
      </Suspense>
    </div>
  );
}

export default MainLayout;
