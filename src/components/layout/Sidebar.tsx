import {
  BarChart3,
  BookOpen,
  Bot,
  Calculator,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Droplets,
  FileText,
  FlaskConical,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  Layout,
  LayoutDashboard,
  Moon,
  Mountain,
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
  Wrench,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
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
  matchPaths?: string[];
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  allowedRoles: UserRole[];
  items: NavItem[];
}

interface NavSection {
  title: string;
  roleRequired?: UserRole;
  entries: Array<{ kind: 'item'; item: NavItem } | { kind: 'group'; group: NavGroup }>;
}

const CATALOG_ROUTE_PATHS = [
  '/admin/stairs',
  '/admin/pools',
  '/admin/materials',
  '/admin/filtration',
  '/admin/lighting',
  '/admin/climatization',
  '/admin/covers',
  '/admin/cleaning',
  '/admin/playas',
  '/admin/jacuzzis',
  '/admin/equipment',
  '/admin/equipment-extra',
  '/admin/accessories',
  '/resources',
];

const AI_LAB_ROUTE_PATHS = ['/designer', '/marketing'];

const Sidebar: React.FC<SidebarProps> = ({ isOpen, closeSidebar }) => {
  const { currentUser } = useAuth();
  const location = useLocation();
  const currentFullPath = `${location.pathname}${location.search}`;

  const isCatalogRouteActive = CATALOG_ROUTE_PATHS.some(prefix =>
    location.pathname.startsWith(prefix)
  );
  const isAiLabRouteActive = AI_LAB_ROUTE_PATHS.some(prefix =>
    location.pathname.startsWith(prefix)
  );

  // Cerrados por defecto; Catálogos y Precios se abre automáticamente al navegar a alguna de sus rutas
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    lab_ia: isAiLabRouteActive,
    catalogos_precios: isCatalogRouteActive,
  });

  useEffect(() => {
    if (isCatalogRouteActive) {
      setOpenGroups(prev => (prev.catalogos_precios ? prev : { ...prev, catalogos_precios: true }));
    }
  }, [isCatalogRouteActive]);

  useEffect(() => {
    if (isAiLabRouteActive) {
      setOpenGroups(prev => (prev.lab_ia ? prev : { ...prev, lab_ia: true }));
    }
  }, [isAiLabRouteActive]);

  const toggleGroup = (id: string) => {
    setOpenGroups(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const navSections: NavSection[] = [
    {
      title: 'COMERCIAL Y PRESUPUESTOS',
      entries: [
        {
          kind: 'item',
          item: {
            label: 'Dashboard',
            path: '/',
            icon: <LayoutDashboard size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Presupuestos',
            path: '/presupuestos',
            icon: <FileText size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Calculadora Rápida',
            path: '/calculator',
            icon: <Calculator size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Gestión de Presupuestos',
            path: '/admin/presupuestos',
            icon: <CheckSquare size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Catálogo Productos',
            path: '/catalog',
            icon: <Package size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Galería Obras',
            path: '/gallery',
            icon: <ImageIcon size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Clientes',
            path: '/clients',
            icon: <Users size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
          },
        },
      ],
    },
    {
      title: 'HERRAMIENTAS IA',
      entries: [
        {
          kind: 'item',
          item: {
            label: 'Análisis de Terreno',
            path: '/terrain',
            icon: <Mountain size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
          },
        },
        {
          kind: 'group',
          group: {
            id: 'lab_ia',
            label: 'Laboratorio IA',
            icon: <FlaskConical size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR, UserRole.CLIENTE],
            items: [
              {
                label: 'Diseñador Visual',
                path: '/designer',
                icon: <Palette size={18} />,
                allowedRoles: [
                  UserRole.ADMIN,
                  UserRole.MANAGER,
                  UserRole.VENDEDOR,
                  UserRole.CLIENTE,
                ],
              },
              {
                label: 'Marketing Studio',
                path: '/marketing',
                icon: <Video size={18} />,
                allowedRoles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.VENDEDOR],
              },
            ],
          },
        },
      ],
    },
    {
      title: 'ADMINISTRACIÓN',
      roleRequired: UserRole.ADMIN,
      entries: [
        {
          kind: 'group',
          group: {
            id: 'catalogos_precios',
            label: 'Catálogos y Precios',
            icon: <FolderKanban size={20} />,
            allowedRoles: [UserRole.ADMIN],
            items: [
              {
                label: 'Escaleras',
                path: '/admin/stairs',
                icon: <Layers size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Piscinas Estándar',
                path: '/admin/pools',
                icon: <Layout size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Materiales y Acabados',
                path: '/admin/materials',
                icon: <Layers size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Filtración',
                path: '/admin/filtration',
                icon: <Droplets size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Iluminación',
                path: '/admin/lighting',
                icon: <Sun size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Climatización',
                path: '/admin/climatization',
                icon: <Thermometer size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Cubiertas',
                path: '/admin/covers',
                icon: <Umbrella size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Limpieza y Robots',
                path: '/admin/cleaning',
                icon: <Bot size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Playas y Zonas',
                path: '/admin/playas',
                icon: <Umbrella size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Jacuzzis y Spa',
                path: '/admin/jacuzzis',
                icon: <Droplets size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Equipamiento Básico',
                path: '/admin/equipment?tab=basico',
                matchPaths: ['/admin/equipment'],
                icon: <Wrench size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Equipamiento Extra',
                path: '/admin/equipment-extra',
                icon: <Package size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Otros Accesorios',
                path: '/admin/accessories',
                icon: <Moon size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
              {
                label: 'Recursos y Manuales',
                path: '/resources',
                icon: <BookOpen size={18} />,
                allowedRoles: [UserRole.ADMIN],
              },
            ],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Reportes y KPIs',
            path: '/admin/reports',
            icon: <BarChart3 size={20} />,
            allowedRoles: [UserRole.ADMIN, UserRole.MANAGER],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Auditoría & Logs',
            path: '/admin/audit',
            icon: <ShieldCheck size={20} />,
            allowedRoles: [UserRole.ADMIN],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Configuración General',
            path: '/admin/config',
            icon: <Settings size={20} />,
            allowedRoles: [UserRole.ADMIN],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Usuarios y Roles',
            path: '/admin/users',
            icon: <UserCheck size={20} />,
            allowedRoles: [UserRole.ADMIN],
          },
        },
        {
          kind: 'item',
          item: {
            label: 'Entrenar Chatbot',
            path: '/admin/chat-training',
            icon: <Bot size={20} />,
            allowedRoles: [UserRole.ADMIN],
          },
        },
      ],
    },
  ];

  const handleLinkClick = () => {
    if (window.innerWidth < 1024) closeSidebar();
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={closeSidebar} />
      )}

      <aside
        className={`
        fixed top-0 left-0 z-50 h-screen w-64 bg-white shadow-xl transition-transform duration-300 ease-in-out sidebar flex flex-col
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:shadow-none lg:border-r lg:border-gray-200
      `}
      >
        <div className="logo-container relative flex justify-center py-6 border-b border-gray-100 flex-shrink-0">
          <Logo className="w-40 h-auto" />
          <button
            onClick={closeSidebar}
            className="lg:hidden absolute top-4 right-4 text-gray-500 hover:text-navy"
          >
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          {navSections.map((section, index) => {
            if (section.roleRequired && currentUser?.role !== section.roleRequired) {
              return null;
            }

            const visibleEntries = section.entries.filter(entry => {
              if (!currentUser) return false;
              if (entry.kind === 'item') {
                return entry.item.allowedRoles.includes(currentUser.role);
              }
              return (
                entry.group.allowedRoles.includes(currentUser.role) &&
                entry.group.items.some(sub => sub.allowedRoles.includes(currentUser.role))
              );
            });

            if (visibleEntries.length === 0) return null;

            return (
              <div key={section.title} className="mb-6">
                <div className="px-6 mb-2 mt-2">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {section.title}
                  </h3>
                </div>

                <ul className="space-y-0.5 px-3">
                  {visibleEntries.map(entry => {
                    if (!currentUser) return null;

                    if (entry.kind === 'item') {
                      const { item } = entry;
                      return (
                        <li key={item.path}>
                          <NavLink
                            to={item.path}
                            onClick={handleLinkClick}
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
                    }

                    const { group } = entry;
                    const allowedSubs = group.items.filter(sub =>
                      sub.allowedRoles.includes(currentUser.role)
                    );
                    const isOpenGroup = Boolean(openGroups[group.id]);
                    const hasActiveSub = allowedSubs.some(
                      sub =>
                        currentFullPath === sub.path ||
                        location.pathname === sub.path ||
                        Boolean(sub.matchPaths?.includes(location.pathname))
                    );

                    return (
                      <li key={group.id} className="space-y-0.5">
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.id)}
                          aria-expanded={isOpenGroup}
                          className={`
                            w-full flex items-center justify-between px-4 py-2.5 rounded-lg transition-colors duration-200 text-sm font-medium
                            ${
                              hasActiveSub
                                ? 'bg-cyan/10 text-navy font-semibold'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-navy'
                            }
                          `}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className={hasActiveSub ? 'text-cyan' : 'text-gray-400'}>
                              {group.icon}
                            </span>
                            <span className="truncate">{group.label}</span>
                          </span>
                          <span className="text-gray-400 shrink-0">
                            {isOpenGroup ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </span>
                        </button>

                        {isOpenGroup && (
                          <ul className="pl-5 pr-1 py-1 space-y-0.5 border-l border-gray-100 ml-5">
                            {allowedSubs.map(sub => {
                              const customActive = Boolean(
                                sub.matchPaths?.includes(location.pathname)
                              );
                              return (
                                <li key={sub.path}>
                                  <NavLink
                                    to={sub.path}
                                    onClick={handleLinkClick}
                                    className={({ isActive }) => {
                                      const active = isActive || customActive;
                                      return `
                                        flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors duration-150 text-xs font-medium
                                        ${
                                          active
                                            ? 'bg-cyan/10 text-cyan font-semibold'
                                            : 'text-gray-600 hover:bg-gray-50 hover:text-navy'
                                        }
                                      `;
                                    }}
                                  >
                                    {({ isActive }) => {
                                      const active = isActive || customActive;
                                      return (
                                        <>
                                          <span className={active ? 'text-cyan' : 'text-gray-400'}>
                                            {sub.icon}
                                          </span>
                                          <span className="truncate">{sub.label}</span>
                                        </>
                                      );
                                    }}
                                  </NavLink>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {index < navSections.length - 1 && (
                  <div className="h-px bg-gray-100 my-4 mx-6 opacity-50"></div>
                )}
              </div>
            );
          })}
        </nav>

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
