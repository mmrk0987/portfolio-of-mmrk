import React, { useState, useEffect } from 'react';
import {
  Lock, LogOut, Plus, Trash2, Edit, MessageSquare, Briefcase, UserCheck,
  ShieldAlert, X, Phone, Globe, Check, Settings, User, Cloud
} from 'lucide-react';
import {
  auth, db, googleProvider, isAuthorizedOwner, OperationType, handleFirestoreError
} from '../../services/firebase';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  User as FirebaseUser
} from 'firebase/auth';
import { collection, getDocs, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Project, ContactMessage, UserProfile } from '../../types';
import { initialProjects, initialProfile } from '../../data/mockData';
import { resolveAssetUrl } from '../../utils/assets';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginStateChange: (loggedIn: boolean) => void;
  projects: Project[];
  profile: UserProfile;
  onProjectsUpdate: (projects: Project[]) => void;
  onProfileUpdate: (profile: UserProfile) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isOpen,
  onClose,
  onLoginStateChange,
  projects: externalProjects,
  profile: externalProfile,
  onProjectsUpdate,
  onProfileUpdate
}) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [activeNav, setActiveNav] = useState<'overview' | 'projects' | 'profile' | 'messages' | 'security'>('overview');

  // Phone Auth states
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [phoneAuthStep, setPhoneAuthStep] = useState<'phone' | 'code'>('phone');

  // Data states
  const [projects, setProjects] = useState<Project[]>(externalProjects.length ? externalProjects : initialProjects);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [profile, setProfile] = useState<UserProfile>(externalProfile || initialProfile);

  // Project editing states
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [currentProject, setCurrentProject] = useState<Partial<Project>>({
    title: '',
    summary: '',
    description: '',
    category: 'web',
    techStack: ['React', 'TypeScript'],
    metrics: ['99.9% Uptime'],
    imageUrl: '',
    galleryImages: [],
    githubUrl: '',
    liveUrl: '',
    apkUrl: '',
    featured: false
  });

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    setProjects(externalProjects);
  }, [externalProjects]);

  useEffect(() => {
    setProfile(externalProfile);
  }, [externalProfile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser && !isAuthorizedOwner(currentUser)) {
        await signOut(auth);
        setUser(null);
        onLoginStateChange(false);
        setError('Access denied: Only the authorized portfolio owner account can access the Admin Panel.');
        return;
      }

      setUser(currentUser);
      onLoginStateChange(Boolean(currentUser));
      if (currentUser) {
        fetchAdminData();
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchAdminData = async () => {
    try {
      const projSnap = await getDocs(collection(db, 'projects'));
      if (!projSnap.empty) {
        const fetchedProjects = projSnap.docs
          .map(d => ({ id: d.id, ...d.data() } as Project))
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        setProjects(fetchedProjects);
        onProjectsUpdate(fetchedProjects);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'projects');
    }

    try {
      const msgSnap = await getDocs(collection(db, 'contacts'));
      if (!msgSnap.empty) {
        setMessages(
          msgSnap.docs
            .map(d => ({ id: d.id, ...d.data() } as ContactMessage))
            .sort((a, b) => b.createdAt - a.createdAt)
        );
      }
    } catch (err) {
      console.error('Failed to load contact inquiries:', err);
    }

    try {
      const profileSnap = await getDocs(collection(db, 'profile'));
      if (!profileSnap.empty) {
        const loadedProfile = profileSnap.docs[0].data() as UserProfile;
        setProfile(loadedProfile);
        onProfileUpdate(loadedProfile);
      }
    } catch (err) {
      console.error('Failed to load owner profile:', err);
    }
  };

  // Google Sign In
  const handleGoogleLogin = async () => {
    setError('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedOwner(cred.user)) {
        await signOut(auth);
        setError('Access denied: This Google account is not authorized for admin access.');
        return;
      }
      setSuccessMsg('Successfully signed in with Google!');
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
    }
  };

  // Setup reCAPTCHA and send Phone verification code
  const setupRecaptcha = () => {
    if (!(window as any).recaptchaVerifier) {
      (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
        callback: () => {}
      });
    }
  };

  const handleSendPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      setupRecaptcha();
      const appVerifier = (window as any).recaptchaVerifier;
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
      const confirmation = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      setConfirmationResult(confirmation);
      setPhoneAuthStep('code');
      setSuccessMsg('Verification code sent to your phone.');
    } catch (err: any) {
      setError(err.message || 'Failed to send SMS code.');
    }
  };

  const handleVerifyPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const cred = await confirmationResult.confirm(verificationCode);
      if (!isAuthorizedOwner(cred.user)) {
        await signOut(auth);
        setError('Access denied: This phone number is not authorized as the portfolio owner.');
        return;
      }
      setSuccessMsg('Phone authentication successful!');
    } catch (err: any) {
      setError(err.message || 'Invalid verification code.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setSuccessMsg('Logged out successfully.');
  };

  // Project CRUD operations
  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const rawId = currentProject.id || `proj-${Date.now()}`;
    const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
    const title = (currentProject.title || 'Untitled Project').trim().slice(0, 160);
    const slug = (currentProject.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project').slice(0, 160);

    const newProj: Project = {
      id: safeId,
      title,
      slug,
      category: (currentProject.category as Project['category']) || 'web',
      summary: (currentProject.summary || '').trim().slice(0, 500),
      description: (currentProject.description || '').trim().slice(0, 5000),
      techStack: (currentProject.techStack || []).slice(0, 20),
      metrics: (currentProject.metrics || []).slice(0, 10),
      imageUrl: resolveAssetUrl(currentProject.imageUrl || '/assets/aistudio/Screenshot_20261201_041701_com.android.chrome_7b5bb6e7.jpg').slice(0, 1000),
      galleryImages: (currentProject.galleryImages || []).map(resolveAssetUrl).slice(0, 20),
      githubUrl: (currentProject.githubUrl || '').slice(0, 500),
      liveUrl: (currentProject.liveUrl || '').slice(0, 500),
      apkUrl: (currentProject.apkUrl || '').slice(0, 500),
      featured: !!currentProject.featured,
      order: Math.trunc(currentProject.order ?? projects.length + 1),
      createdAt: Math.trunc(currentProject.createdAt || Date.now())
    };

    try {
      await setDoc(doc(db, 'projects', newProj.id), newProj);
      const updated = currentProject.id
        ? projects.map(p => (p.id === newProj.id ? newProj : p))
        : [newProj, ...projects];
      setProjects(updated);
      onProjectsUpdate(updated);
      setIsEditingProject(false);
      setSuccessMsg('Project saved to Firestore!');
    } catch (err: any) {
      setError('Failed to save project to Firestore. Please verify owner permissions.');
      try {
        handleFirestoreError(err, OperationType.WRITE, `projects/${newProj.id}`);
      } catch {
        // Logged structured Firestore error
      }
    }
  };

  const handleDeleteProject = async (id: string) => {
    setError('');
    try {
      await deleteDoc(doc(db, 'projects', id));
      const updated = projects.filter(p => p.id !== id);
      setProjects(updated);
      onProjectsUpdate(updated);
      setDeleteConfirmId(null);
      setSuccessMsg('Project deleted from Firestore.');
    } catch (err: any) {
      setError('Failed to delete project from Firestore.');
      try {
        handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
      } catch {
        // Logged structured Firestore error
      }
    }
  };

  // Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const sanitizedProfile: UserProfile = {
      ...profile,
      name: profile.name.trim().slice(0, 120),
      title: profile.title.trim().slice(0, 200),
      tagline: profile.tagline.trim().slice(0, 500),
      bio: profile.bio.trim().slice(0, 3000),
      email: profile.email.trim().slice(0, 160),
      phone: profile.phone.trim().slice(0, 40),
      location: profile.location.trim().slice(0, 120),
      avatarUrl: resolveAssetUrl(profile.avatarUrl).slice(0, 1000)
    };
    try {
      await setDoc(doc(db, 'profile', 'ownerProfile'), sanitizedProfile);
      setProfile(sanitizedProfile);
      onProfileUpdate(sanitizedProfile);
      setSuccessMsg('Owner profile updated in Firestore!');
    } catch (err: any) {
      setError('Failed to update profile in Firestore.');
      try {
        handleFirestoreError(err, OperationType.WRITE, 'profile/ownerProfile');
      } catch {
        // Logged structured Firestore error
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div
        className="bg-slate-900 border border-cyan-500/40 rounded-3xl max-w-6xl w-full h-[92vh] flex flex-col shadow-2xl shadow-cyan-500/20 overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 p-0.5">
              <div className="w-full h-full bg-[#0A0F1D] rounded-[10px] flex items-center justify-center">
                <Lock className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Owner Admin & Management Panel</h3>
              <p className="text-xs text-cyan-400 font-mono">
                {user ? `Authenticated as ${user.email || user.phoneNumber || 'Owner'}` : 'Secure Authentication Required'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-full bg-slate-800 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {!user ? (
            <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
              <div className="max-w-md w-full bg-slate-950 p-8 rounded-3xl border border-slate-800 shadow-2xl">
                <div className="text-center mb-8">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-4">
                    <UserCheck className="w-7 h-7" />
                  </div>
                  <h4 className="text-2xl font-bold text-white mb-2">Portfolio Owner Sign-In</h4>
                  <p className="text-slate-400 text-sm">Select your authorized authentication method to access secure portfolio management.</p>
                </div>

                {error && (
                  <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-3">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-3">
                    <Check className="w-5 h-5 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <div className="space-y-6">
                  {/* Google Auth Button */}
                  <button
                    onClick={handleGoogleLogin}
                    className="w-full py-3.5 px-4 rounded-xl bg-white text-slate-900 font-semibold flex items-center justify-center gap-3 hover:bg-slate-100 transition-all shadow-lg"
                  >
                    <Globe className="w-5 h-5 text-blue-600" />
                    <span>Sign in with Google</span>
                  </button>

                  <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t border-slate-800"></div>
                    <span className="flex-shrink mx-4 text-xs font-mono text-slate-500 uppercase">Or Phone / SMS</span>
                    <div className="flex-grow border-t border-slate-800"></div>
                  </div>

                  {/* Phone Auth Form */}
                  {phoneAuthStep === 'phone' ? (
                    <form onSubmit={handleSendPhoneCode} className="space-y-4">
                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Phone Number</label>
                        <input
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="+880 1606-665209"
                          className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 hover:scale-[1.01] transition-all"
                      >
                        <Phone className="w-4 h-4" />
                        <span>Send SMS Verification Code</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyPhoneCode} className="space-y-4">
                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">Enter 6-digit Code</label>
                        <input
                          type="text"
                          required
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value)}
                          placeholder="123456"
                          className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500 text-center tracking-widest font-mono text-lg"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-500 text-white font-semibold shadow-lg shadow-cyan-500/20 hover:scale-[1.01] transition-all"
                      >
                        Verify & Sign In
                      </button>
                    </form>
                  )}
                  <div id="recaptcha-container"></div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Sidebar Navigation */}
              <div className="w-full md:w-64 bg-slate-950 border-r border-slate-800 p-4 flex md:flex-col justify-between overflow-x-auto md:overflow-x-visible">
                <div className="flex md:flex-col gap-1 w-full">
                  <button
                    onClick={() => setActiveNav('overview')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeNav === 'overview'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Globe className="w-4 h-4" />
                    <span>Overview</span>
                  </button>

                  <button
                    onClick={() => setActiveNav('projects')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeNav === 'projects'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>Projects ({projects.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveNav('profile')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeNav === 'profile'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    <span>Owner Profile</span>
                  </button>

                  <button
                    onClick={() => setActiveNav('messages')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeNav === 'messages'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Inquiries ({messages.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveNav('security')}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeNav === 'security'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    <span>Security & Hosting</span>
                  </button>
                </div>

                <div className="hidden md:block pt-4 border-t border-slate-800">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all border border-red-500/20"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              {/* Main Panel Area */}
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">

                {error && (
                  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                      <span>{error}</span>
                    </div>
                    <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
                  </div>
                )}

                {successMsg && (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Check className="w-5 h-5 shrink-0" />
                      <span>{successMsg}</span>
                    </div>
                    <button onClick={() => setSuccessMsg('')}><X className="w-4 h-4" /></button>
                  </div>
                )}

                {/* OVERVIEW TAB */}
                {activeNav === 'overview' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-2xl font-bold text-white mb-1">Dashboard Overview</h4>
                      <p className="text-slate-400 text-sm">Welcome back, Md Mahfujur Rahman Khan. Here is your portfolio health and activity summary.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800">
                        <span className="text-xs font-mono text-cyan-400 uppercase block mb-1">Total Projects</span>
                        <span className="text-3xl font-extrabold text-white">{projects.length}</span>
                        <span className="text-xs text-slate-500 block mt-1">Across Web, Android, AI & Power</span>
                      </div>
                      <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800">
                        <span className="text-xs font-mono text-cyan-400 uppercase block mb-1">Contact Inquiries</span>
                        <span className="text-3xl font-extrabold text-white">{messages.length}</span>
                        <span className="text-xs text-slate-500 block mt-1">Stored in Cloud Firestore</span>
                      </div>
                      <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800">
                        <span className="text-xs font-mono text-cyan-400 uppercase block mb-1">Auth Status</span>
                        <span className="text-lg font-bold text-emerald-400 flex items-center gap-2 mt-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                          Verified Owner
                        </span>
                        <span className="text-xs text-slate-500 block mt-1">Spark Free Hosting Ready</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* PROJECTS TAB */}
                {activeNav === 'projects' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-2xl font-bold text-white mb-1">Portfolio Project Management</h4>
                        <p className="text-slate-400 text-sm">Add, edit, reorder, and manage all your verified engineering & software projects.</p>
                      </div>
                      <button
                        onClick={() => {
                          setCurrentProject({
                            title: '',
                            summary: '',
                            description: '',
                            category: 'web',
                            techStack: ['React', 'TypeScript'],
                            metrics: ['99.9% Uptime'],
                            imageUrl: '',
                            galleryImages: [],
                            githubUrl: '',
                            liveUrl: '',
                            apkUrl: '',
                            featured: false,
                            order: projects.length + 1
                          });
                          setIsEditingProject(true);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium text-sm flex items-center gap-2 shadow-lg shadow-cyan-500/20 hover:scale-105 transition-all"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add New Project</span>
                      </button>
                    </div>

                    {isEditingProject ? (
                      <form onSubmit={handleSaveProject} className="bg-slate-950 p-6 rounded-3xl border border-slate-800 space-y-6">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                          <h5 className="font-bold text-white text-lg">{currentProject.id ? 'Edit Project' : 'Create New Project'}</h5>
                          <button type="button" onClick={() => setIsEditingProject(false)}><X className="w-5 h-5 text-slate-400 hover:text-white" /></button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Project Title *</label>
                            <input
                              type="text"
                              required
                              value={currentProject.title || ''}
                              onChange={(e) => setCurrentProject({ ...currentProject, title: e.target.value })}
                              placeholder="e.g. Car Hisab App"
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Category *</label>
                            <select
                              value={currentProject.category || 'web'}
                              onChange={(e) => setCurrentProject({ ...currentProject, category: e.target.value as any })}
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            >
                              <option value="web">Website & Full-Stack</option>
                              <option value="android">Android Application</option>
                              <option value="ai">AI / ML System</option>
                              <option value="engineering">Power Generation Engineering</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Short Summary *</label>
                          <input
                            type="text"
                            required
                            value={currentProject.summary || ''}
                            onChange={(e) => setCurrentProject({ ...currentProject, summary: e.target.value })}
                            placeholder="Brief 1-sentence overview"
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Detailed Description *</label>
                          <textarea
                            rows={4}
                            required
                            value={currentProject.description || ''}
                            onChange={(e) => setCurrentProject({ ...currentProject, description: e.target.value })}
                            placeholder="Detailed project explanation and engineering architecture..."
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Cover Image URL *</label>
                            <input
                              type="text"
                              required
                              value={currentProject.imageUrl || ''}
                              onChange={(e) => setCurrentProject({ ...currentProject, imageUrl: e.target.value })}
                              placeholder="/assets/aistudio/... or https://"
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Tech Stack (comma separated)</label>
                            <input
                              type="text"
                              value={currentProject.techStack?.join(', ') || ''}
                              onChange={(e) => setCurrentProject({ ...currentProject, techStack: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                              placeholder="React, TypeScript, Firebase"
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">GitHub URL</label>
                            <input
                              type="text"
                              value={currentProject.githubUrl || ''}
                              onChange={(e) => setCurrentProject({ ...currentProject, githubUrl: e.target.value })}
                              placeholder="https://github.com/..."
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Live Demo URL</label>
                            <input
                              type="text"
                              value={currentProject.liveUrl || ''}
                              onChange={(e) => setCurrentProject({ ...currentProject, liveUrl: e.target.value })}
                              placeholder="https://example.com"
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">APK / Download URL</label>
                            <input
                              type="text"
                              value={currentProject.apkUrl || ''}
                              onChange={(e) => setCurrentProject({ ...currentProject, apkUrl: e.target.value })}
                              placeholder="https://example.com/app.apk"
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-6 pt-2">
                          <label className="flex items-center gap-2 cursor-pointer text-sm text-white">
                            <input
                              type="checkbox"
                              checked={!!currentProject.featured}
                              onChange={(e) => setCurrentProject({ ...currentProject, featured: e.target.checked })}
                              className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-cyan-500 focus:ring-0"
                            />
                            <span>Featured on Homepage</span>
                          </label>
                        </div>

                        <div className="flex items-center gap-4 pt-4 border-t border-slate-800">
                          <button
                            type="submit"
                            className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20"
                          >
                            Save Project
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsEditingProject(false)}
                            className="px-6 py-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm hover:bg-slate-700"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-4">
                        {projects.map((proj) => (
                          <div key={proj.id} className="p-4 sm:p-6 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <img src={resolveAssetUrl(proj.imageUrl)} alt={proj.title} className="w-16 h-16 rounded-xl object-cover shrink-0" />
                              <div>
                                <div className="flex items-center gap-2">
                                  <h5 className="font-bold text-white text-base">{proj.title}</h5>
                                  {proj.featured && <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">Featured</span>}
                                </div>
                                <span className="text-xs text-cyan-400 font-mono uppercase tracking-wider">{proj.category}</span>
                                <p className="text-slate-400 text-xs mt-1 line-clamp-1">{proj.summary}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                              <button
                                onClick={() => {
                                  setCurrentProject(proj);
                                  setIsEditingProject(true);
                                }}
                                className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-sm font-medium hover:text-white flex items-center gap-1.5"
                              >
                                <Edit className="w-4 h-4 text-cyan-400" />
                                <span>Edit</span>
                              </button>

                              {deleteConfirmId === proj.id ? (
                                <div className="flex items-center gap-1 bg-red-500/20 border border-red-500/40 p-1 rounded-xl">
                                  <button
                                    onClick={() => handleDeleteProject(proj.id)}
                                    className="px-3 py-1 bg-red-600 text-white text-xs font-bold rounded-lg"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => setDeleteConfirmId(null)}
                                    className="px-2 py-1 text-slate-300 text-xs hover:text-white"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setDeleteConfirmId(proj.id)}
                                  className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20"
                                  title="Delete Project"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* OWNER PROFILE TAB */}
                {activeNav === 'profile' && (
                  <form onSubmit={handleSaveProfile} className="space-y-6">
                    <div>
                      <h4 className="text-2xl font-bold text-white mb-1">Owner Profile Settings</h4>
                      <p className="text-slate-400 text-sm">Update your public portfolio profile information instantly.</p>
                    </div>

                    <div className="bg-slate-950 p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Display Name</label>
                          <input
                            type="text"
                            value={profile.name}
                            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Professional Title</label>
                          <input
                            type="text"
                            value={profile.title}
                            onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Tagline</label>
                        <input
                          type="text"
                          value={profile.tagline}
                          onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Full Bio / About</label>
                        <textarea
                          rows={4}
                          value={profile.bio}
                          onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                          className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm resize-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Email Address</label>
                          <input
                            type="email"
                            value={profile.email}
                            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Phone Number</label>
                          <input
                            type="text"
                            value={profile.phone}
                            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20"
                      >
                        Save Owner Profile
                      </button>
                    </div>
                  </form>
                )}

                {/* MESSAGES TAB */}
                {activeNav === 'messages' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-2xl font-bold text-white mb-1">Contact Inquiries Inbox</h4>
                      <p className="text-slate-400 text-sm">Messages submitted through your portfolio contact form.</p>
                    </div>

                    <div className="space-y-4">
                      {messages.length === 0 ? (
                        <div className="py-16 text-center bg-slate-950 rounded-3xl border border-slate-800 text-slate-500 text-sm">
                          No messages received yet.
                        </div>
                      ) : (
                        messages.map((msg, idx) => (
                          <div key={msg.id || idx} className="p-6 rounded-3xl bg-slate-950 border border-slate-800 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white text-base">{msg.name}</span>
                              <span className="text-xs text-cyan-400 font-mono">{new Date(msg.createdAt).toLocaleString()}</span>
                            </div>
                            <div className="text-xs font-mono text-slate-400 flex items-center gap-4">
                              <span>Email: {msg.email}</span>
                              {msg.subject && <span>Subject: {msg.subject}</span>}
                            </div>
                            <p className="text-slate-200 text-sm bg-slate-900/60 p-4 rounded-xl border border-slate-800">{msg.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* SECURITY & HOSTING TAB */}
                {activeNav === 'security' && (
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-2xl font-bold text-white mb-1">Security & Free Firebase Hosting</h4>
                      <p className="text-slate-400 text-sm">Manage Firebase Auth access rules and static Spark-plan hosting configuration.</p>
                    </div>

                    <div className="bg-slate-950 p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
                      <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900 border border-slate-800">
                        <div>
                          <span className="font-bold text-white block text-sm">Current Owner UID</span>
                          <span className="text-xs font-mono text-cyan-400">{user?.uid || 'Unknown'}</span>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-mono border border-emerald-500/30">Verified Owner</span>
                      </div>

                      <div className="p-4 rounded-2xl bg-cyan-500/5 border border-cyan-500/25 space-y-2">
                        <div className="flex items-center gap-2 text-cyan-300 font-semibold text-sm">
                          <Cloud className="w-4 h-4" />
                          <span>Static Firebase Hosting (Spark Plan — No Billing Required)</span>
                        </div>
                        <p className="text-slate-300 text-xs leading-relaxed">
                          This app is configured with <code className="text-cyan-300">firebase.json</code> and <code className="text-cyan-300">.firebaserc</code> for static SPA hosting on project <code className="text-cyan-300">gen-lang-client-0586911943</code>. Build with <code className="text-cyan-300">npm run build:hosting</code> and deploy with <code className="text-cyan-300">firebase deploy --only hosting</code> without enabling Cloud Billing.
                        </p>
                      </div>

                      <div className="space-y-2">
                        <h5 className="font-bold text-white text-sm">Firestore Security Rules</h5>
                        <p className="text-slate-400 text-xs leading-relaxed">
                          Deployed rules enforce verified owner checks (<code className="text-slate-300">email_verified == true</code>) and strict schema validation for <code className="text-slate-300">projects</code>, <code className="text-slate-300">profile</code>, and <code className="text-slate-300">contacts</code>.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
