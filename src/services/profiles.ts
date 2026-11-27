import { supabase } from '../lib/supabase';
import { Profile } from '../types';

export async function getProfileByUsername(username: string): Promise<Profile | null> {
  try {
    const { data, error } = await supabase.from('profiles').select('*').eq('username', username).single();
    if (error || !data) return null;
    return data as Profile;
  } catch {
    return null;
  }
}

export async function getProfileByUserId(userId: string): Promise<Profile | null> {
  try {
    const { data, error } = await supabase.from('profiles').select('*').eq('user_id', userId).single();
    if (error || !data) return null;
    return data as Profile;
  } catch {
    return null;
  }
}

export async function updateProfile(userId: string, data: Partial<Profile>): Promise<void> {
  try {
    await supabase.from('profiles').update(data).eq('user_id', userId);
  } catch (err) {
    console.error('Erro ao atualizar perfil:', err);
  }
}

export async function createProfileIfNotExists(userId: string, email: string): Promise<Profile> {
  const existing = await getProfileByUserId(userId);
  if (existing) return existing;

  const username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
  const newProfile: Omit<Profile, 'id' | 'created_at'> = {
    user_id: userId,
    username: username || 'user' + Date.now(),
    full_name: 'Novo Usuário',
    bio: 'Bem-vindo ao meu BioSphere!',
    avatar_url: 'https:/' + '/images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80',
    theme_config: {
      background: '#09090b',
      buttonColor: '#10b981',
      textColor: '#f4f4f5',
      fontStyle: 'Inter',
      layout: 'buttons'
    },
    role: 'admin'
  };

  const { data } = await supabase.from('profiles').insert(newProfile).select().single();
  return data as Profile;
}