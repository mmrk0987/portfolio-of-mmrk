import React, { useState, useEffect } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/portfolio/HeroSection';
import { ProjectCard } from './components/portfolio/ProjectCard';
import { ProjectModal } from './components/portfolio/ProjectModal';
import { ExperienceSection } from './components/portfolio/ExperienceSection';
import { ContactSection } from './components/portfolio/ContactSection';
import { AICopilotModal } from './components/ai/AICopilotModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { initialProfile, initialProjects, initialExperience } from './data/mockData';
import { Project, ProjectCategory, UserProfile } from './types';
import { db } from './services/firebase';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { Globe, Smartphone, Cpu, Zap, Layers } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('portfolio');
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>('all');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [isAiCopilotOpen, setIsAiCopilotOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [profile, setProfile] = useState<UserProfile>(initialProfile);

  useEffect(() => {
    let mounted = true;

    async function loadPublicPortfolio() {
      let isSeeded = false;
      try {
        const settingsSnap = await getDoc(doc(db, 'settings', 'portfolio'));
        isSeeded = settingsSnap.exists() && Boolean(settingsSnap.data()?.projectsSeeded);
      } catch (err) {
        console.warn('Portfolio settings lookup skipped:', err);
      }

      try {
        const projSnap = await getDocs(collection(db, 'projects'));
        if (mounted) {
          if (!projSnap.empty || isSeeded) {
            const loadedProjects = projSnap.docs
              .map(d => ({ id: d.id, ...d.data() } as Project))
              .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            setProjects(loadedProjects);
          }
        }
      } catch (err) {
        console.warn('Using bundled projects fallback:', err);
      }

      try {
        const profileSnap = await getDoc(doc(db, 'profile', 'ownerProfile'));
        if (mounted && profileSnap.exists()) {
          setProfile({ ...initialProfile, ...(profileSnap.data() as UserProfile) });
        }
      } catch (err) {
        console.warn('Using bundled profile fallback:', err);
      }
    }

    loadPublicPortfolio();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredProjects = selectedCategory === 'all'
    ? projects
    : projects.filter(p => p.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#0A0F1D] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      
      {/* Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenAiCopilot={() => setIsAiCopilotOpen(true)}
        isAdminLoggedIn={isAdminLoggedIn}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'portfolio' && (
          <>
            <HeroSection
              profile={profile}
              onExploreProjects={() => {
                const el = document.getElementById('project-grid-section');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenContact={() => setActiveTab('contact')}
              onOpenAiCopilot={() => setIsAiCopilotOpen(true)}
            />

            {/* Project Grid Section */}
            <div id="project-grid-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
              
              <div className="text-center mb-12">
                <span className="text-cyan-400 font-mono text-sm tracking-widest uppercase block mb-3">Portfolio Showcase</span>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-white">Featured Engineering & Code Projects</h2>
                <p className="text-slate-400 mt-2 max-w-2xl mx-auto">
                  Explore solutions spanning full-stack web platforms, Android telemetry applications, AI models, and power plant automation.
                </p>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap items-center justify-center gap-2 mt-8">
                  {[
                    { id: 'all', label: 'All Projects', icon: Layers },
                    { id: 'ai', label: 'AI & ML', icon: Cpu },
                    { id: 'web', label: 'Web Apps', icon: Globe },
                    { id: 'android', label: 'Android', icon: Smartphone },
                    { id: 'engineering', label: 'Power & Energy', icon: Zap },
                  ].map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id as ProjectCategory)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 ${
                          selectedCategory === cat.id
                            ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                            : 'bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Projects Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onSelect={(proj) => setSelectedProject(proj)}
                  />
                ))}
              </div>

              {filteredProjects.length === 0 && (
                <div className="py-20 text-center text-slate-500 text-sm">
                  No projects found in this category.
                </div>
              )}

            </div>
          </>
        )}

        {activeTab === 'experience' && (
          <ExperienceSection experiences={initialExperience} />
        )}

        {activeTab === 'contact' && (
          <ContactSection profile={profile} />
        )}
      </main>

      {/* Footer */}
      <Footer profile={profile} />

      {/* Modals */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <AICopilotModal
        isOpen={isAiCopilotOpen}
        onClose={() => setIsAiCopilotOpen(false)}
        profile={profile}
        projects={projects}
        experiences={initialExperience}
      />

      <AdminDashboard
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        onLoginStateChange={setIsAdminLoggedIn}
        projects={projects}
        profile={profile}
        onProjectsUpdate={setProjects}
        onProfileUpdate={setProfile}
      />

    </div>
  );
}
