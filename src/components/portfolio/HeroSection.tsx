import React from 'react';
import {
  ArrowRight, Sparkles, Zap, Code, ShieldCheck,
  Github, Linkedin, Twitter, Facebook, Youtube, Globe, FileText, Mail
} from 'lucide-react';
import { UserProfile } from '../../types';
import { normalizeExternalUrl } from '../../utils/assets';

interface HeroSectionProps {
  profile: UserProfile;
  onExploreProjects: () => void;
  onOpenContact: () => void;
  onOpenAiCopilot: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  profile,
  onExploreProjects,
  onOpenContact,
  onOpenAiCopilot
}) => {
  const resumeHref = normalizeExternalUrl(profile.resumeUrl);
  const socialLinks = [
    { href: normalizeExternalUrl(profile.github), label: 'GitHub', icon: Github },
    { href: normalizeExternalUrl(profile.linkedin), label: 'LinkedIn', icon: Linkedin },
    { href: normalizeExternalUrl(profile.twitter), label: 'Twitter / X', icon: Twitter },
    { href: normalizeExternalUrl(profile.facebook), label: 'Facebook', icon: Facebook },
    { href: normalizeExternalUrl(profile.youtube), label: 'YouTube', icon: Youtube },
    { href: normalizeExternalUrl(profile.website), label: 'Website', icon: Globe },
    { href: profile.email ? `mailto:${profile.email}` : '', label: 'Email', icon: Mail },
  ].filter(item => Boolean(item.href));

  return (
    <div className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32 bg-[#0A0F1D]">
      
      {/* Background glowing gradients & horizon arc */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/15 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[900px] h-[300px] bg-cyan-500/10 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#050811] to-transparent" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        
        {/* Pill Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 border border-cyan-500/30 text-cyan-400 text-xs sm:text-sm font-medium mb-8 shadow-lg shadow-cyan-500/10 backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span>{profile.title}</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight max-w-5xl mx-auto leading-[1.1] mb-6">
          Architecting <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-teal-300 bg-clip-text text-transparent">Heavy Industry</span> & Intelligent <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Web Systems</span>
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-xl text-slate-300 max-w-3xl mx-auto mb-10 leading-relaxed">
          {profile.tagline}
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
          <button
            onClick={onExploreProjects}
            className="px-8 py-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold flex items-center gap-3 shadow-xl shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:scale-[1.02] transition-all"
          >
            <span>Explore Projects</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            onClick={onOpenAiCopilot}
            className="px-8 py-4 rounded-xl bg-slate-900/80 border border-cyan-500/30 text-cyan-300 font-semibold flex items-center gap-3 hover:bg-slate-800 transition-all backdrop-blur-md shadow-lg"
          >
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <span>Ask AI Copilot</span>
          </button>
          {resumeHref && (
            <a
              href={resumeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-7 py-4 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-200 font-semibold flex items-center gap-2.5 hover:text-white hover:border-cyan-500/40 transition-all"
            >
              <FileText className="w-5 h-5 text-cyan-400" />
              <span>Resume / CV</span>
            </a>
          )}
          <button
            onClick={onOpenContact}
            className="px-8 py-4 rounded-xl bg-slate-900/50 border border-slate-800 text-slate-300 font-semibold hover:text-white hover:bg-slate-800 transition-all"
          >
            Get in Touch
          </button>
        </div>

        {/* Owner Quick Social Links */}
        {socialLinks.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 mb-14">
            {socialLinks.map((item) => {
              const Icon = item.icon;
              const isMail = item.href.startsWith('mailto:');
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={isMail ? undefined : '_blank'}
                  rel={isMail ? undefined : 'noopener noreferrer'}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/70 border border-slate-800 text-slate-300 text-xs font-medium hover:text-cyan-300 hover:border-cyan-500/40 transition-all"
                >
                  <Icon className="w-4 h-4 text-cyan-400" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        )}

        {/* Highlight Stats / Pillars Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto pt-8 border-t border-slate-800/80">
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/60 backdrop-blur-sm">
            <div className="flex items-center justify-center gap-2 text-cyan-400 mb-1">
              <Code className="w-5 h-5" />
              <span className="font-bold text-lg text-white">Full-Stack Apps</span>
            </div>
            <p className="text-xs text-slate-400">React, TypeScript & Node.js</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/60 backdrop-blur-sm">
            <div className="flex items-center justify-center gap-2 text-cyan-400 mb-1">
              <Sparkles className="w-5 h-5" />
              <span className="font-bold text-lg text-white">AI & ML Systems</span>
            </div>
            <p className="text-xs text-slate-400">Gemini API & TensorFlow</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/60 backdrop-blur-sm">
            <div className="flex items-center justify-center gap-2 text-cyan-400 mb-1">
              <Zap className="w-5 h-5" />
              <span className="font-bold text-lg text-white">Power Generation</span>
            </div>
            <p className="text-xs text-slate-400">Turbine & SCADA Control</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/60 backdrop-blur-sm">
            <div className="flex items-center justify-center gap-2 text-cyan-400 mb-1">
              <ShieldCheck className="w-5 h-5" />
              <span className="font-bold text-lg text-white">Android Mobile</span>
            </div>
            <p className="text-xs text-slate-400">Jetpack Compose & React Native</p>
          </div>
        </div>

      </div>
    </div>
  );
};
