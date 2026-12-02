import React from 'react';
import { Briefcase, Calendar, MapPin, CheckCircle2 } from 'lucide-react';
import { ExperienceItem } from '../../types';

interface ExperienceSectionProps {
  experiences: ExperienceItem[];
}

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({ experiences }) => {
  return (
    <div className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-16">
        <span className="text-cyan-400 font-mono text-sm tracking-widest uppercase block mb-3">Career History</span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white">Professional Experience</h2>
        <p className="text-slate-400 mt-2 max-w-2xl mx-auto">
          Combining rigorous power generation engineering and plant controls with modern full-stack software and AI system architecture.
        </p>
      </div>

      <div className="relative border-l border-cyan-500/30 ml-4 sm:ml-8 space-y-12">
        {experiences.map((exp, index) => (
          <div key={exp.id || index} className="relative pl-8 sm:pl-10 group">
            
            {/* Timeline Dot */}
            <div className="absolute -left-[17px] top-1.5 w-8 h-8 rounded-full bg-slate-900 border-2 border-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-110 transition-transform">
              <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
            </div>

            {/* Content Card */}
            <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 sm:p-8 hover:border-cyan-500/40 transition-all duration-300 shadow-xl shadow-cyan-500/5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-white group-hover:text-cyan-400 transition-colors">
                    {exp.role}
                  </h3>
                  <p className="text-cyan-300 font-medium text-base">{exp.company}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400">
                  <span className="flex items-center gap-1 bg-slate-800/80 px-3 py-1 rounded-full border border-slate-700">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" /> {exp.period}
                  </span>
                  <span className="flex items-center gap-1 bg-slate-800/80 px-3 py-1 rounded-full border border-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {exp.location}
                  </span>
                </div>
              </div>

              <ul className="space-y-3 mt-4">
                {exp.description.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-slate-300 text-sm leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-1" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        ))}
      </div>
    </div>
  );
};
