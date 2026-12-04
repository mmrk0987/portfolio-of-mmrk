import React from 'react';
import { ExternalLink, Github, ArrowUpRight, Cpu, Smartphone, Globe, Zap, Download } from 'lucide-react';
import { Project } from '../../types';
import { resolveAssetUrl, normalizeExternalUrl } from '../../utils/assets';

interface ProjectCardProps {
  project: Project;
  onSelect: (project: Project) => void;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, onSelect }) => {
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'ai': return <Cpu className="w-4 h-4 text-cyan-400" />;
      case 'android': return <Smartphone className="w-4 h-4 text-emerald-400" />;
      case 'web': return <Globe className="w-4 h-4 text-blue-400" />;
      case 'engineering': return <Zap className="w-4 h-4 text-amber-400" />;
      default: return <Globe className="w-4 h-4 text-blue-400" />;
    }
  };

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case 'ai': return 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300';
      case 'android': return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
      case 'web': return 'bg-blue-500/10 border-blue-500/30 text-blue-300';
      case 'engineering': return 'bg-amber-500/10 border-amber-500/30 text-amber-300';
      default: return 'bg-blue-500/10 border-blue-500/30 text-blue-300';
    }
  };

  const githubHref = normalizeExternalUrl(project.githubUrl);
  const liveHref = normalizeExternalUrl(project.liveUrl);
  const apkHref = normalizeExternalUrl(project.apkUrl);

  return (
    <div 
      onClick={() => onSelect(project)}
      className="group bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden hover:border-cyan-500/40 transition-all duration-300 hover:shadow-xl hover:shadow-cyan-500/10 flex flex-col cursor-pointer"
    >
      {/* Thumbnail */}
      <div className="relative h-48 overflow-hidden bg-slate-950">
        <img
          src={resolveAssetUrl(project.imageUrl)}
          alt={project.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
        
        {/* Category Pill */}
        <div className="absolute top-3 left-3">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider border backdrop-blur-md ${getCategoryBadgeColor(project.category)}`}>
            {getCategoryIcon(project.category)}
            {project.category}
          </span>
        </div>

        {project.featured && (
          <div className="absolute top-3 right-3 bg-amber-500/20 border border-amber-500/40 text-amber-300 px-2.5 py-1 rounded-full text-xs font-mono backdrop-blur-md">
            Featured
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors flex items-center justify-between mb-2">
            <span>{project.title}</span>
            <ArrowUpRight className="w-5 h-5 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
          </h3>
          <p className="text-slate-400 text-sm mb-4 line-clamp-2">
            {project.summary}
          </p>

          {/* Metrics */}
          {project.metrics && project.metrics.length > 0 && (
            <div className="mb-4 space-y-1">
              {project.metrics.slice(0, 1).map((metric, idx) => (
                <div key={idx} className="text-xs text-cyan-300 font-mono bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/20 inline-block">
                  ⚡ {metric}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          {/* Tech stack tags */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {project.techStack.slice(0, 3).map((tech, idx) => (
              <span key={idx} className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md font-mono">
                {tech}
              </span>
            ))}
            {project.techStack.length > 3 && (
              <span className="text-xs bg-slate-800/50 text-slate-400 px-2 py-1 rounded-md font-mono">
                +{project.techStack.length - 3}
              </span>
            )}
          </div>

          {/* Clickable Action Links */}
          <div className="flex items-center gap-3 pt-3 border-t border-slate-800 text-sm text-slate-400">
            {githubHref && (
              <a
                href={githubHref}
                target="_blank"
                rel="noopener noreferrer"
                title={githubHref}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Github className="w-4 h-4" />
                <span>Code</span>
              </a>
            )}
            {apkHref && (
              <a
                href={apkHref}
                target="_blank"
                rel="noopener noreferrer"
                title={apkHref}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>APK</span>
              </a>
            )}
            {liveHref && (
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                title={liveHref}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-medium transition-colors ml-auto"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Live Demo</span>
              </a>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
