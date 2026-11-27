import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import { supabase } from '../lib/supabase';
import { Profile, ThemeConfig } from '../types';
import { getProfileByUserId, updateProfile } from '../services/profiles';
import { getLinks } from '../services/links';
import { LinkItem } from '../types';
import { Sparkles, Save, User, Layout as LayoutIcon, Palette, Smartphone } from 'lucide-react';
import { Toast } from '../components/Toast';

export const AdminProfile: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>({
    background: '#09090b',
    buttonColor: '#10b981',
    textColor: '#f4f4f5',
    fontStyle: 'Inter',
    layout: 'buttons'
  });

  useEffect(() => {
    async function load() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const userProfile = await getProfileByUserId(session.user.id);
        if (userProfile) {
          setProfile(userProfile);
          setUsername(userProfile.username || '');
          setFullName(userProfile.full_name || '');
          setBio(userProfile.bio || '');
          setAvatarUrl(userProfile.avatar_url || '');
          if (userProfile.theme_config) {
            setThemeConfig(userProfile.theme_config);
          }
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      await updateProfile(profile.user_id, {
        username,
        full_name: fullName,
        bio,
        avatar_url: avatarUrl,
        theme_config: themeConfig
      });
      setToastMessage('Perfil atualizado com sucesso!');
    } catch (err) {
      console.error(err);
      setToastMessage('Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-zinc-800 rounded"></div>
          <div className="h-96 bg-zinc-800/50 rounded-2xl"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}

      <div className="flex flex-col md:flex-row gap-8">
        {/* Form Column */}
        <div className="flex-1 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-zinc-100">Editar Perfil & Visual</h1>
              <p className="text-zinc-400 text-sm mt-1">Personalize suas informações e o design da sua página pública.</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-6 bg-zinc-900/60 border border-zinc-800/80 p-6 rounded-2xl">
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-zinc-200 flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-400" /> Informações Básicas
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Nome de Usuário (@)</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Nome Completo</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">URL do Avatar</label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://exemplo.com/foto.jpg"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                  placeholder="Escreva algo sobre você..."
                />
              </div>
            </div>

            <hr className="border-zinc-800" />

            <div className="space-y-4">
              <h2 className="text-base font-semibold text-zinc-200 flex items-center gap-2">
                <Palette className="w-4 h-4 text-emerald-400" /> Estilo & Tema
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Cor de Fundo</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={themeConfig.background}
                      onChange={(e) => setThemeConfig({ ...themeConfig, background: e.target.value })}
                      className="w-10 h-10 rounded-lg bg-zinc-950 border border-zinc-800 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={themeConfig.background}
                      onChange={(e) => setThemeConfig({ ...themeConfig, background: e.target.value })}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Cor do Botão</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={themeConfig.buttonColor}
                      onChange={(e) => setThemeConfig({ ...themeConfig, buttonColor: e.target.value })}
                      className="w-10 h-10 rounded-lg bg-zinc-950 border border-zinc-800 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={themeConfig.buttonColor}
                      onChange={(e) => setThemeConfig({ ...themeConfig, buttonColor: e.target.value })}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Layout dos Links</label>
                  <select
                    value={themeConfig.layout}
                    onChange={(e) => setThemeConfig({ ...themeConfig, layout: e.target.value as any })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="buttons">Botões Padrão</option>
                    <option value="carousel">Carrossel / Compacto</option>
                    <option value="minimal">Minimalista</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-medium text-sm transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </form>
        </div>

        {/* Live Preview Column */}
        <div className="w-full lg:w-[360px] flex flex-col items-center">
          <div className="sticky top-6 w-full">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-400 mb-2">
              <Smartphone className="w-4 h-4 text-emerald-400" /> Preview em Tempo Real
            </div>

            <div 
              className="w-full rounded-[40px] border-4 border-zinc-800 p-4 shadow-2xl relative overflow-hidden flex flex-col items-center min-h-[580px]"
              style={{ backgroundColor: themeConfig.background, color: themeConfig.textColor }}
            >
              <div className="w-24 h-5 bg-zinc-800 rounded-full mb-6"></div>
              
              <div className="w-20 h-20 rounded-full bg-zinc-800 overflow-hidden mb-3 border-2 border-zinc-700 flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-zinc-500" />
                )}
              </div>

              <h3 className="font-bold text-base text-center truncate max-w-[260px]">{fullName || '@' + username}</h3>
              <p className="text-xs opacity-80 text-center mt-1 px-4 line-clamp-2 max-w-[280px]">{bio || 'Sua bio aparecerá aqui...'}</p>

              <div className="w-full mt-6 space-y-3 px-2">
                {links.filter(l => l.is_active).map(link => (
                  <div
                    key={link.id}
                    className="w-full py-3 px-4 rounded-xl text-center text-xs font-medium truncate shadow-sm transition-transform active:scale-95"
                    style={{ backgroundColor: themeConfig.buttonColor, color: '#ffffff' }}
                  >
                    {link.title}
                  </div>
                ))}
                {links.filter(l => l.is_active).length === 0 && (
                  <div className="text-center py-6 text-xs opacity-50">
                    Nenhum link ativo
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
