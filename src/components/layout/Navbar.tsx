import React from 'react';
import { Cpu, Terminal, Shield, MessageSquareCode, Lock, UserCog } from 'lucide-react';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAdmin: () => void;
  onOpenAiCopilot: () => void;
  isAdminLoggedIn: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenAdmin,
  onOpenAiCopilot,
  isAdminLoggedIn
}) => {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0A0F1D]/80 border-b border-cyan-500/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Logo / Brand */}
        <div 
          onClick={() => setActiveTab('portfolio')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 p-0.5 shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-all duration-300">
            <div className="w-full h-full bg-[#0A0F1D] rounded-[10px] flex items-center justify-center">
              <Cpu className="w-6 h-6 text-cyan-400 group-hover:scale-110 transition-transform" />
            </div>
          </div>
          <div>
            <span className="font-bold text-lg text-white tracking-wide block leading-tight">Portfolio of Mmrk</span>
            <span className="text-xs text-cyan-400 font-mono tracking-wider">Md Mahfujur Rahman Khan</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-900/60 p-1.5 rounded-full border border-slate-800 shadow-inner">
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              activeTab === 'portfolio'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            Portfolio
          </button>
          <button
            onClick={() => setActiveTab('experience')}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              activeTab === 'experience'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            Experience
          </button>
          <button
            onClick={() => setActiveTab('contact')}
            className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              activeTab === 'contact'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            Contact
          </button>
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <PWAInstallButton />

          <button
            onClick={onOpenAiCopilot}
            className="relative group px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600/20 to-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-sm font-medium flex items-center gap-2 hover:bg-cyan-500/30 transition-all duration-300 shadow-lg shadow-cyan-500/10"
          >
            <MessageSquareCode className="w-4 h-4 text-cyan-400 group-hover:rotate-12 transition-transform" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>

          <button
            onClick={onOpenAdmin}
            className={`p-2.5 rounded-xl border transition-all duration-300 ${
              isAdminLoggedIn
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
            }`}
            title={isAdminLoggedIn ? "Admin Dashboard Active" : "Admin Login"}
          >
            {isAdminLoggedIn ? <UserCog className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center justify-center gap-2 bg-[#0A0F1D]/95">
        {[
          { id: 'portfolio', label: 'Portfolio' },
          { id: 'experience', label: 'Experience' },
          { id: 'contact', label: 'Contact' }
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
              activeTab === item.id
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-300 hover:text-white bg-slate-900/60'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
