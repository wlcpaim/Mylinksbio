import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import { supabase } from '../lib/supabase';
import { Profile, LinkItem } from '../types';
import { getProfileByUserId } from '../services/profiles';
import { getLinks, createLink, updateLink, deleteLink } from '../services/links';
import { Plus, Link as LinkIcon, Trash2, Edit3, Eye, EyeOff, GripVertical, ExternalLink } from 'lucide-react';
import { Toast } from '../components/Toast';

export const AdminLinks: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState('link');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const userProfile = await getProfileByUserId(session.user.id);
        if (userProfile) {
          setProfile(userProfile);
          const userLinks = await getLinks(userProfile.id);
          setLinks(userLinks);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle('');
    setUrl('');
    setIcon('link');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (link: LinkItem) => {
    setEditingId(link.id);
    setTitle(link.title);
    setUrl(link.url);
    setIcon(link.icon || 'link');
    setIsActive(link.is_active);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      if (editingId) {
        await updateLink(editingId, { title, url, icon, is_active: isActive });
        setToastMessage('Link atualizado com sucesso!');
      } else {
        await createLink({
          profile_id: profile.id,
          title,
          url,
          icon,
          is_active: isActive,
          position: links.length + 1
        });
        setToastMessage('Link criado com sucesso!');
      }

      setIsModalOpen(false);
      const updatedLinks = await getLinks(profile.id);
      setLinks(updatedLinks);
    } catch (err) {
      console.error(err);
      setToastMessage('Erro ao salvar link.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este link?')) return;
    try {
      await deleteLink(id);
      setLinks(links.filter(l => l.id !== id));
      setToastMessage('Link removido.');
    } catch (err) {
      console.error(err);
      setToastMessage('Erro ao remover link.');
    }
  };

  const toggleActive = async (link: LinkItem) => {
    try {
      await updateLink(link.id, { is_active: !link.is_active });
      setLinks(links.map(l => l.id === link.id ? { ...l, is_active: !l.is_active } : l));
      setToastMessage('Status atualizado.');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-zinc-800 rounded"></div>
          <div className="h-64 bg-zinc-800/50 rounded-2xl"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">Gerenciar Links</h1>
            <p className="text-zinc-400 text-sm mt-1">Adicione, edite ou reorganize os links da sua página pública.</p>
          </div>
          <button
            onClick={handleOpenCreate}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Novo Link
          </button>
        </div>

        {/* Links List */}
        <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
          {links.length > 0 ? (
            <div className="space-y-3">
              {links.map((link) => (
                <div
                  key={link.id}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                    link.is_active 
                      ? 'bg-zinc-950/80 border-zinc-800/80 text-zinc-100' 
                      : 'bg-zinc-950/30 border-zinc-900 text-zinc-500 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3 truncate">
                    <GripVertical className="w-4 h-4 text-zinc-600 cursor-grab flex-shrink-0" />
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm truncate">{link.title}</span>
                        <span className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                          {link.clicks_count || 0} cliques
                        </span>
                      </div>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-zinc-500 hover:text-emerald-400 flex items-center gap-1 mt-0.5 truncate"
                      >
                        {link.url} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleActive(link)}
                      className={`p-2 rounded-lg transition-colors ${
                        link.is_active ? 'text-emerald-400 hover:bg-emerald-500/10' : 'text-zinc-500 hover:bg-zinc-800'
                      }`}
                      title={link.is_active ? 'Desativar link' : 'Ativar link'}
                    >
                      {link.is_active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>

                    <button
                      onClick={() => handleOpenEdit(link)}
                      className="p-2 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
                      title="Editar link"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDelete(link.id)}
                      className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Excluir link"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <LinkIcon className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <p className="text-zinc-400 font-medium">Nenhum link cadastrado ainda.</p>
              <p className="text-zinc-600 text-xs mt-1">Clique em "Novo Link" para começar.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-6 shadow-2xl">
            <h2 className="text-lg font-bold text-zinc-100">
              {editingId ? 'Editar Link' : 'Criar Novo Link'}
            </h2>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Título do Link</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Meu Canal no YouTube"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">URL de Destino</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="exemplo.com/seulink"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded bg-zinc-950 border-zinc-800 text-emerald-500 focus:ring-0"
                />
                <label htmlFor="isActive" className="text-sm text-zinc-300">
                  Link Ativo (visível publicamente)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-sm font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};