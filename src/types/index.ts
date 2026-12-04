export type ProjectCategory = 'all' | 'web' | 'android' | 'ai' | 'engineering';

export interface Project {
  id: string;
  title: string;
  slug: string;
  category: 'web' | 'android' | 'ai' | 'engineering';
  summary: string;
  description: string;
  techStack: string[];
  metrics: string[];
  imageUrl: string;
  galleryImages?: string[];
  githubUrl?: string;
  liveUrl?: string;
  apkUrl?: string;
  featured: boolean;
  order?: number;
  createdAt: number;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  description: string[];
  category: 'engineering' | 'development' | 'ai';
}

export interface ContactMessage {
  id?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: number;
  read?: boolean;
}

export interface UserProfile {
  name: string;
  title: string;
  tagline: string;
  bio: string;
  location: string;
  email: string;
  phone: string;
  github: string;
  linkedin: string;
  twitter: string;
  facebook?: string;
  youtube?: string;
  website?: string;
  avatarUrl: string;
  resumeUrl: string;
  skills: string[];
  services: string[];
}
