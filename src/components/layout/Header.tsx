import { LogOut, Menu, User as UserIcon } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import NotificationBell from '../notifications/NotificationBell';
import GlobalSearch from '../search/GlobalSearch';
import Logo from '../ui/Logo';

interface HeaderProps {
  toggleSidebar: () => void;
}

const Header: React.FC<HeaderProps> = ({ toggleSidebar }) => {
  const { currentUser, logout } = useAuth();

  return (
    <header className="h-16 bg-navy text-white flex items-center justify-between px-4 lg:px-8 shadow-md fixed w-full top-0 z-50 header">
      <div className="flex items-center gap-4 flex-shrink-0">
        <button onClick={toggleSidebar} className="lg:hidden p-1 hover:bg-white/10 rounded">
          <Menu size={24} />
        </button>
        <Link to="/" className="flex items-center gap-2 font-bold text-xl">
          {/* Mobile Logo */}
          <div className="w-32 md:hidden">
            <Logo className="h-8 w-auto brightness-0 invert" />
          </div>
          <div className="w-8 h-8 bg-cyan rounded-full flex items-center justify-center text-navy hidden md:flex">
            M
          </div>
          <span className="hidden md:inline">MedSunPool</span>
        </Link>
      </div>

      {/* Global Search - Center */}
      <div className="flex-1 px-4 md:px-12 flex justify-center">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-4 flex-shrink-0">
        {/* Notifications */}
        <NotificationBell />

        <div className="hidden md:flex flex-col items-end">
          <span className="text-sm font-medium">
            {currentUser?.nombreMostrado || currentUser?.email}
          </span>
          <span className="text-xs text-cyan bg-navy/50 px-2 py-0.5 rounded-full border border-cyan/30">
            {currentUser?.role}
          </span>
        </div>

        <div className="flex gap-2">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center overflow-hidden border border-white/20">
            {currentUser?.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <UserIcon size={20} />
            )}
          </div>
          <button
            onClick={logout}
            className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full transition-colors"
            title="Cerrar Sesión"
          >
            <LogOut size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
