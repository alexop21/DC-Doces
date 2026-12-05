/**
 * routes/AppRoutes.tsx
 * Roteamento principal da aplicação.
 *
 * - /login, /cadastro               -> públicas
 * - /cliente, /cliente/pedidos,
 *   /cliente/configuracoes          -> perfil "client" (dentro do ClientLayout)
 * - /admin, /admin/cardapio, /admin/pedidos, /admin/anotacoes,
 *   /admin/relatorio, /admin/configuracoes -> perfil "admin" (dentro do AdminLayout)
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ClientMenuPage } from '../pages/ClientMenuPage';
import { ClientOrdersPage } from '../pages/ClientOrdersPage';
import { ClientSettingsPage } from '../pages/ClientSettingsPage';
import { AdminDashboard } from '../pages/AdminDashboard';
import { AdminMenuPage } from '../pages/AdminMenuPage';
import { AdminOrdersPage } from '../pages/AdminOrdersPage';
import { AdminNotesPage } from '../pages/AdminNotesPage';
import { AdminReportPage } from '../pages/AdminReportPage';
import { AdminSettingsPage } from '../pages/AdminSettingsPage';
import { ClientLayout } from '../components/client/ClientLayout';
import { AdminLayout } from '../components/admin/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { ROUTES } from './routePaths';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={ROUTES.login} replace />} />

        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.register} element={<RegisterPage />} />

        {/* Área do Cliente: layout compartilhado (menu lateral / barra inferior) */}
        <Route
          element={
            <ProtectedRoute allowedRole="client">
              <ClientLayout />
            </ProtectedRoute>
          }
        >
          <Route path={ROUTES.client} element={<ClientMenuPage />} />
          <Route path={ROUTES.clientOrders} element={<ClientOrdersPage />} />
          <Route path={ROUTES.clientSettings} element={<ClientSettingsPage />} />
        </Route>

        {/* Área do Administrador: layout compartilhado */}
        <Route
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path={ROUTES.admin} element={<AdminDashboard />} />
          <Route path={ROUTES.adminMenu} element={<AdminMenuPage />} />
          <Route path={ROUTES.adminOrders} element={<AdminOrdersPage />} />
          <Route path={ROUTES.adminNotes} element={<AdminNotesPage />} />
          <Route path={ROUTES.adminReport} element={<AdminReportPage />} />
          <Route path={ROUTES.adminSettings} element={<AdminSettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to={ROUTES.login} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
