import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AcUnitDetailsPage } from './pages/AcUnitDetailsPage';
import { CustomerAcUnitsPage } from './pages/CustomerAcUnitsPage';
import { CustomerDetailsPage } from './pages/CustomerDetailsPage';
import { CustomersPage } from './pages/CustomersPage';
import { DashboardPage } from './pages/DashboardPage';
import { InvoiceDetailsPage } from './pages/InvoiceDetailsPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { QuotationDetailsPage } from './pages/QuotationDetailsPage';
import { QuotationsPage } from './pages/QuotationsPage';
import { RemindersPage } from './pages/RemindersPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServicesPage } from './pages/ServicesPage';
import { SettingsPage } from './pages/SettingsPage';
import { SetupOwnerPage } from './pages/SetupOwnerPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<SetupOwnerPage />} />
            <Route path="/setup" element={<SetupOwnerPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/customers" element={<CustomersPage />} />
                <Route path="/customers/:id" element={<CustomerDetailsPage />} />
                <Route path="/ac-units" element={<CustomerAcUnitsPage />} />
                <Route path="/ac-units/:id" element={<AcUnitDetailsPage />} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/reminders" element={<RemindersPage />} />
                <Route path="/invoices" element={<InvoicesPage />} />
                <Route path="/invoices/:id" element={<InvoiceDetailsPage />} />
                <Route path="/quotations" element={<QuotationsPage />} />
                <Route path="/quotations/:id" element={<QuotationDetailsPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
