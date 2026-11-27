import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export const PublicNavbar: React.FC = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#09090b]/80 backdrop-blur-md border-b border-zinc-800/80">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xl">
            B
          </div>
          <span className="font-bold text-lg text-zinc-100">BioSphere</span>
        </Link>

        <div className="flex items-center gap-4">
          {/* Removido o botão de admin da vitrine pública para cumprir o contrato de produto */}
        </div>
      </div>
    </header>
  );
};
