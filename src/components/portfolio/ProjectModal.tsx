import React, { useState, useEffect } from 'react';
import { X, ExternalLink, Github, Zap, Download, Images } from 'lucide-react';
import { Project } from '../../types';
import { resolveAssetUrl, normalizeExternalUrl } from '../../utils/assets';

interface ProjectModalProps {
  project: Project | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (project) {
      setActiveImage(resolveAssetUrl(project.imageUrl));
    }
  }, [project]);

  if (!project) return null;

  const allImages = [
    resolveAssetUrl(project.imageUrl),
    ...(project.galleryImages || []).map(resolveAssetUrl)
  ].filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div 
        className="bg-slate-900 border border-cyan-500/30 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl shadow-cyan-500/20 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Image */}
        <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-slate-950">
          <img
            src={activeImage || resolveAssetUrl(project.imageUrl)}
            alt={project.title}
            className="w-full h-full object-contain sm:object-cover transition-all duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/35 to-transparent pointer-events-none" />
          
          <div className="absolute bottom-6 left-6 right-6">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 mb-3">
              {project.category} project
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              {project.title}
            </h2>
          </div>
        </div>

        {/* Interactive Gallery Thumbnails */}
        {allImages.length > 1 && (
          <div className="px-6 sm:px-8 pt-5">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider mb-3">
              <Images className="w-4 h-4" />
              <span>Project Gallery ({allImages.length})</span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {allImages.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`relative w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                    activeImage === imgUrl
                      ? 'border-cyan-400 shadow-md shadow-cyan-500/30 scale-105'
                      : 'border-slate-800 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt={`${project.title} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          
          {/* Summary */}
          <div>
            <h4 className="text-sm font-mono text-cyan-400 uppercase tracking-wider mb-2">Overview</h4>
            <p className="text-slate-300 text-base leading-relaxed">
              {project.description}
            </p>
          </div>

          {/* Key Metrics */}
          {project.metrics && project.metrics.length > 0 && (
            <div>
              <h4 className="text-sm font-mono text-cyan-400 uppercase tracking-wider mb-3">Key Impact & Metrics</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {project.metrics.map((metric, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-slate-800/60 border border-cyan-500/20">
                    <Zap className="w-5 h-5 text-cyan-400 shrink-0" />
                    <span className="text-sm text-white font-medium">{metric}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tech Stack */}
          <div>
            <h4 className="text-sm font-mono text-cyan-400 uppercase tracking-wider mb-3">Technology Stack</h4>
            <div className="flex flex-wrap gap-2">
              {project.techStack.map((tech, idx) => (
                <span key={idx} className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-sm font-mono">
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* Action Links */}
          {(normalizeExternalUrl(project.githubUrl) || normalizeExternalUrl(project.apkUrl) || normalizeExternalUrl(project.liveUrl)) && (
            <div className="flex flex-wrap items-center gap-3 pt-6 border-t border-slate-800">
              {normalizeExternalUrl(project.githubUrl) && (
                <a
                  href={normalizeExternalUrl(project.githubUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white font-semibold flex items-center gap-2 hover:bg-slate-700 transition-all"
                >
                  <Github className="w-5 h-5" />
                  <span>View Source Code</span>
                </a>
              )}
              {normalizeExternalUrl(project.apkUrl) && (
                <a
                  href={normalizeExternalUrl(project.apkUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold flex items-center gap-2 hover:bg-emerald-500/25 transition-all"
                >
                  <Download className="w-5 h-5" />
                  <span>Download APK</span>
                </a>
              )}
              {normalizeExternalUrl(project.liveUrl) && (
                <a
                  href={normalizeExternalUrl(project.liveUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-cyan-500/20 hover:scale-105 transition-all ml-auto"
                >
                  <ExternalLink className="w-5 h-5" />
                  <span>Launch Live Demo</span>
                </a>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
