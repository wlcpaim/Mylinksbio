export type UserRole = 'admin' | 'user';

export interface ThemeConfig {
  background: string;
  buttonColor: string;
  textColor: string;
  fontStyle: string;
  layout: 'buttons' | 'carousel' | 'minimal';
}

export interface Profile {
  id: string;
  user_id: string;
  username: string;
  full_name: string;
  bio: string;
  avatar_url: string;
  theme_config: ThemeConfig;
  role: UserRole;
  created_at: string;
}

export interface LinkItem {
  id: string;
  profile_id: string;
  title: string;
  url: string;
  icon: string;
  is_active: boolean;
  position: number;
  clicks_count: number;
  created_at: string;
}

export interface AnalyticsEvent {
  id: string;
  link_id: string;
  user_agent: string;
  ip_address: string;
  created_at: string;
}

export interface AnalyticsSummary {
  totalClicks: number;
  topLinks: LinkItem[];
  clicksByDay: { date: string; count: number }[];
}