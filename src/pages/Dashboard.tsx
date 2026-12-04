import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';

// Role-based Dashboard Components
import AdminDashboard from '../components/dashboard/AdminDashboard';
import ManagerDashboard from '../components/dashboard/ManagerDashboard';
import SalesDashboard from '../components/dashboard/SalesDashboard';
import ClientDashboard from '../components/dashboard/ClientDashboard';

const Dashboard: React.FC = () => {
  const { currentUser } = useAuth();

  if (!currentUser) return null;

  const renderDashboard = () => {
    switch (currentUser.role) {
      case UserRole.ADMIN:
        return <AdminDashboard />;
      case UserRole.MANAGER:
        return <ManagerDashboard />;
      case UserRole.VENDEDOR:
        return <SalesDashboard />;
      case UserRole.CLIENTE:
        return <ClientDashboard />;
      default:
        // Fallback to Client view for unknown roles to be safe,
        // or a generic message.
        return <ClientDashboard />;
    }
  };

  return (
    <div className="animate-fadeIn">
      {/* Common Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-navy">
          Bienvenido, {currentUser.nombreMostrado || 'Usuario'}
        </h1>
        <div className="flex items-center gap-2 mt-2">
          <span className="text-sm text-gray-500">Panel de Control</span>
          <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
          <span className="text-xs font-bold bg-cyan/10 text-cyan px-2 py-0.5 rounded uppercase tracking-wide">
            {currentUser.role}
          </span>
        </div>
      </div>

      {/* Role Specific Content */}
      {renderDashboard()}
    </div>
  );
};

export default Dashboard;
