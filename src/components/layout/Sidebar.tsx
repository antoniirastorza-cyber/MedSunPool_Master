import {
  BarChart3,
  BookOpen,
  Bot,
  Calculator,
  CheckSquare,
  Droplets,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Layout,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  Mic,
  Moon,
  Mountain,
  MousePointer2,
  Package,
  Palette,
  Settings,
  ShieldCheck,
  Sun,
  Thermometer,
  Umbrella,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types';
import Logo from '../ui/Logo';

interface SidebarProps {
  isOpen: boolean;
  closeSidebar: () => void;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  allowedRoles: UserRole[];
}

interface NavSection {
  title: string;
  items: NavItem[];
  roleRequired?: UserRole; // If set, the whole section is hidden for others
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, closeSidebar }) => {
  const { currentUser } = useAuth();

  const navSections: NavSection[] = [
    {
      title: 'PRESUPUESTOS',
      items: [
        {
          label: 'Dashboard',
          path: '/',
          icon: <LayoutDashboard size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
        },
        // --- NUEVO MÓDULO V3 ---
        {
          label: 'Presupuestos',
          path: '/presupuestos',
          icon: <FileText size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        // --- MÓDULO ANTIGUO ---
        {
          label: 'Presupuestos (Legacy)',
          path: '/quotes',
          icon: <FileText size={20} />, // Podrías cambiar el icono si quieres diferenciarlo más
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER],
        },

        {
          label: 'Catálogo Productos',
          path: '/catalog',
          icon: <Package size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        {
          label: 'Clientes',
          path: '/clients',
          icon: <Users size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
      ],
    },
    {
      title: 'ADMINISTRACIÓN',
      roleRequired: UserRole.ADMIN,
      items: [
        {
          label: 'Auditoría & Logs',
          path: '/admin/audit',
          icon: <ShieldCheck size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Reportes y KPIs',
          path: '/admin/reports',
          icon: <BarChart3 size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER],
        },
        // --- SHORTCUT CONFIGURADOR ---
        {
          label: 'Configurador 3D (Beta)',
          path: '/configurador-pro',
          icon: <MousePointer2 size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        // --- NUEVO ADMIN LINK ---
        {
          label: 'Aprobación Presupuestos',
          path: '/admin/presupuestos',
          icon: <CheckSquare size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Configuración General',
          path: '/admin/config',
          icon: <Settings size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Usuarios y Roles',
          path: '/admin/users',
          icon: <UserCheck size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        // --- SECCIONES ESPECÍFICAS DE CATÁLOGO ---
        {
          label: 'Escaleras',
          path: '/admin/stairs',
          icon: <Layers size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Piscinas Estándar',
          path: '/admin/pools',
          icon: <Layout size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Materiales y Acabados',
          path: '/admin/materials',
          icon: <Layers size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Filtración',
          path: '/admin/filtration',
          icon: <Droplets size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Iluminación',
          path: '/admin/lighting',
          icon: <Sun size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Climatización',
          path: '/admin/climatization',
          icon: <Thermometer size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Cubiertas',
          path: '/admin/covers',
          icon: <Umbrella size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Limpieza y Robots',
          path: '/admin/cleaning',
          icon: <Bot size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Playas y Zonas',
          path: '/admin/playas',
          icon: <Umbrella size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Jacuzzis y Spa',
          path: '/admin/jacuzzis',
          icon: <Droplets size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Equipamiento Extra',
          path: '/admin/equipment-extra',
          icon: <Package size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Otros Accesorios',
          path: '/admin/accessories',
          icon: <Moon size={20} />, // Icon placeholder
          allowedRoles: [UserRole.ADMIN],
        },

        {
          label: 'Recursos y Manuales',
          path: '/resources',
          icon: <BookOpen size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
        {
          label: 'Entrenar Chatbot',
          path: '/admin/chat-training',
          icon: <Bot size={20} />,
          allowedRoles: [UserRole.ADMIN],
        },
      ],
    },
    {
      title: 'HERRAMIENTAS IA',
      items: [
        {
          label: 'Calculadora Pro',
          path: '/calculator',
          icon: <Calculator size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        {
          label: 'Climatizador',
          path: '/climatizacion',
          icon: <Thermometer size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        {
          label: 'Hub Multimedia',
          path: '/project-media',
          icon: <Film size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        {
          label: 'Análisis Terreno',
          path: '/terrain',
          icon: <Mountain size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        {
          label: 'Diseñador Visual',
          path: '/designer',
          icon: <Palette size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
        },
        {
          label: 'Marketing Studio',
          path: '/marketing',
          icon: <Video size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        {
          label: 'Asistente Chat',
          path: '/chat',
          icon: <MessageCircle size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
        },
        {
          label: 'Live Agente',
          path: '/live',
          icon: <Mic size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
        },
        {
          label: 'Ubicación y Mapas',
          path: '/locations',
          icon: <MapPin size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
        },
        {
          label: 'Galería Obras',
          path: '/gallery',
          icon: <ImageIcon size={20} />,
          allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
        },
      ],
    },
  ];

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={closeSidebar} />
      )}

      {/* Sidebar Container */}
      <aside
        className={`
        fixed top-0 left-0 z-50 h-screen w-64 bg-white shadow-xl transition-transform duration-300 ease-in-out sidebar flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:shadow-none lg:border-r lg:border-gray-200
      `}
      >
        {/* Logo Area */}
        <div className="logo-container relative flex justify-center py-6 border-b border-gray-100 flex-shrink-0">
          <Logo className="w-40 h-auto" />
          <button
            onClick={closeSidebar}
            className="lg:hidden absolute top-4 right-4 text-gray-500 hover:text-navy"
          >
            <X size={24} />
          </button>
        </div>

        {/* Navigation Area */}
        <nav className="flex-1 overflow-y-auto py-4">
          {navSections.map((section, index) => {
            // Check Section Level Role
            if (section.roleRequired && currentUser?.role !== section.roleRequired) {
              return null;
            }

            // Check if any item in section is allowed, otherwise hide section
            const hasAllowedItems = section.items.some(
              item => currentUser && item.allowedRoles.includes(currentUser.role)
            );
            if (!hasAllowedItems) return null;

            return (
              <div key={index} className="mb-6">
                {/* Section Header */}
                <div className="px-6 mb-2 mt-2">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {section.title}
                  </h3>
                </div>

                {/* Items */}
                <ul className="space-y-0.5 px-3">
                  {section.items.map(item => {
                    if (!currentUser || !item.allowedRoles.includes(currentUser.role)) return null;

                    return (
                      <li key={item.path}>
                        <NavLink
                          to={item.path}
                          onClick={() => {
                            if (window.innerWidth < 1024) closeSidebar();
                          }}
                          className={({ isActive }) => `
                                       flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors duration-200 text-sm font-medium
                                       ${
                                         isActive
                                           ? 'bg-cyan/10 text-navy text-cyan'
                                           : 'text-gray-600 hover:bg-gray-50 hover:text-navy'
                                       }
                                     `}
                        >
                          {({ isActive }) => (
                            <>
                              <span className={isActive ? 'text-cyan' : 'text-gray-400'}>
                                {item.icon}
                              </span>
                              <span>{item.label}</span>
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>

                {/* Divider (except last visible section) */}
                {index < navSections.length - 1 && (
                  <div className="h-px bg-gray-100 my-4 mx-6 opacity-50"></div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 flex-shrink-0">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-navy text-white flex items-center justify-center font-bold text-xs">
              {currentUser?.nombreMostrado?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-navy truncate">{currentUser?.nombreMostrado}</p>
              <p className="text-xs text-gray-500 truncate">{currentUser?.role}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
