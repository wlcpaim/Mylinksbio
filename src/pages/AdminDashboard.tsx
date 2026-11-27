import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import { supabase } from '../lib/supabase';
import { Profile, LinkItem, AnalyticsSummary } from '../types';
import { getProfileByUserId } from '../services/profiles';
import { getLinks } from '../services/links';
import { getAnalyticsSummary } from '../services/analytics';
import { BarChart3, Link as LinkIcon, Eye, Users, ArrowUpRight, Sparkles, Copy, Check } from 'lucide-react';
import { Toast } from '../components/Toast';

export const AdminDashboard: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        
        const userProfile = await getProfileByUserId(session.user.id);
        if (userProfile) {
          setProfile(userProfile);
          const userLinks = await getLinks(userProfile.id);
          setLinks(userLinks);
          
          const summary = await getAnalyticsSummary(userProfile.id);
          setAnalytics(summary);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const publicUrl = profile ? `${window.location.origin}/u/${profile.username}` : '';

  const copyLink = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setToastMessage('Link público copiado para a área de transferência!');
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="space-y-6 animate-pulse">
          <div className="h-8 w-48 bg-zinc-800 rounded-lg"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-32 bg-zinc-800/50 rounded-xl"></div>
            <div className="h-32 bg-zinc-800/50 rounded-xl"></div>
            <div className="h-32 bg-zinc-800/50 rounded-xl"></div>
          </div>
          <div className="h-64 bg-zinc-800/50 rounded-xl"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}
      
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-zinc-900 to-zinc-900/80 p-6 rounded-2xl border border-zinc-800">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-sm font-medium mb-1">
              <Sparkles className="w-4 h-4" /> BioSphere Smart Hub
            </div>
            <h1 className="text-2xl font-bold text-zinc-100">Olá, {profile?.full_name || profile?.username || 'Criador'}!</h1>
            <p className="text-zinc-400 text-sm mt-1">Aqui está um resumo do seu desempenho e links ativos.</p>
          </div>
          
          {profile && (
            <div className="flex items-center gap-3 bg-zinc-950 p-2 rounded-xl border border-zinc-800/80">
              <span className="text-xs text-zinc-400 px-2 truncate max-w-[200px]">{publicUrl}</span>
              <button
                onClick={copyLink}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-medium transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
              <a
                href={`/u/${profile.username}`}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg transition-colors"
                title="Ver página pública"
              >
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-400">Total de Cliques</span>
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <BarChart3 className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-zinc-100">{analytics?.totalClicks || 0}</span>
              <span className="text-xs text-emerald-400 font-medium">Cliques acumulados</span>
            </div>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-400">Links Ativos</span>
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <LinkIcon className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-zinc-100">
                {links.filter(l => l.is_active).length}
              </span>
              <span className="text-xs text-zinc-400">de {links.length} cadastrados</span>
            </div>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-400">Status do Perfil</span>
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Ativo & Público
              </span>
            </div>
          </div>
        </div>

        {/* Recent Performance & Top Links */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-zinc-100 mb-4">Links Mais Clicados</h2>
            {analytics?.topLinks && analytics.topLinks.length > 0 ? (
              <div className="space-y-3">
                {analytics.topLinks.slice(0, 5).map((link, idx) => (
                  <div key={link.id} className="flex items-center justify-between p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/50">
                    <div className="flex items-center gap-3 truncate">
                      <span className="text-xs font-bold text-zinc-500 w-4">#{idx + 1}</span>
                      <div className="truncate">
                        <p className="text-sm font-medium text-zinc-200 truncate">{link.title}</p>
                        <p className="text-xs text-zinc-500 truncate">{link.url}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
                      {link.clicks_count} cliques
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-zinc-500">
                <p>Nenhum clique registrado ainda.</p>
                <p className="text-xs mt-1">Compartilhe seu link para começar a receber visitas.</p>
              </div>
            )}
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-zinc-100 mb-4">Atividade Recente (Últimos Dias)</h2>
            {analytics?.clicksByDay && analytics.clicksByDay.length > 0 ? (
              <div className="space-y-3">
                {analytics.clicksByDay.map((item) => (
                  <div key={item.date} className="flex items-center justify-between p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/50">
                    <span className="text-sm text-zinc-300">{item.date}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 bg-zinc-800 h-2 rounded-full overflow-hidden">
                        <div 
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${Math.min(100, (item.count / Math.max(1, ...analytics.clicksByDay.map(d => d.count))) * 100)}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-semibold text-zinc-200 w-8 text-right">{item.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-zinc-500">
                <p>Sem dados diários disponíveis.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
