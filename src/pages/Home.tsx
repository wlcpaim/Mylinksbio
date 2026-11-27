import React from 'react';
import { Link } from 'react-router-dom';
import { PublicNavbar } from '../components/public/PublicNavbar';
import { Sparkles, BarChart3, Palette, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';

export const Home: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-[#09090b]/50 to-[#09090b] pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium mb-6 animate-pulse">
            <Sparkles className="w-4 h-4" /> O Smartlink Definitivo para Criadores
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6">
            Uma página para <span className="text-emerald-500">todos</span> os seus links.
          </h1>
          <p className="text-lg md:text-xl text-zinc-400 mb-10 max-w-2xl mx-auto">
            Reúna seu conteúdo, redes sociais e portfólio em um só link elegante com visual esmeralda escuro e métricas em tempo real.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/admin/login"
              className="w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl shadow-xl shadow-emerald-500/25 transition flex items-center justify-center gap-3 text-lg"
            >
              Começar Gratuitamente <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/u/maria"
              className="w-full sm:w-auto px-8 py-4 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-bold rounded-2xl transition flex items-center justify-center gap-3 text-lg"
            >
              Ver Exemplo Vivo
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-6 bg-[#09090b]/50 border-t border-zinc-800/80">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4">Tudo o que você precisa para brilhar online</h2>
            <p className="text-zinc-400">Ferramentas poderosas desenhadas para maximizar seu engajamento.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 bg-[#18181b] border border-zinc-800 rounded-3xl shadow-xl">
              <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center mb-6">
                <Palette className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3">Editor Visual Dinâmico</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Personalize cores, temas, fontes e layouts de botões com preview instantâneo em tempo real.
              </p>
            </div>
            <div className="p-8 bg-[#18181b] border border-zinc-800 rounded-3xl shadow-xl">
              <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center mb-6">
                <BarChart3 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3">Analytics Detalhado</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Acompanhe cliques por dia, links mais acessados e comportamento do seu público em gráficos interativos.
              </p>
            </div>
            <div className="p-8 bg-[#18181b] border border-zinc-800 rounded-3xl shadow-xl">
              <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center mb-6">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold mb-3">Segurança Supabase</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Autenticação robusta, proteção RLS no banco de dados e painel administrativo 100% isolado.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-zinc-800 text-center text-zinc-500 text-sm">
        <p>© {new Date().getFullYear()} BioSphere SaaS. Todos os direitos reservados. · <Link to="/admin" className="hover:underline">Área Restrita</Link></p>
      </footer>
    </div>
  );
};