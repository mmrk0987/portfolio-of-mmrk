import React, { useState } from 'react';
import { Download, ExternalLink, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showIframeGuide, setShowIframeGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="px-3 sm:px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-cyan-500/40 text-cyan-300 text-sm font-medium flex items-center gap-2 hover:bg-cyan-500/20 hover:border-cyan-400 transition-all duration-200 shadow-lg shadow-cyan-500/10"
        title="Install Portfolio of Mmrk as an app"
      >
        <Download className="w-4 h-4 text-cyan-400 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="px-3 sm:px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-cyan-500/40 text-cyan-300 text-sm font-medium flex items-center gap-2 hover:bg-cyan-500/20 hover:border-cyan-400 transition-all duration-200"
          title="Install on iPhone or iPad"
        >
          <Download className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#0F172A] border border-cyan-500/30 p-6 shadow-2xl text-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-white">Install on iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  aria-label="Close install instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-cyan-400 font-bold">1.</span>
                  <span>
                    Tap the <strong className="text-white inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 text-cyan-400" /></strong> icon in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-cyan-400 font-bold">2.</span>
                  <span>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (isInIframe) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIframeGuide(true)}
          className="px-3 sm:px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-cyan-500/40 text-cyan-300 text-sm font-medium flex items-center gap-2 hover:bg-cyan-500/20 hover:border-cyan-400 transition-all duration-200"
          title="Open standalone tab to install app"
        >
          <Download className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
        </button>

        {showIframeGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setShowIframeGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#0F172A] border border-cyan-500/30 p-6 shadow-2xl text-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-white">Open Standalone Tab to Install</h3>
                <button
                  type="button"
                  onClick={() => setShowIframeGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  aria-label="Close install instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Chrome blocks installing apps from inside an embedded preview frame. Open the app directly in its own Chrome tab, then click <strong className="text-white">Install App</strong> or Chrome&apos;s address-bar install icon.
              </p>
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setShowIframeGuide(false)}
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
              >
                <span>Open Standalone Tab</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
