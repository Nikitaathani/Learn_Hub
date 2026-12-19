import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ConfigProvider } from './context/ConfigContext';

// Stylesheet load order matches the original app (hand-written design system first,
// then the Tailwind build) so the interface is visually identical.
import './styles/variables.css';
import './styles/base.css';
import './styles/components.css';
import './styles/responsive.css';
import './styles/input.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ConfigProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ConfigProvider>
    </BrowserRouter>
  </StrictMode>
);
