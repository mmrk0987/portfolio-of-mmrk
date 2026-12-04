import { Project, UserProfile } from '../types';

const PROJECTS_CACHE_KEY = 'mmrk_portfolio_projects_v1';
const PROFILE_CACHE_KEY = 'mmrk_portfolio_profile_v1';

export interface CachedProjectsPayload {
  projects: Project[];
  projectsSeeded: boolean;
  updatedAt: number;
}

export interface CachedProfilePayload {
  profile: UserProfile;
  updatedAt: number;
}

export function readCachedProjects(): CachedProjectsPayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PROJECTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedProjectsPayload;
    if (!parsed || !Array.isArray(parsed.projects)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedProjects(projects: Project[], projectsSeeded: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const payload: CachedProjectsPayload = {
      projects,
      projectsSeeded,
      updatedAt: Date.now()
    };
    window.localStorage.setItem(PROJECTS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // If localStorage quota is tight due to inline data URLs, retry stripping large gallery images
    try {
      const compactProjects = projects.map((p) => ({
        ...p,
        galleryImages: (p.galleryImages || []).filter((img) => !img.startsWith('data:') || img.length < 50000)
      }));
      window.localStorage.setItem(
        PROJECTS_CACHE_KEY,
        JSON.stringify({
          projects: compactProjects,
          projectsSeeded,
          updatedAt: Date.now()
        })
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
}

export function readCachedProfile(): UserProfile | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedProfilePayload;
    if (!parsed || !parsed.profile || typeof parsed.profile !== 'object') return null;
    return parsed.profile;
  } catch {
    return null;
  }
}

export function writeCachedProfile(profile: UserProfile): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const payload: CachedProfilePayload = {
      profile,
      updatedAt: Date.now()
    };
    window.localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
