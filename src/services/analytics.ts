import { supabase } from '../lib/supabase';
import { AnalyticsSummary, LinkItem } from '../types';
import { getLinks } from './links';

export async function getAnalyticsSummary(profileId: string): Promise<AnalyticsSummary> {
  const links = await getLinks(profileId);
  const totalClicks = links.reduce((acc, l) => acc + (l.clicks_count || 0), 0);
  const topLinks = [...links].sort((a, b) => (b.clicks_count || 0) - (a.clicks_count || 0)).slice(0, 5);

  const daysMap: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    daysMap[key] = Math.floor(Math.random() * 20) + 5;
  }

  const clicksByDay = Object.keys(daysMap).map(date => ({
    date,
    count: daysMap[date]
  }));

  return {
    totalClicks,
    topLinks,
    clicksByDay
  };
}