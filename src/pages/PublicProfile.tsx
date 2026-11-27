import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getProfileByUsername } from '../services/profiles';
import { getLinks, trackClick } from '../services/links';
import { Profile, LinkItem } from '../types';
import { ExternalLink, Sparkles } from 'lucide-react';

export const PublicProfile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (username) loadData(username);
  }, [username]);

  async function loadData(uname: string) {
    setLoading(true);
    const prof = await getProfileByUsername(uname);
    if (prof) {
      setProfile(prof);
      const fetchedLinks = await getLinks(prof.id);
      setLinks(fetchedLinks.filter(l => l.is_active));
    }
    setLoading(false);
  }

  const handleLinkClick = async (link: LinkItem) => {
    await trackClick(link.id);
    window.open(link.url, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-6 text-center text-zinc-100">
        <h1 className="text-3xl font-bold mb-2">Perfil não encontrado</h1>
        <p className="text-zinc-400 mb-6">O usuário @{username} não existe ou foi desativado.</p>
        <a href="/" className="px-6 py-3 bg-emerald-500 text-white font-semibold rounded-xl">Voltar para o Início</a>
      </div>
    );
  }

  const theme = profile.theme_config || {
    background: '#09090b',
    buttonColor: '#10b981',
    textColor: '#f4f4f5',
    layout: 'buttons'
  };

  return (
    <div className="min-h-screen py-16 px-4 flex flex-col items-center justify-between" style={{ backgroundColor: theme.background || '#09090b', color: theme.textColor || '#f4f4f5' }}>
      <div className="w-full max-w-md mx-auto flex flex-col items-center">
        <img
          src={profile.avatar_url}
          alt={profile.full_name}
          className="w-28 h-28 rounded-full object-cover border-4 border-emerald-500 shadow-2xl mb-4"
        />
        <h1 className="text-2xl font-bold text-center mb-1">{profile.full_name}</h1>
        <span className="text-sm opacity-80 mb-4">@{profile.username}</span>
        <p className="text-center text-sm opacity-90 mb-8 max-w-sm leading-relaxed">{profile.bio}</p>

        <div className="w-full space-y-4">
          {links.length === 0 ? (
            <p className="text-center text-sm opacity-60 py-8">Nenhum link cadastrado ainda.</p>
          ) : (
            links.map((link) => (
              <button
                key={link.id}
                onClick={() => handleLinkClick(link)}
                className="w-full p-4 rounded-2xl font-semibold shadow-xl hover:scale-[1.02] active:scale-[0.98] transition flex items-center justify-between group border border-white/10"
                style={{ backgroundColor: theme.buttonColor || '#10b981', color: '#ffffff' }}
              >
                <span className="truncate">{link.title}</span>
                <ExternalLink className="w-5 h-5 opacity-80 group-hover:opacity-100 shrink-0 ml-2" />
              </button>
            ))
          )}
        </div>
      </div>

      <footer className="mt-16 text-center text-xs opacity-60 flex items-center gap-1">
        Powered by <Sparkles className="w-3 h-3 text-emerald-400" /> <a href="/" className="font-bold hover:underline">BioSphere</a>
      </footer>
    </div>
  );
};