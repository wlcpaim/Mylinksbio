import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { createProfileIfNotExists } from '../services/profiles';
import { Sparkles, Lock, Mail, ArrowRight } from 'lucide-react';
import { Toast } from '../components/Toast';

export const AdminLogin: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setToast({ message: 'Preencha todos os campos.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.user) {
          await supabase.rpc('claim_generated_app_admin');
          await createProfileIfNotExists(data.user.id, email);
        }
        setToast({ message: 'Conta criada com sucesso!', type: 'success' });
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) {
          await createProfileIfNotExists(data.user.id, email);
        }
      }
      navigate('/admin');
    } catch (err: any) {
      setToast({ message: err.message || 'Erro na autenticação.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-6 text-zinc-100">
      <div className="max-w-md w-full bg-[#18181b] border border-zinc-800 rounded-3xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">{isSignUp ? 'Criar Conta Admin' : 'Acessar Painel'}</h1>
          <p className="text-sm text-zinc-400 mt-1">Gerencie seus smartlinks com segurança</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">E-mail</label>
            <div className="relative">
              <Mail className="w-5 h-5 text-zinc-500 absolute left-4 top-3.5" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full pl-12 pr-4 py-3 bg-[#09090b] border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500 text-zinc-100 transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Senha</label>
            <div className="relative">
              <Lock className="w-5 h-5 text-zinc-500 absolute left-4 top-3.5" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-12 pr-4 py-3 bg-[#09090b] border border-zinc-800 rounded-xl focus:outline-none focus:border-emerald-500 text-zinc-100 transition"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 mt-6"
          >
            {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <>{isSignUp ? 'Cadastrar e Entrar' : 'Entrar'} <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-sm text-zinc-400 hover:text-emerald-400 transition"
          >
            {isSignUp ? 'Já tem uma conta? Faça login' : 'Não tem conta? Cadastre-se agora'}
          </button>
        </div>

        <div className="mt-8 text-center">
          <Link to="/" className="text-xs text-zinc-500 hover:text-zinc-300">← Voltar para a vitrine</Link>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};