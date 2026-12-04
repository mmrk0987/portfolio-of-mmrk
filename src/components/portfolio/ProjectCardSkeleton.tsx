import React from 'react';

export const ProjectCardSkeleton: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="bg-slate-900/60 border border-slate-800/80 rounded-2xl overflow-hidden flex flex-col motion-safe:animate-pulse"
    >
      {/* Thumbnail Placeholder */}
      <div className="h-48 bg-slate-800/70 relative">
        <div className="absolute top-3 left-3 h-6 w-20 rounded-full bg-slate-700/70" />
      </div>

      {/* Card Body Placeholder */}
      <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
        <div className="space-y-3">
          <div className="h-6 w-3/4 rounded-lg bg-slate-800" />
          <div className="space-y-2">
            <div className="h-3.5 w-full rounded bg-slate-800/80" />
            <div className="h-3.5 w-5/6 rounded bg-slate-800/80" />
          </div>
          <div className="h-6 w-40 rounded-lg bg-slate-800/70 mt-2" />
        </div>

        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="h-6 w-16 rounded-md bg-slate-800" />
            <div className="h-6 w-20 rounded-md bg-slate-800" />
            <div className="h-6 w-14 rounded-md bg-slate-800" />
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <div className="h-4 w-14 rounded bg-slate-800" />
            <div className="h-4 w-20 rounded bg-slate-800" />
          </div>
        </div>
      </div>
    </div>
  );
};
