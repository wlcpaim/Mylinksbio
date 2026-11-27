import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import { supabase } from '../lib/supabase';
import { Profile, AnalyticsSummary } from '../types';
import { getProfileByUserId } from '../services/profiles';
import { getAnalyticsSummary } from '../services/analytics';
import { BarChart3, TrendingUp, Users, Globe, Shield } from 'lucide-react';

export const AdminAnalytics: React.FC = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const userProfile = await getProfileByUserId(session.user.id);
        if (userProfile) {
          setProfile(userProfile);
          const summary = await getAnalyticsSummary(userProfile.id);
          setAnalytics(summary);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-zinc-800 rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-zinc-800/50 rounded-2xl"></div>
            <div className="h-64 bg-zinc-800/50 rounded-2xl"></div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Analytics Avançado</h1>
          <p className="text-zinc-400 text-sm mt-1">Acompanhe métricas detalhadas de cliques e engajamento da sua página.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Clicks Summary */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-zinc-100">Cliques por Dia</h2>
              <BarChart3 className="w-5 h-5 text-emerald-400" />
            </div>

            {analytics?.clicksByDay && analytics.clicksByDay.length > 0 ? (
              <div className="space-y-3 mt-6">
                {analytics.clicksByDay.map((item) => (
                  <div key={item.date} className="flex items-center justify-between p-3 bg-zinc-950/60 rounded-xl border border-zinc-800/50">
                    <span className="text-sm text-zinc-300">{item.date}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-36 bg-zinc-800 h-2 rounded-full overflow-hidden">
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
              <div className="text-center py-16 text-zinc-500">
                <p>Nenhum dado diário registrado.</p>
              </div>
            )}
          </div>

          {/* Top Links Performance */}
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-zinc-100">Ranking de Links</h2>
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>

            {analytics?.topLinks && analytics.topLinks.length > 0 ? (
              <div className="space-y-3 mt-6">
                {analytics.topLinks.map((link, idx) => (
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
              <div className="text-center py-16 text-zinc-500">
                <p>Nenhum link com cliques ainda.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
