import React from 'react';
import { LinkItem } from '../../types';
import { GripVertical, Edit2, Trash2, ExternalLink } from 'lucide-react';

interface LinkCardProps {
  link: LinkItem;
  onEdit: (link: LinkItem) => void;
  onDelete: (id: string) => void;
  onToggleActive: (link: LinkItem) => void;
}

export const LinkCard: React.FC<LinkCardProps> = ({ link, onEdit, onDelete, onToggleActive }) => {
  return (
    <div className="flex items-center justify-between p-4 bg-[#18181b] border border-zinc-800 rounded-2xl shadow-lg hover:border-zinc-700 transition">
      <div className="flex items-center gap-4">
        <button className="text-zinc-600 hover:text-zinc-400 cursor-grab active:cursor-grabbing">
          <GripVertical className="w-5 h-5" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-zinc-100">{link.title}</h3>
            <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${link.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}>
              {link.is_active ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          <a href={link.url} target="_blank" rel="noreferrer" className="text-xs text-zinc-400 hover:text-emerald-400 flex items-center gap-1 mt-1 transition">
            {link.url} <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right mr-4">
          <span className="text-xs text-zinc-500 block">Cliques</span>
          <span className="text-sm font-bold text-zinc-200">{link.clicks_count || 0}</span>
        </div>
        <button
          onClick={() => onToggleActive(link)}
          className={`w-10 h-6 rounded-full transition relative ${link.is_active ? 'bg-emerald-500' : 'bg-zinc-700'}`}
        >
          <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition ${link.is_active ? 'right-1' : 'left-1'}`} />
        </button>
        <button
          onClick={() => onEdit(link)}
          className="p-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-zinc-300 transition"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(link.id)}
          className="p-2 bg-red-500/10 hover:bg-red-500/20 rounded-xl text-red-400 transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};