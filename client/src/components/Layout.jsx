import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import { Outlet } from 'react-router-dom';
import useReveal from '../hooks/useReveal';

/**
 * App shell: navbar, page content (Outlet) and footer. Scrolls to top on route
 * change and drives the scroll-reveal animation for `.reveal` elements.
 */
export default function Layout() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Reveal `.reveal` elements as they enter the viewport (one hook for every page).
  useReveal();

  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
}
