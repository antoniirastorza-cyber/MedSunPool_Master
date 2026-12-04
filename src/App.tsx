import React, { useState } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import Dashboard from './pages/Dashboard';
import ChatBot from './pages/features/ChatBot';
import LiveAssistant from './pages/features/LiveAssistant';
import LocationFinder from './pages/features/LocationFinder';
import PoolDesigner from './pages/features/PoolDesigner';
import ProductCatalog from './pages/features/ProductCatalog';
import VeoStudio from './pages/features/VeoStudio';
import Login from './pages/Login';

// Phase 4 Imports
import ConfigGeneral from './pages/admin/ConfigGeneral';
import PiscinasAdmin from './pages/admin/PiscinasAdmin';

// Phase 5 Import
import CustomCalculator from './pages/features/CustomCalculator';

// Phase 6 Imports
import FiltrationManager from './pages/admin/FiltrationManager';
import MaterialManager from './pages/admin/MaterialManager';
import InstallationGallery from './pages/features/InstallationGallery';

// Phase 7 Import
import AdminReports from './pages/admin/AdminReports';
import TerrainAnalyzer from './pages/features/TerrainAnalyzer';

// Phase 8 Import
import FloatingChat from './components/chat/FloatingChat';
import ChatTraining from './pages/admin/ChatTraining';

// Phase 9 Import
import ProjectMediaHub from './pages/features/ProjectMediaHub';

// Phase 10 Imports
import AdminClimatizacion from './components/admin/AdminClimatizacion'; // New Climatizacion Admin
import AdminIluminacion from './components/admin/AdminIluminacion'; // New Iluminacion Admin
import AdminLimpieza from './components/admin/AdminLimpieza'; // New Limpieza Admin
import ResourceManagerPage from './pages/admin/ResourceManagerPage';
import StairAdmin from './pages/admin/StairAdmin';
import ClimatizacionBuilder from './pages/features/ClimatizacionBuilder'; // New Climatizacion Page
import QuoteManager from './pages/features/QuoteManager';
import StairBuilder from './pages/features/StairBuilder';

// User Management Imports
import AuditLogPage from './pages/admin/AuditLogPage';
import ClientManager from './pages/admin/ClientManager';
import NotificationsConfig from './pages/admin/NotificationsConfig';
import UniversalCatalogManager from './pages/admin/UniversalCatalogManager';
import UserManagement from './pages/admin/UserManagement';

import AdminEquipamiento from './pages/admin/AdminEquipamiento';
import AdminJacuzzis from './pages/admin/jacuzzis/AdminJacuzzis';
import AdminPlayas from './pages/admin/playas/AdminPlayas';

