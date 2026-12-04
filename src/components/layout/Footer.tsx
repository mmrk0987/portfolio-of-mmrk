import React from 'react';
import { Cpu, Github, Linkedin, Twitter, Mail, Globe, Facebook, Youtube, FileText } from 'lucide-react';
import { UserProfile } from '../../types';
import { normalizeExternalUrl } from '../../utils/assets';

interface FooterProps {
  profile: UserProfile;
}

export const Footer: React.FC<FooterProps> = ({ profile }) => {
  const links = [
    { href: normalizeExternalUrl(profile.github), label: 'GitHub', icon: Github },
    { href: normalizeExternalUrl(profile.linkedin), label: 'LinkedIn', icon: Linkedin },
    { href: normalizeExternalUrl(profile.twitter), label: 'Twitter / X', icon: Twitter },
    { href: normalizeExternalUrl(profile.facebook), label: 'Facebook', icon: Facebook },
    { href: normalizeExternalUrl(profile.youtube), label: 'YouTube', icon: Youtube },
    { href: normalizeExternalUrl(profile.website), label: 'Website', icon: Globe },
    { href: normalizeExternalUrl(profile.resumeUrl), label: 'Resume / CV', icon: FileText },
    { href: profile.email ? `mailto:${profile.email}` : '', label: 'Email', icon: Mail },
  ].filter(item => Boolean(item.href));

  return (
    <footer className="bg-[#050811] border-t border-cyan-500/10 text-slate-400 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 p-0.5 shrink-0">
            <div className="w-full h-full bg-[#0A0F1D] rounded-[10px] flex items-center justify-center">
              <Cpu className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
          <div>
            <span className="font-bold text-white tracking-wide block">Portfolio of Mmrk</span>
            <span className="text-xs text-cyan-400 font-mono">{profile.name} • AI & Energy Engineer</span>
          </div>
        </div>

        {/* Copyright */}
        <div className="text-center text-sm text-slate-500 font-mono">
          &copy; {new Date().getFullYear()} {profile.name}. Built with React & Gemini AI.
        </div>

        {/* Dynamic Owner Social & Portfolio Links */}
        <div className="flex flex-wrap items-center justify-start md:justify-end gap-3">
          {links.map((item) => {
            const Icon = item.icon;
            const isMail = item.href.startsWith('mailto:');
            return (
              <a
                key={item.label}
                href={item.href}
                target={isMail ? undefined : '_blank'}
                rel={isMail ? undefined : 'noopener noreferrer'}
                className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-cyan-400 hover:border-cyan-500/40 transition-all"
                title={item.label}
                aria-label={item.label}
              >
                <Icon className="w-5 h-5" />
              </a>
            );
          })}
        </div>

      </div>
    </footer>
  );
};
