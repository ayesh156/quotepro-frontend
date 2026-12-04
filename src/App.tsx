import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { SettingsProvider } from './context/SettingsContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { CartProvider } from './context/CartContext';
import AppRoutes from './routes/AppRoutes';
import { DemoBanner } from './components/DemoBanner';

export default function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <DataProvider>
            <CartProvider>
              {/* Opt in to v7 behaviour now so upgrading later is painless (and the console stays quiet). */}
              <BrowserRouter
                basename={
                  import.meta.env.VITE_DEMO_MODE === 'true'
                    ? (import.meta.env.VITE_DEMO_SUBPATH || '/demo/quote-pro').replace(/\/$/, '')
                    : undefined
                }
                future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
              >
                <DemoBanner />
                <AppRoutes />
              </BrowserRouter>
            </CartProvider>
          </DataProvider>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}
