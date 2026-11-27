import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Link2, Palette, BarChart3, LogOut, Compass } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export const Sidebar: React.FC = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/admin/links', icon: Link2, label: 'Gerenciar Links' },
    { to: '/admin/profile', icon: Palette, label: 'Editor Visual' },
    { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' }
  ];

  return (
    <aside className="w-64 bg-[#18181b] border-r border-zinc-800 flex flex-col shrink-0 min-h-screen">
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xl">
            B
          </div>
          <div>
            <h1 className="font-bold text-zinc-100">BioSphere</h1>
            <span className="text-xs text-zinc-400">Painel Administrativo</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition ${
                  isActive
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-zinc-800 space-y-2">
        <NavLink
          to="/"
          target="_blank"
          className="flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 transition"
        >
          <Compass className="w-5 h-5" /> Ver Vitrine
        </NavLink>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition"
        >
          <LogOut className="w-5 h-5" /> Sair da Conta
        </button>
      </div>
    </aside>
  );
};