// --- NEW PRESUPUESTOS MODULE IMPORTS ---
import ConfiguradorPro from './features/presupuestos/components/configurador/ConfiguradorPro';
import AdminAprobacion from './pages/admin/AdminAprobacion';
import SceneTest from './pages/features/SceneTest'; // Architecture MVP Test
import PresupuestosPage from './pages/presupuestos';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-bgLight">
      <Header toggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
      <Sidebar isOpen={sidebarOpen} closeSidebar={() => setSidebarOpen(false)} />
      <main className="pt-20 lg:pl-64 p-6 transition-all duration-300">{children}</main>
      <FloatingChat />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/stairs"
            element={
              <ProtectedRoute>
                <Layout>
                  <StairBuilder />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/catalog"
            element={
              <ProtectedRoute>
                <Layout>
                  <ProductCatalog />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Admin User Management */}
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute>
                <Layout>
                  <UserManagement />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminReports />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/notifications-config"
            element={
              <ProtectedRoute>
                <Layout>
                  <NotificationsConfig />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/stairs"
            element={
              <ProtectedRoute>
                <Layout>
                  <StairAdmin />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* New Universal Collection Routes */}
          <Route
            path="/admin/lighting"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminIluminacion />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/climatization"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminClimatizacion />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cleaning"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminLimpieza />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/covers"
            element={
              <ProtectedRoute>
                <Layout>
                  <UniversalCatalogManager
                    collectionName="cubiertas"
                    categoryId="cubiertas"
                    title="Cubiertas"
                  />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/accessories"
            element={
              <ProtectedRoute>
                <Layout>
                  <UniversalCatalogManager
                    collectionName="accesorios"
                    categoryId="accesorios"
                    title="Accesorios Genéricos"
                  />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/equipment"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminEquipamiento />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/equipment-extra"
            element={
              <ProtectedRoute>
                <Layout>
                  <UniversalCatalogManager
                    collectionName="equipamiento_extra"
                    categoryId="equipamiento_extra"
                    title="Equipamiento Extra"
                  />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/others"
            element={
              <ProtectedRoute>
                <Layout>
                  <UniversalCatalogManager
                    collectionName="otros"
                    categoryId="otros"
                    title="Otros Productos"
                  />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* New Admin Sections Created by Antigravity */}
          <Route
            path="/admin/playas"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminPlayas />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jacuzzis"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminJacuzzis />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/clients"
            element={
              <ProtectedRoute>
                <Layout>
                  <ClientManager />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/audit"
            element={
              <ProtectedRoute>
                <Layout>
                  <AuditLogPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Phase 4 Routes */}
          <Route
            path="/admin/pools"
            element={
              <ProtectedRoute>
                <Layout>
                  <PiscinasAdmin />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/config"
            element={
              <ProtectedRoute>
                <Layout>
                  <ConfigGeneral />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Phase 5 Route */}
          <Route
            path="/calculator"
            element={
              <ProtectedRoute>
                <Layout>
                  <CustomCalculator />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/configurador-pro"
            element={
              <ProtectedRoute>
                <Layout>
                  {/* Wrapper simple para el configurador aislado */}
                  <div className="max-w-7xl mx-auto">
                    <h1 className="text-2xl font-bold text-navy mb-6">
                      Configurador Pro 3D (Beta)
                    </h1>
                    <div className="bg-white p-6 rounded-xl shadow-lg">
                      <ConfiguradorPro
                        initialData={{}}
                        onSave={(data) => console.log('Saved from standalone:', data)}
                      />
                    </div>
                  </div>
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Phase 6 Routes */}
          <Route
            path="/admin/materials"
            element={
              <ProtectedRoute>
                <Layout>
                  <MaterialManager />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/filtration"
            element={
              <ProtectedRoute>
                <Layout>
                  <FiltrationManager />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/gallery"
            element={
              <ProtectedRoute>
                <Layout>
                  <InstallationGallery />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Phase 7 Route */}
          <Route
            path="/terrain"
            element={
              <ProtectedRoute>
                <Layout>
                  <TerrainAnalyzer />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Phase 8 Route */}
          <Route
            path="/admin/chat-training"
            element={
              <ProtectedRoute>
                <Layout>
                  <ChatTraining />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Phase 9 Route */}
          <Route
            path="/project-media"
            element={
              <ProtectedRoute>
                <Layout>
                  <ProjectMediaHub />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Phase 10 Routes */}
          <Route
            path="/quotes"
            element={
              <ProtectedRoute>
                <Layout>
                  <QuoteManager />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/resources"
            element={
              <ProtectedRoute>
                <Layout>
                  <ResourceManagerPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* Feature Routes */}
          <Route
            path="/designer"
            element={
              <ProtectedRoute>
                <Layout>
                  <PoolDesigner />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/marketing"
            element={
              <ProtectedRoute>
                <Layout>
                  <VeoStudio />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/live"
            element={
              <ProtectedRoute>
                <Layout>
                  <LiveAssistant />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/locations"
            element={
              <ProtectedRoute>
                <Layout>
                  <LocationFinder />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <Layout>
                  <ChatBot />
                </Layout>
              </ProtectedRoute>
            }
          />
          {/* Climatization Tool */}
          <Route
            path="/climatizacion"
            element={
              <ProtectedRoute>
                <Layout>
                  <ClimatizacionBuilder />
                </Layout>
              </ProtectedRoute>
            }
          />

          {/* --- RUTAS NUEVO MÓDULO PRESUPUESTOS V3 --- */}
          <Route
            path="/presupuestos"
            element={
              <ProtectedRoute>
                <Layout>
                  <PresupuestosPage />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/presupuestos"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdminAprobacion />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/test-scene"
            element={
              <ProtectedRoute>
                <Layout>
                  <SceneTest />
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
};

export default App;
