import { supabase } from '../lib/supabase';
import { LinkItem } from '../types';

export async function getLinks(profileId: string): Promise<LinkItem[]> {
  try {
    const { data, error } = await supabase.from('links').select('*').eq('profile_id', profileId).order('position', { ascending: true });
    if (error || !data) return [];
    return data as LinkItem[];
  } catch {
    return [];
  }
}

export async function createLink(data: Omit<LinkItem, 'id' | 'created_at' | 'clicks_count'>): Promise<LinkItem> {
  const payload = { ...data, clicks_count: 0, is_active: data.is_active ?? true, position: data.position ?? 0 };
  const { data: res } = await supabase.from('links').insert(payload).select().single();
  return res as LinkItem;
}

export async function updateLink(id: string, data: Partial<LinkItem>): Promise<void> {
  await supabase.from('links').update(data).eq('id', id);
}

export async function deleteLink(id: string): Promise<void> {
  await supabase.from('links').delete().eq('id', id);
}

export async function trackClick(linkId: string): Promise<void> {
  try {
    const { data: link } = await supabase.from('links').select('*').eq('id', linkId).single();
    if (link) {
      await supabase.from('links').update({ clicks_count: (link.clicks_count || 0) + 1 }).eq('id', linkId);
      await supabase.from('analytics_events').insert({
        link_id: linkId,
        user_agent: navigator.userAgent,
        ip_address: '127.0.0.1'
      });
    }
  } catch (err) {
    console.error('Erro ao rastrear clique:', err);
  }
}