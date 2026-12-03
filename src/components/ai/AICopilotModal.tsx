import React, { useState } from 'react';
import { X, Send, Sparkles, Bot, User, Loader2 } from 'lucide-react';
import { Project, ExperienceItem, UserProfile } from '../../types';

interface AICopilotModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  projects: Project[];
  experiences: ExperienceItem[];
}

interface Message {
  role: 'user' | 'model';
  text: string;
}

function buildStaticPortfolioAnswer(
  query: string,
  profile: UserProfile,
  projects: Project[],
  experiences: ExperienceItem[]
): string {
  const q = query.toLowerCase();

  if (q.includes('contact') || q.includes('email') || q.includes('hire') || q.includes('reach')) {
    return `You can reach ${profile.name} directly at ${profile.email} or via the Contact tab on this portfolio.`;
  }

  if (q.includes('skill') || q.includes('stack') || q.includes('tech')) {
    return `${profile.name}'s core technical stack includes: ${profile.skills.join(', ')}.`;
  }

  if (q.includes('experience') || q.includes('work') || q.includes('career') || q.includes('plant') || q.includes('power') || q.includes('turbine') || q.includes('jms')) {
    const expSummary = experiences.map(e => `${e.role} at ${e.company} (${e.period})`).join('; ');
    const engProjects = projects.filter(p => p.category === 'engineering' || p.category === 'web').map(p => p.title).join(', ');
    return `Experience: ${expSummary}. Key industrial & engineering work includes: ${engProjects}.`;
  }

  if (q.includes('android') || q.includes('mobile') || q.includes('car hisab') || q.includes('app')) {
    const androidProjects = projects.filter(p => p.category === 'android');
    return `Android & Mobile Portfolio (${androidProjects.length} projects): ${androidProjects.map(p => `${p.title} — ${p.summary}`).join(' | ')}`;
  }

  if (q.includes('project') || q.includes('web') || q.includes('maintex')) {
    return `Featured projects in Portfolio of Mmrk: ${projects.map(p => `${p.title} (${p.category.toUpperCase()})`).join(', ')}. Click any project card to inspect screenshots and technical details.`;
  }

  return `${profile.name} is an ${profile.title}. ${profile.bio} Currently showcasing ${projects.length} projects across Web, Android, and Power Generation Engineering. Ask about projects, skills, power engineering experience, or contact details!`;
}

export const AICopilotModal: React.FC<AICopilotModalProps> = ({
  isOpen,
  onClose,
  profile,
  projects,
  experiences
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: "Hello! I am the AI Copilot for Portfolio of Mmrk. Ask me anything about Md Mahfujur Rahman Khan's experience in full-stack development, Android apps, AI/ML systems, or power generation engineering!"
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    const newMessages: Message[] = [...messages, { role: 'user', text: userMsg }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const historyForApi = newMessages.slice(0, -1).map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const res = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMsg, history: historyForApi })
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        setMessages([
          ...newMessages,
          { role: 'model', text: data.reply || buildStaticPortfolioAnswer(userMsg, profile, projects, experiences) }
        ]);
      } else {
        // Static Firebase Hosting (Spark Free Plan) fallback without server backend
        const localReply = buildStaticPortfolioAnswer(userMsg, profile, projects, experiences);
        setMessages([...newMessages, { role: 'model', text: localReply }]);
      }
    } catch {
      const localReply = buildStaticPortfolioAnswer(userMsg, profile, projects, experiences);
      setMessages([...newMessages, { role: 'model', text: localReply }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
      onClick={onClose}
    >
      <div 
        className="bg-slate-900 border border-cyan-500/40 rounded-3xl max-w-2xl w-full h-[600px] flex flex-col shadow-2xl shadow-cyan-500/20 overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 p-0.5">
              <div className="w-full h-full bg-[#0A0F1D] rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-white text-base">AI Portfolio Copilot</h3>
              <p className="text-xs text-cyan-400 font-mono">Portfolio of Mmrk Assistant</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
              }`}>
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-tr-none' 
                  : 'bg-slate-800/80 border border-slate-700/80 text-slate-200 rounded-tl-none'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl rounded-tl-none px-4 py-3 text-sm text-slate-400 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                <span>Thinking...</span>
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSendMessage} className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about Mmrk's projects or engineering experience..."
            className="flex-1 px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500 transition-all"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:scale-105 transition-all disabled:opacity-50"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>

      </div>
    </div>
  );
};
