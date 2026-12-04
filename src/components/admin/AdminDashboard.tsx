import React, { useState, useEffect, useRef } from 'react';
import {
  Lock, LogOut, Plus, Trash2, Edit, MessageSquare, Briefcase, UserCheck,
  ShieldAlert, X, Phone, Globe, Check, Settings, User, Cloud,
  Upload, Image as ImageIcon, ExternalLink, Loader2, Link2, ArrowUp, ArrowDown,
  ArrowLeft, ArrowRight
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
import { collection, getDocs, getDoc, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { Project, ContactMessage, UserProfile } from '../../types';
import { initialProjects, initialProfile } from '../../data/mockData';
import { resolveAssetUrl, normalizeExternalUrl } from '../../utils/assets';
import { processImageFileForUpload } from '../../utils/imageUpload';
import { writeCachedProjects, writeCachedProfile } from '../../utils/portfolioCache';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginStateChange: (loggedIn: boolean) => void;
  projects: Project[];
  profile: UserProfile;
  onProjectsUpdate: (projects: Project[]) => void;
  onProfileUpdate: (profile: UserProfile) => void;
}

function sortProjectsByOrder(list: Project[]): Project[] {
  return [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

function sanitizeProjectForFirestore(proj: Partial<Project>, fallbackOrder: number): Project {
  const rawId = (proj.id || `proj-${Date.now()}`).trim();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `proj-${Date.now()}`;
  const title = (proj.title || 'Untitled Project').trim().slice(0, 160);
  const rawSlug = (proj.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project');
  const slug = rawSlug.slice(0, 160);

  return {
    id: safeId,
    title,
    slug,
    category: (proj.category as Project['category']) || 'web',
    summary: (proj.summary || '').trim().slice(0, 500),
    description: (proj.description || '').trim().slice(0, 5000),
    techStack: (proj.techStack || []).map(s => s.trim().slice(0, 100)).filter(Boolean).slice(0, 20),
    metrics: (proj.metrics || []).map(s => s.trim().slice(0, 200)).filter(Boolean).slice(0, 10),
    imageUrl: resolveAssetUrl(proj.imageUrl || '').slice(0, 350000),
    galleryImages: (proj.galleryImages || [])
      .map(resolveAssetUrl)
      .filter(Boolean)
      .slice(0, 10)
      .map(img => img.slice(0, 350000)),
    githubUrl: normalizeExternalUrl(proj.githubUrl).slice(0, 1000),
    liveUrl: normalizeExternalUrl(proj.liveUrl).slice(0, 1000),
    apkUrl: normalizeExternalUrl(proj.apkUrl).slice(0, 1000),
    featured: Boolean(proj.featured),
    order: Math.trunc(Number.isFinite(Number(proj.order)) ? Number(proj.order) : fallbackOrder),
    createdAt: Math.trunc(Number.isFinite(Number(proj.createdAt)) ? Number(proj.createdAt) : Date.now())
  };
}

function sanitizeProfileForFirestore(raw: UserProfile): UserProfile {
  return {
    name: (raw.name || initialProfile.name).trim().slice(0, 120),
    title: (raw.title || initialProfile.title).trim().slice(0, 200),
    tagline: (raw.tagline || initialProfile.tagline).trim().slice(0, 500),
    bio: (raw.bio || initialProfile.bio).trim().slice(0, 3000),
    location: (raw.location || '').trim().slice(0, 120),
    email: (raw.email || initialProfile.email).trim().slice(0, 160),
    phone: (raw.phone || '').trim().slice(0, 40),
    github: normalizeExternalUrl(raw.github).slice(0, 1000),
    linkedin: normalizeExternalUrl(raw.linkedin).slice(0, 1000),
    twitter: normalizeExternalUrl(raw.twitter).slice(0, 1000),
    facebook: normalizeExternalUrl(raw.facebook).slice(0, 1000),
    youtube: normalizeExternalUrl(raw.youtube).slice(0, 1000),
    website: normalizeExternalUrl(raw.website).slice(0, 1000),
    avatarUrl: resolveAssetUrl(raw.avatarUrl).slice(0, 350000),
    resumeUrl: normalizeExternalUrl(raw.resumeUrl).slice(0, 1000),
    skills: (raw.skills || []).map(s => s.trim().slice(0, 120)).filter(Boolean).slice(0, 30),
    services: (raw.services || []).map(s => s.trim().slice(0, 200)).filter(Boolean).slice(0, 20)
  };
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
  const [projects, setProjects] = useState<Project[]>(externalProjects);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [profile, setProfile] = useState<UserProfile>({ ...initialProfile, ...externalProfile });
  const [skillsText, setSkillsText] = useState((externalProfile.skills || initialProfile.skills).join(', '));
  const [servicesText, setServicesText] = useState((externalProfile.services || initialProfile.services).join(', '));

  // Project editing states
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [editingExistingId, setEditingExistingId] = useState<string | null>(null);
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
  const [techStackText, setTechStackText] = useState('React, TypeScript');
  const [metricsText, setMetricsText] = useState('99.9% Uptime');
  const [showAvatarUrlInput, setShowAvatarUrlInput] = useState(false);

  // Loading & drag states
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [isDraggingGallery, setIsDraggingGallery] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProjects(externalProjects);
  }, [externalProjects]);

  useEffect(() => {
    const merged = { ...initialProfile, ...externalProfile };
    setProfile(merged);
    setSkillsText((merged.skills || []).join(', '));
    setServicesText((merged.services || []).join(', '));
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
      if (currentUser && isOpen) {
        await fetchAdminData();
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isOpen && user) {
      fetchAdminData();
    }
  }, [isOpen, user?.uid]);

  const ensurePortfolioSeededFlag = async () => {
    try {
      await setDoc(doc(db, 'settings', 'portfolio'), {
        projectsSeeded: true,
        updatedAt: Date.now()
      });
    } catch (err) {
      console.warn('Could not update portfolio settings flag:', err);
    }
  };

  const fetchAdminData = async () => {
    let isSeeded = false;
    try {
      const settingsSnap = await getDoc(doc(db, 'settings', 'portfolio'));
      isSeeded = settingsSnap.exists() && Boolean(settingsSnap.data()?.projectsSeeded);
    } catch (err) {
      console.warn('Failed to load portfolio settings:', err);
    }

    try {
      const projSnap = await getDocs(collection(db, 'projects'));
      if (projSnap.empty && !isSeeded) {
        // First time owner logs in: seed initial projects so edit/delete operates on real Firestore docs
        const seededList: Project[] = [];
        for (let i = 0; i < initialProjects.length; i++) {
          const cleanProj = sanitizeProjectForFirestore(initialProjects[i], i + 1);
          await setDoc(doc(db, 'projects', cleanProj.id), cleanProj);
          seededList.push(cleanProj);
        }
        await ensurePortfolioSeededFlag();
        const sorted = sortProjectsByOrder(seededList);
        setProjects(sorted);
        onProjectsUpdate(sorted);
        writeCachedProjects(sorted, true);
      } else {
        const fetchedProjects = sortProjectsByOrder(
          projSnap.docs.map(d => ({ id: d.id, ...d.data() } as Project))
        );
        if (!isSeeded && fetchedProjects.length > 0) {
          await ensurePortfolioSeededFlag();
        }
        setProjects(fetchedProjects);
        onProjectsUpdate(fetchedProjects);
        writeCachedProjects(fetchedProjects, true);
      }
    } catch (err) {
      setError('Failed to load projects from Firestore. Please check permissions.');
      try {
        handleFirestoreError(err, OperationType.LIST, 'projects');
      } catch {
        // Logged structured Firestore error
      }
    }

    try {
      const msgSnap = await getDocs(collection(db, 'contacts'));
      setMessages(
        msgSnap.docs
          .map(d => ({ id: d.id, ...d.data() } as ContactMessage))
          .sort((a, b) => b.createdAt - a.createdAt)
      );
    } catch (err) {
      console.error('Failed to load contact inquiries:', err);
    }

    try {
      const ownerProfileSnap = await getDoc(doc(db, 'profile', 'ownerProfile'));
      if (ownerProfileSnap.exists()) {
        const loadedProfile = { ...initialProfile, ...(ownerProfileSnap.data() as UserProfile) };
        setProfile(loadedProfile);
        setSkillsText((loadedProfile.skills || []).join(', '));
        setServicesText((loadedProfile.services || []).join(', '));
        onProfileUpdate(loadedProfile);
        writeCachedProfile(loadedProfile);
      } else {
        const profileSnap = await getDocs(collection(db, 'profile'));
        if (!profileSnap.empty) {
          const loadedProfile = { ...initialProfile, ...(profileSnap.docs[0].data() as UserProfile) };
          setProfile(loadedProfile);
          setSkillsText((loadedProfile.skills || []).join(', '));
          setServicesText((loadedProfile.services || []).join(', '));
          onProfileUpdate(loadedProfile);
          writeCachedProfile(loadedProfile);
        }
      }
    } catch (err) {
      console.error('Failed to load owner profile:', err);
    }
  };

  // Google Sign In
  const handleGoogleLogin = async () => {
    setError('');
    setSuccessMsg('');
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

  // Image Upload Handlers
  const handleCoverFileSelect = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    setError('');
    setIsUploadingCover(true);
    try {
      const dataUrl = await processImageFileForUpload(files[0], {
        maxDimension: 1200,
        targetMaxChars: 140000
      });
      setCurrentProject(prev => ({ ...prev, imageUrl: dataUrl }));
    } catch (err: any) {
      setError(err.message || 'Failed to process cover image.');
    } finally {
      setIsUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleGalleryFilesSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    const existingCount = (currentProject.galleryImages || []).length;
    const remainingSlots = Math.max(0, 8 - existingCount);
    if (remainingSlots === 0) {
      setError('Maximum 8 screenshots allowed per project. Remove one before uploading more.');
      return;
    }

    const fileArray = Array.from(files);
    const selectedFiles = fileArray.slice(0, remainingSlots);
    const skippedCount = fileArray.length - selectedFiles.length;

    setIsUploadingGallery(true);
    try {
      const uploaded: string[] = [];
      for (const file of selectedFiles) {
        const dataUrl = await processImageFileForUpload(file, {
          maxDimension: 1000,
          targetMaxChars: 75000
        });
        uploaded.push(dataUrl);
      }
      setCurrentProject(prev => ({
        ...prev,
        galleryImages: [...(prev.galleryImages || []), ...uploaded].slice(0, 8)
      }));
      if (skippedCount > 0) {
        setError(`Added ${uploaded.length} screenshot(s). ${skippedCount} skipped because the maximum is 8 screenshots.`);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to process screenshot file(s).');
    } finally {
      setIsUploadingGallery(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleMoveGalleryImage = (index: number, direction: 'left' | 'right') => {
    setCurrentProject(prev => {
      const list = [...(prev.galleryImages || [])];
      const targetIndex = direction === 'left' ? index - 1 : index + 1;
      if (index < 0 || targetIndex < 0 || targetIndex >= list.length) {
        return prev;
      }
      const temp = list[index];
      list[index] = list[targetIndex];
      list[targetIndex] = temp;
      return { ...prev, galleryImages: list };
    });
  };

  const handleAvatarFileSelect = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    setError('');
    setIsUploadingAvatar(true);
    try {
      const dataUrl = await processImageFileForUpload(files[0], {
        maxDimension: 600,
        targetMaxChars: 100000
      });
      setProfile(prev => ({ ...prev, avatarUrl: dataUrl }));
      setShowAvatarUrlInput(false);
    } catch (err: any) {
      setError(err.message || 'Failed to process avatar image.');
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const openNewProjectForm = () => {
    setError('');
    setSuccessMsg('');
    const maxOrder = projects.reduce((max, p) => Math.max(max, p.order || 0), 0);
    setEditingExistingId(null);
    setCurrentProject({
      title: '',
      slug: '',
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
      order: maxOrder + 1
    });
    setTechStackText('React, TypeScript');
    setMetricsText('99.9% Uptime');
    setIsDraggingCover(false);
    setIsDraggingGallery(false);
    setIsEditingProject(true);
  };

  const openEditProjectForm = (proj: Project) => {
    setError('');
    setSuccessMsg('');
    setEditingExistingId(proj.id);
    setCurrentProject({ ...proj });
    setTechStackText((proj.techStack || []).join(', '));
    setMetricsText((proj.metrics || []).join(', '));
    setIsDraggingCover(false);
    setIsDraggingGallery(false);
    setIsEditingProject(true);
  };

  // Project CRUD operations
  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const parsedTech = techStackText.split(',').map(s => s.trim()).filter(Boolean);
    const parsedMetrics = metricsText.split(',').map(s => s.trim()).filter(Boolean);

    if (!currentProject.title?.trim()) {
      setError('Project title is required.');
      return;
    }
    if (!currentProject.summary?.trim()) {
      setError('Short summary is required.');
      return;
    }
    if (!currentProject.description?.trim()) {
      setError('Detailed description is required.');
      return;
    }
    if (!currentProject.imageUrl?.trim()) {
      setError('Please upload a cover image file.');
      return;
    }

    const newProj = sanitizeProjectForFirestore(
      {
        ...currentProject,
        id: editingExistingId || currentProject.id,
        techStack: parsedTech,
        metrics: parsedMetrics
      },
      projects.length + 1
    );

    const payloadBytes = new Blob([JSON.stringify(newProj)]).size;
    if (payloadBytes > 950000) {
      setError('Project images are too large combined. Please remove some gallery screenshots or use smaller images.');
      return;
    }

    setIsSavingProject(true);
    try {
      await setDoc(doc(db, 'projects', newProj.id), newProj);
      await ensurePortfolioSeededFlag();

      const updated = sortProjectsByOrder(
        editingExistingId
          ? projects.map(p => (p.id === newProj.id ? newProj : p))
          : [...projects.filter(p => p.id !== newProj.id), newProj]
      );
      setProjects(updated);
      onProjectsUpdate(updated);
      setIsEditingProject(false);
      setEditingExistingId(null);
      setSuccessMsg(editingExistingId ? 'Project updated successfully!' : 'New project added to portfolio!');
    } catch (err: any) {
      setError(`Failed to save project: ${err?.message || 'Please verify owner permissions.'}`);
      try {
        handleFirestoreError(err, OperationType.WRITE, `projects/${newProj.id}`);
      } catch {
        // Logged structured Firestore error
      }
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setError('');
    setSuccessMsg('');
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'projects', id));
      await ensurePortfolioSeededFlag();
      const updated = sortProjectsByOrder(projects.filter(p => p.id !== id));
      setProjects(updated);
      onProjectsUpdate(updated);
      setDeleteConfirmId(null);
      setSuccessMsg('Project deleted successfully.');
    } catch (err: any) {
      setError(`Failed to delete project: ${err?.message || 'Permission denied.'}`);
      try {
        handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
      } catch {
        // Logged structured Firestore error
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleMoveProjectOrder = async (proj: Project, direction: 'up' | 'down') => {
    const sorted = sortProjectsByOrder(projects);
    const index = sorted.findIndex(p => p.id === proj.id);
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || swapIndex < 0 || swapIndex >= sorted.length) return;

    const currentItem = sorted[index];
    const targetItem = sorted[swapIndex];
    const currentOrder = currentItem.order ?? index + 1;
    const targetOrder = targetItem.order ?? swapIndex + 1;
    const finalCurrentOrder = currentOrder === targetOrder ? (direction === 'up' ? targetOrder - 1 : targetOrder + 1) : targetOrder;
    const finalTargetOrder = currentOrder === targetOrder ? targetOrder : currentOrder;

    const updatedCurrent = sanitizeProjectForFirestore({ ...currentItem, order: finalCurrentOrder }, finalCurrentOrder);
    const updatedTarget = sanitizeProjectForFirestore({ ...targetItem, order: finalTargetOrder }, finalTargetOrder);

    try {
      await setDoc(doc(db, 'projects', updatedCurrent.id), updatedCurrent);
      await setDoc(doc(db, 'projects', updatedTarget.id), updatedTarget);
      await ensurePortfolioSeededFlag();
      const nextList = sortProjectsByOrder(
        sorted.map(p => {
          if (p.id === updatedCurrent.id) return updatedCurrent;
          if (p.id === updatedTarget.id) return updatedTarget;
          return p;
        })
      );
      setProjects(nextList);
      onProjectsUpdate(nextList);
      setSuccessMsg('Project display order updated.');
    } catch (err: any) {
      setError(`Failed to reorder projects: ${err?.message || 'Permission denied.'}`);
    }
  };

  // Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsSavingProfile(true);

    const parsedSkills = skillsText.split(',').map(s => s.trim()).filter(Boolean);
    const parsedServices = servicesText.split(',').map(s => s.trim()).filter(Boolean);

    const sanitizedProfile = sanitizeProfileForFirestore({
      ...profile,
      skills: parsedSkills,
      services: parsedServices
    });

    try {
      await setDoc(doc(db, 'profile', 'ownerProfile'), sanitizedProfile);
      setProfile(sanitizedProfile);
      onProfileUpdate(sanitizedProfile);
      setSuccessMsg('Owner profile & portfolio links saved!');
    } catch (err: any) {
      setError(`Failed to update profile: ${err?.message || 'Permission denied.'}`);
      try {
        handleFirestoreError(err, OperationType.WRITE, 'profile/ownerProfile');
      } catch {
        // Logged structured Firestore error
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Contact Inquiry Actions
  const handleDeleteMessage = async (id?: string) => {
    if (!id) return;
    try {
      await deleteDoc(doc(db, 'contacts', id));
      setMessages(prev => prev.filter(m => m.id !== id));
      setSuccessMsg('Inquiry deleted.');
    } catch (err: any) {
      setError(`Failed to delete inquiry: ${err?.message || 'Error'}`);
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
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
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
          <div className="flex items-center gap-2">
            {user && (
              <button
                onClick={handleLogout}
                className="md:hidden p-2.5 rounded-full bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2.5 rounded-full bg-slate-800 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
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
              <div className="w-full md:w-64 bg-slate-950 border-b md:border-b-0 md:border-r border-slate-800 p-3 md:p-4 flex md:flex-col justify-between overflow-x-auto md:overflow-x-visible shrink-0">
                <div className="flex md:flex-col gap-1 w-full">
                  <button
                    onClick={() => { setActiveNav('overview'); setIsEditingProject(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                      activeNav === 'overview'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Globe className="w-4 h-4 shrink-0" />
                    <span>Overview</span>
                  </button>

                  <button
                    onClick={() => { setActiveNav('projects'); setIsEditingProject(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                      activeNav === 'projects'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Briefcase className="w-4 h-4 shrink-0" />
                    <span>Projects ({projects.length})</span>
                  </button>

                  <button
                    onClick={() => { setActiveNav('profile'); setIsEditingProject(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                      activeNav === 'profile'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <User className="w-4 h-4 shrink-0" />
                    <span>Profile & Links</span>
                  </button>

                  <button
                    onClick={() => { setActiveNav('messages'); setIsEditingProject(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                      activeNav === 'messages'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>Inquiries ({messages.length})</span>
                  </button>

                  <button
                    onClick={() => { setActiveNav('security'); setIsEditingProject(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                      activeNav === 'security'
                        ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Settings className="w-4 h-4 shrink-0" />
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

              {/* Right Column: Sticky Notification + Scrollable Content */}
              <div className="flex-1 flex flex-col overflow-hidden">
                {(error || successMsg) && (
                  <div className="px-6 pt-4 shrink-0 space-y-2">
                    {error && (
                      <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-sm flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <ShieldAlert className="w-5 h-5 shrink-0 text-red-400" />
                          <span>{error}</span>
                        </div>
                        <button onClick={() => setError('')} className="text-red-300 hover:text-white"><X className="w-4 h-4" /></button>
                      </div>
                    )}
                    {successMsg && (
                      <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-sm flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Check className="w-5 h-5 shrink-0 text-emerald-400" />
                          <span>{successMsg}</span>
                        </div>
                        <button onClick={() => setSuccessMsg('')} className="text-emerald-300 hover:text-white"><X className="w-4 h-4" /></button>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">

                  {/* OVERVIEW TAB */}
                  {activeNav === 'overview' && (
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-2xl font-bold text-white mb-1">Dashboard Overview</h4>
                        <p className="text-slate-400 text-sm">Welcome back, {profile.name}. Here is your portfolio health and activity summary.</p>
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

                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => { setActiveNav('projects'); openNewProjectForm(); }}
                          className="px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-cyan-500/20"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add New Project</span>
                        </button>
                        <button
                          onClick={() => setActiveNav('profile')}
                          className="px-5 py-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm font-semibold flex items-center gap-2 hover:border-cyan-500/40"
                        >
                          <Link2 className="w-4 h-4 text-cyan-400" />
                          <span>Edit My Portfolio Links</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* PROJECTS TAB */}
                  {activeNav === 'projects' && (
                    <div className="space-y-6">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <h4 className="text-2xl font-bold text-white mb-1">Portfolio Project Management</h4>
                          <p className="text-slate-400 text-sm">Add, edit, upload screenshots, manage demo links, or delete projects.</p>
                        </div>
                        {!isEditingProject && (
                          <button
                            onClick={openNewProjectForm}
                            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium text-sm flex items-center gap-2 shadow-lg shadow-cyan-500/20 hover:scale-105 transition-all"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add New Project</span>
                          </button>
                        )}
                      </div>

                      {isEditingProject ? (
                        <form onSubmit={handleSaveProject} className="bg-slate-950 p-6 rounded-3xl border border-slate-800 space-y-6">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                            <h5 className="font-bold text-white text-lg">
                              {editingExistingId ? 'Edit Project' : 'Create New Project'}
                            </h5>
                            <button
                              type="button"
                              onClick={() => { setIsEditingProject(false); setEditingExistingId(null); }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                            <div className="sm:col-span-1">
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Project Title *</label>
                              <input
                                type="text"
                                required
                                value={currentProject.title || ''}
                                onChange={(e) => setCurrentProject({ ...currentProject, title: e.target.value })}
                                placeholder="e.g. Car Hisab App"
                                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Category *</label>
                              <select
                                value={currentProject.category || 'web'}
                                onChange={(e) => setCurrentProject({ ...currentProject, category: e.target.value as any })}
                                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                              >
                                <option value="web">Website & Full-Stack</option>
                                <option value="android">Android Application</option>
                                <option value="ai">AI / ML System</option>
                                <option value="engineering">Power Generation Engineering</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Display Order</label>
                              <input
                                type="number"
                                min={1}
                                value={currentProject.order ?? 1}
                                onChange={(e) => setCurrentProject({ ...currentProject, order: parseInt(e.target.value, 10) || 1 })}
                                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                              />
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
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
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
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm resize-none focus:outline-none focus:border-cyan-500"
                            />
                          </div>

                          {/* Cover Image Upload (File Only) */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <label className="block text-xs font-mono text-slate-400 uppercase">Cover Image * (File Upload)</label>
                              <span className="text-xs text-slate-500">PNG, JPG, WEBP, GIF</span>
                            </div>

                            <input
                              ref={coverInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleCoverFileSelect(e.target.files)}
                            />

                            <div
                              onDragEnter={(e) => {
                                e.preventDefault();
                                setIsDraggingCover(true);
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setIsDraggingCover(true);
                              }}
                              onDragLeave={(e) => {
                                e.preventDefault();
                                setIsDraggingCover(false);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                setIsDraggingCover(false);
                                handleCoverFileSelect(e.dataTransfer.files);
                              }}
                              className={`p-4 rounded-2xl border-2 border-dashed transition-colors ${
                                isDraggingCover
                                  ? 'bg-cyan-500/10 border-cyan-400'
                                  : 'bg-slate-900/80 border-slate-700 hover:border-cyan-500/60'
                              }`}
                            >
                              {currentProject.imageUrl ? (
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                  <img
                                    src={resolveAssetUrl(currentProject.imageUrl)}
                                    alt="Cover preview"
                                    className="w-full sm:w-44 h-28 rounded-xl object-cover border border-slate-700 bg-slate-950"
                                  />
                                  <div className="flex-1 text-center sm:text-left space-y-2">
                                    <p className="text-xs text-emerald-400 font-mono">Cover image ready</p>
                                    <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                                      <button
                                        type="button"
                                        disabled={isUploadingCover}
                                        onClick={() => coverInputRef.current?.click()}
                                        className="px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-2 hover:bg-cyan-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0"
                                      >
                                        {isUploadingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                                        <span>Replace Image File</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setCurrentProject(prev => ({ ...prev, imageUrl: '' }))}
                                        className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-semibold hover:bg-red-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 whitespace-nowrap shrink-0"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isUploadingCover}
                                  onClick={() => coverInputRef.current?.click()}
                                  className="w-full py-6 flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl"
                                >
                                  {isUploadingCover ? (
                                    <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
                                  ) : (
                                    <Upload className="w-7 h-7 text-cyan-400" />
                                  )}
                                  <span className="text-sm font-medium text-white">
                                    {isUploadingCover ? 'Optimizing image...' : 'Click or Drag & Drop to Upload Cover Image'}
                                  </span>
                                  <span className="text-xs text-slate-500">PNG, JPG, WEBP supported (auto-compressed for fast loading)</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Gallery Screenshots Upload (File Only) */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-3">
                              <label className="block text-xs font-mono text-slate-400 uppercase">
                                Gallery Screenshots (<span className="tabular-nums">{(currentProject.galleryImages || []).length}/8</span>) · File Upload Only
                              </label>
                              <button
                                type="button"
                                disabled={isUploadingGallery || (currentProject.galleryImages || []).length >= 8}
                                onClick={() => galleryInputRef.current?.click()}
                                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-800 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0"
                              >
                                {isUploadingGallery ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" />}
                                <span>Select Screenshot Files</span>
                              </button>
                            </div>

                            <input
                              ref={galleryInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => handleGalleryFilesSelect(e.target.files)}
                            />

                            <div
                              onDragEnter={(e) => {
                                e.preventDefault();
                                if ((currentProject.galleryImages || []).length < 8) {
                                  setIsDraggingGallery(true);
                                }
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                if ((currentProject.galleryImages || []).length < 8) {
                                  setIsDraggingGallery(true);
                                }
                              }}
                              onDragLeave={(e) => {
                                e.preventDefault();
                                setIsDraggingGallery(false);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                setIsDraggingGallery(false);
                                handleGalleryFilesSelect(e.dataTransfer.files);
                              }}
                              className={`p-4 rounded-2xl border-2 border-dashed transition-colors ${
                                isDraggingGallery
                                  ? 'bg-cyan-500/10 border-cyan-400'
                                  : 'bg-slate-900/80 border-slate-700 hover:border-cyan-500/60'
                              }`}
                            >
                              <button
                                type="button"
                                disabled={isUploadingGallery || (currentProject.galleryImages || []).length >= 8}
                                onClick={() => galleryInputRef.current?.click()}
                                className="w-full py-4 flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-cyan-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-xl"
                              >
                                {isUploadingGallery ? (
                                  <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
                                ) : (
                                  <Upload className="w-6 h-6 text-cyan-400" />
                                )}
                                <span className="text-sm font-medium text-white">
                                  {isUploadingGallery
                                    ? 'Optimizing screenshots...'
                                    : (currentProject.galleryImages || []).length >= 8
                                    ? 'Maximum 8 screenshots uploaded'
                                    : 'Click or Drag & Drop Screenshot Files Here'}
                                </span>
                                <span className="text-xs text-slate-500">
                                  Select one or multiple local screenshots (PNG, JPG, WEBP, GIF)
                                </span>
                              </button>
                            </div>

                            {(currentProject.galleryImages || []).length > 0 && (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                                {(currentProject.galleryImages || []).map((img, idx, arr) => (
                                  <div key={idx} className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900 flex flex-col">
                                    <div className="relative aspect-video bg-slate-950">
                                      <img
                                        src={resolveAssetUrl(img)}
                                        alt={`Screenshot ${idx + 1}`}
                                        className="w-full h-full object-cover"
                                      />
                                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-slate-200 text-[11px] font-mono tabular-nums border border-slate-700/80">
                                        #{idx + 1}
                                      </span>
                                    </div>
                                    <div className="flex items-center justify-between gap-1 p-1.5 bg-slate-950 border-t border-slate-800">
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={idx === 0}
                                          onClick={() => handleMoveGalleryImage(idx, 'left')}
                                          className="p-1.5 rounded-lg bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                                          title="Move screenshot left"
                                          aria-label={`Move screenshot ${idx + 1} left`}
                                        >
                                          <ArrowLeft className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={idx === arr.length - 1}
                                          onClick={() => handleMoveGalleryImage(idx, 'right')}
                                          className="p-1.5 rounded-lg bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                                          title="Move screenshot right"
                                          aria-label={`Move screenshot ${idx + 1} right`}
                                        >
                                          <ArrowRight className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCurrentProject(prev => ({
                                            ...prev,
                                            galleryImages: (prev.galleryImages || []).filter((_, i) => i !== idx)
                                          }))
                                        }
                                        className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                                        title="Remove screenshot"
                                        aria-label={`Remove screenshot ${idx + 1}`}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Tech Stack & Metrics */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Tech Stack (comma separated)</label>
                              <input
                                type="text"
                                value={techStackText}
                                onChange={(e) => setTechStackText(e.target.value)}
                                placeholder="React, TypeScript, Firebase"
                                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Key Metrics / Highlights (comma separated)</label>
                              <input
                                type="text"
                                value={metricsText}
                                onChange={(e) => setMetricsText(e.target.value)}
                                placeholder="99.9% Uptime, Real-time Sync"
                                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                          </div>

                          {/* Project Links */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">GitHub / Source URL</label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={currentProject.githubUrl || ''}
                                  onChange={(e) => setCurrentProject({ ...currentProject, githubUrl: e.target.value })}
                                  placeholder="https://github.com/..."
                                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                                />
                                {normalizeExternalUrl(currentProject.githubUrl) && (
                                  <a
                                    href={normalizeExternalUrl(currentProject.githubUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 hover:border-cyan-500/40"
                                    title="Test GitHub Link"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </a>
                                )}
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Live Demo URL</label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={currentProject.liveUrl || ''}
                                  onChange={(e) => setCurrentProject({ ...currentProject, liveUrl: e.target.value })}
                                  placeholder="https://maintex-app.web.app"
                                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                                />
                                {normalizeExternalUrl(currentProject.liveUrl) && (
                                  <a
                                    href={normalizeExternalUrl(currentProject.liveUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 hover:border-cyan-500/40"
                                    title="Test Live Demo Link"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </a>
                                )}
                              </div>
                              {normalizeExternalUrl(currentProject.liveUrl) && (
                                <p className="text-[11px] font-mono text-cyan-400/90 mt-1.5 truncate">
                                  Opens: {normalizeExternalUrl(currentProject.liveUrl)}
                                </p>
                              )}
                              {typeof window !== 'undefined' &&
                                normalizeExternalUrl(currentProject.liveUrl).startsWith(window.location.origin) && (
                                  <p className="text-[11px] text-amber-300 mt-1">
                                    Warning: This URL matches your portfolio&apos;s own domain, so clicking Live Demo will reopen this portfolio.
                                  </p>
                                )}
                            </div>
                            <div>
                              <label className="block text-xs font-mono text-slate-400 uppercase mb-2">APK / Download URL</label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={currentProject.apkUrl || ''}
                                  onChange={(e) => setCurrentProject({ ...currentProject, apkUrl: e.target.value })}
                                  placeholder="https://.../app.apk"
                                  className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                                />
                                {normalizeExternalUrl(currentProject.apkUrl) && (
                                  <a
                                    href={normalizeExternalUrl(currentProject.apkUrl)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 hover:border-cyan-500/40"
                                    title="Test APK Link"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </a>
                                )}
                              </div>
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
                              disabled={isSavingProject || isUploadingCover || isUploadingGallery}
                              className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20 flex items-center gap-2 disabled:opacity-50"
                            >
                              {isSavingProject && <Loader2 className="w-4 h-4 animate-spin" />}
                              <span>{isSavingProject ? 'Saving...' : 'Save Project'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => { setIsEditingProject(false); setEditingExistingId(null); }}
                              className="px-6 py-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm hover:bg-slate-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="space-y-4">
                          {projects.length === 0 ? (
                            <div className="py-16 text-center bg-slate-950 rounded-3xl border border-slate-800 space-y-3">
                              <p className="text-slate-400 text-sm">No projects in your portfolio yet.</p>
                              <button
                                onClick={openNewProjectForm}
                                className="px-5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-sm font-semibold inline-flex items-center gap-2"
                              >
                                <Plus className="w-4 h-4" />
                                <span>Create Your First Project</span>
                              </button>
                            </div>
                          ) : (
                            projects.map((proj, index) => {
                              const cleanDemo = normalizeExternalUrl(proj.liveUrl);
                              const cleanGithub = normalizeExternalUrl(proj.githubUrl);
                              return (
                                <div key={proj.id} className="p-4 sm:p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                  <div className="flex items-center gap-4 min-w-0">
                                    <img
                                      src={resolveAssetUrl(proj.imageUrl)}
                                      alt={proj.title}
                                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-900 border border-slate-800"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <h5 className="font-bold text-white text-base truncate">{proj.title}</h5>
                                        {proj.featured && (
                                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                            Featured
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-3 mt-1">
                                        <span className="text-xs text-cyan-400 font-mono uppercase tracking-wider">{proj.category}</span>
                                        {cleanDemo && (
                                          <a
                                            href={cleanDemo}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-mono"
                                          >
                                            <ExternalLink className="w-3 h-3" /> Demo
                                          </a>
                                        )}
                                        {cleanGithub && (
                                          <a
                                            href={cleanGithub}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-mono"
                                          >
                                            <ExternalLink className="w-3 h-3" /> Code
                                          </a>
                                        )}
                                      </div>
                                      <p className="text-slate-400 text-xs mt-1 line-clamp-1">{proj.summary}</p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                                    <div className="flex items-center gap-1 mr-1">
                                      <button
                                        onClick={() => handleMoveProjectOrder(proj, 'up')}
                                        disabled={index === 0}
                                        className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                                        title="Move Up"
                                      >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleMoveProjectOrder(proj, 'down')}
                                        disabled={index === projects.length - 1}
                                        className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                                        title="Move Down"
                                      >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                      </button>
                                    </div>

                                    <button
                                      onClick={() => openEditProjectForm(proj)}
                                      className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-sm font-medium hover:text-white flex items-center gap-1.5"
                                    >
                                      <Edit className="w-4 h-4 text-cyan-400" />
                                      <span>Edit</span>
                                    </button>

                                    {deleteConfirmId === proj.id ? (
                                      <div className="flex items-center gap-1 bg-red-500/20 border border-red-500/40 p-1 rounded-xl">
                                        <button
                                          onClick={() => handleDeleteProject(proj.id)}
                                          disabled={deletingId === proj.id}
                                          className="px-3 py-1 bg-red-600 text-white text-xs font-bold rounded-lg flex items-center gap-1 disabled:opacity-50"
                                        >
                                          {deletingId === proj.id && <Loader2 className="w-3 h-3 animate-spin" />}
                                          <span>Confirm</span>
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
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* OWNER PROFILE & LINKS TAB */}
                  {activeNav === 'profile' && (
                    <form onSubmit={handleSaveProfile} className="space-y-6">
                      <div>
                        <h4 className="text-2xl font-bold text-white mb-1">Owner Profile & Portfolio Links</h4>
                        <p className="text-slate-400 text-sm">Manage your identity, avatar photo, contact info, CV, and all social/portfolio links.</p>
                      </div>

                      <div className="bg-slate-950 p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
                        {/* Avatar Upload */}
                        <div className="flex flex-col sm:flex-row items-center gap-5 pb-6 border-b border-slate-800">
                          <div className="w-24 h-24 rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 shrink-0 flex items-center justify-center">
                            {profile.avatarUrl ? (
                              <img src={resolveAssetUrl(profile.avatarUrl)} alt={profile.name} className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-10 h-10 text-slate-500" />
                            )}
                          </div>
                          <div className="flex-1 space-y-2 text-center sm:text-left">
                            <span className="block text-xs font-mono text-slate-400 uppercase">Profile Photo / Avatar</span>
                            <input
                              ref={avatarInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleAvatarFileSelect(e.target.files)}
                            />
                            <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                              <button
                                type="button"
                                disabled={isUploadingAvatar}
                                onClick={() => avatarInputRef.current?.click()}
                                className="px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-2 hover:bg-cyan-500/25"
                              >
                                {isUploadingAvatar ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                                <span>Upload Photo File</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowAvatarUrlInput(v => !v)}
                                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs hover:text-white"
                              >
                                {showAvatarUrlInput ? 'Hide URL' : 'Paste URL'}
                              </button>
                            </div>
                            {showAvatarUrlInput && (
                              <input
                                type="text"
                                value={profile.avatarUrl || ''}
                                onChange={(e) => setProfile({ ...profile, avatarUrl: e.target.value })}
                                placeholder="https://... or /assets/..."
                                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs font-mono mt-2"
                              />
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Display Name *</label>
                            <input
                              type="text"
                              required
                              value={profile.name}
                              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Professional Title *</label>
                            <input
                              type="text"
                              required
                              value={profile.title}
                              onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Tagline *</label>
                          <input
                            type="text"
                            required
                            value={profile.tagline}
                            onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Full Bio / About *</label>
                          <textarea
                            rows={4}
                            required
                            value={profile.bio}
                            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                            className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm resize-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Email Address *</label>
                            <input
                              type="email"
                              required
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
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Location</label>
                            <input
                              type="text"
                              value={profile.location || ''}
                              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                              placeholder="Dhaka, Bangladesh / Remote"
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                        </div>

                        {/* Portfolio & Social Links Section */}
                        <div className="pt-4 border-t border-slate-800 space-y-4">
                          <div>
                            <h5 className="font-bold text-white text-base flex items-center gap-2">
                              <Link2 className="w-4 h-4 text-cyan-400" />
                              <span>Social & Personal Links</span>
                            </h5>
                            <p className="text-xs text-slate-400 mt-1">
                              Add your real links below. Leave any field blank to hide that icon from your public portfolio.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {[
                              { key: 'github', label: 'GitHub URL', placeholder: 'https://github.com/username' },
                              { key: 'linkedin', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/username' },
                              { key: 'twitter', label: 'Twitter / X URL', placeholder: 'https://x.com/username' },
                              { key: 'facebook', label: 'Facebook URL', placeholder: 'https://facebook.com/username' },
                              { key: 'youtube', label: 'YouTube URL', placeholder: 'https://youtube.com/@channel' },
                              { key: 'website', label: 'Personal Website URL', placeholder: 'https://yourdomain.com' },
                              { key: 'resumeUrl', label: 'Resume / CV Link (PDF / Drive)', placeholder: 'https://drive.google.com/...' }
                            ].map((field) => {
                              const rawVal = (profile as any)[field.key] || '';
                              const normalized = normalizeExternalUrl(rawVal);
                              return (
                                <div key={field.key}>
                                  <label className="block text-xs font-mono text-slate-400 uppercase mb-1.5">{field.label}</label>
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={rawVal}
                                      onChange={(e) => setProfile({ ...profile, [field.key]: e.target.value })}
                                      placeholder={field.placeholder}
                                      className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-cyan-500"
                                    />
                                    {normalized && (
                                      <a
                                        href={normalized}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400 hover:border-cyan-500/40"
                                        title={`Test ${field.label}`}
                                      >
                                        <ExternalLink className="w-4 h-4" />
                                      </a>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Skills & Services */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Skills (comma separated)</label>
                            <input
                              type="text"
                              value={skillsText}
                              onChange={(e) => setSkillsText(e.target.value)}
                              placeholder="React, TypeScript, Android, SCADA..."
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-mono text-slate-400 uppercase mb-2">Services (comma separated)</label>
                            <input
                              type="text"
                              value={servicesText}
                              onChange={(e) => setServicesText(e.target.value)}
                              placeholder="Full-Stack Web, Mobile Apps..."
                              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isSavingProfile || isUploadingAvatar}
                          className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20 flex items-center gap-2 disabled:opacity-50"
                        >
                          {isSavingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>{isSavingProfile ? 'Saving Profile...' : 'Save Owner Profile & Links'}</span>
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
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-white text-base">{msg.name}</span>
                                <div className="flex items-center gap-3">
                                  <span className="text-xs text-cyan-400 font-mono">{new Date(msg.createdAt).toLocaleString()}</span>
                                  {msg.id && (
                                    <button
                                      onClick={() => handleDeleteMessage(msg.id)}
                                      className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                                      title="Delete Inquiry"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div className="text-xs font-mono text-slate-400 flex flex-wrap items-center gap-4">
                                <a href={`mailto:${msg.email}`} className="hover:text-cyan-400">Email: {msg.email}</a>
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
                            Deployed rules enforce verified owner checks (<code className="text-slate-300">email_verified == true</code>) and strict schema validation for <code className="text-slate-300">projects</code>, <code className="text-slate-300">profile</code>, <code className="text-slate-300">settings</code>, and <code className="text-slate-300">contacts</code>.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
