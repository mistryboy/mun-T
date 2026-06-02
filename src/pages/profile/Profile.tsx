// src/pages/profile/Profile.tsx
import React, { useState, useEffect } from 'react';
import { User, Shield, Bell, Key, RefreshCw, Check, Loader2 } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';
import { updateUserProfile } from '../../services/users';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../services/firebase';

interface SettingSection {
  id: string;
  title: string;
  icon: React.ComponentType<{ size: number; className?: string }>;
  description: string;
  content: React.ReactNode;
}

export const Profile: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const [expandedSection, setExpandedSection] = useState<string | null>('account');
  
  // Bio editing states
  const [bioInput, setBioInput] = useState('');
  const [isSavingBio, setIsSavingBio] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Dynamic statistics
  const [vaultFilesCount, setVaultFilesCount] = useState(0);
  const [activeChannelsCount, setActiveChannelsCount] = useState(0);
  const [loadingMetrics, setLoadingMetrics] = useState(false);



  // Sync bio when profile loads
  useEffect(() => {
    if (profile?.bio) {
      setBioInput(profile.bio);
    }
  }, [profile]);

  // Load dynamic metrics from database
  useEffect(() => {
    const fetchMetrics = async () => {
      if (!profile) return;
      setLoadingMetrics(true);
      try {
        // 1. Count vault files
        const vaultRef = collection(db, 'vault');
        const vaultQuery = query(vaultRef, where('userId', '==', profile.uid));
        const vaultSnap = await getDocs(vaultQuery);
        setVaultFilesCount(vaultSnap.size);

        // 2. Count active channels
        const chatroomsRef = collection(db, 'chatrooms');
        const chatQuery = query(chatroomsRef, where('participants', 'array-contains', profile.uid));
        const chatSnap = await getDocs(chatQuery);
        setActiveChannelsCount(chatSnap.size);
      } catch (err) {
        console.error('[MUN-T Profile metrics] Failed to query nodes:', err);
      } finally {
        setLoadingMetrics(false);
      }
    };
    fetchMetrics();
  }, [profile]);

  // Custom interactive simulation states
  const [privacyToggles, setPrivacyToggles] = useState({
    doubleEncrypt: true,
    scrubMetadata: true,
    stealthMode: false,
  });
  
  const [keyRotating, setKeyRotating] = useState(false);
  const [keyRotated, setKeyRotated] = useState(false);

  const handleToggle = (key: keyof typeof privacyToggles) => {
    setPrivacyToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRotateKeys = () => {
    setKeyRotating(true);
    setKeyRotated(false);
    setTimeout(() => {
      setKeyRotating(false);
      setKeyRotated(true);
    }, 1800);
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSection((prev) => (prev === sectionId ? null : sectionId));
  };

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setIsSavingBio(true);
    setSaveSuccess(false);
    try {
      await updateUserProfile(profile.uid, { bio: bioInput });
      await refreshProfile();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('[MUN-T] Failed to save bio:', err);
    } finally {
      setIsSavingBio(false);
    }
  };



  if (!profile) {
    return (
      <div className="flex-1 flex items-center justify-center h-[200px]">
        <span className="text-text-secondary text-xs">Loading secure credentials...</span>
      </div>
    );
  }

  // Initials fallback
  const userInitials = profile.username ? profile.username.slice(0, 2).toUpperCase() : '??';
  const avatarUrl = profile.profilePicture || '';

  const settingsList: SettingSection[] = [
    {
      id: 'account',
      title: 'Identity Credentials',
      icon: User,
      description: 'Review your secure handles and profile details.',
      content: (
        <div className="space-y-4 pt-3 text-xs animate-slide-up">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] uppercase font-bold text-text-secondary">Username</label>
              <input 
                type="text" 
                value={profile.username} 
                readOnly
                className="w-full mt-1 bg-black text-white px-3 py-2.5 rounded-lg border border-border/80 focus:outline-none" 
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-text-secondary">Email Address</label>
              <input 
                type="text" 
                value={profile.email} 
                readOnly
                className="w-full mt-1 bg-black text-white px-3 py-2.5 rounded-lg border border-border/80 focus:outline-none" 
              />
            </div>
          </div>

          <form onSubmit={handleSaveBio} className="space-y-3">
            <div>
              <label className="text-[10px] uppercase font-bold text-text-secondary">Custom Biography</label>
              <textarea
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Write something about yourself..."
                rows={3}
                className="w-full mt-1 bg-black text-white px-3 py-2.5 rounded-lg border border-border/80 focus:outline-none focus:border-primary transition-all duration-300 resize-none"
              />
            </div>
            <div className="flex items-center justify-between">
              {saveSuccess ? (
                <span className="text-[10px] text-emerald-400 font-bold flex items-center space-x-1">
                  <Check size={12} />
                  <span>Bio transmission complete</span>
                </span>
              ) : (
                <span />
              )}
              <Button
                type="submit"
                isLoading={isSavingBio}
                className="py-2 px-4 text-[10px] font-bold rounded-lg self-end"
              >
                Save Bio
              </Button>
            </div>
          </form>

          <div>
            <label className="text-[10px] uppercase font-bold text-text-secondary">Public Signature Address</label>
            <p className="font-mono bg-black p-3.5 rounded-lg text-primary text-[10px] break-all border border-border select-all select-none mt-1">
              mun_node_sec_{profile.uid.substring(0, 16)}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'privacy',
      title: 'Cryptographic & Privacy Locks',
      icon: Shield,
      description: 'Administer message encapsulation and key handshakes.',
      content: (
        <div className="space-y-4 pt-3 text-xs animate-slide-up">
          <div className="flex items-center justify-between p-3 rounded-xl bg-black border border-border/80">
            <div>
              <h5 className="font-bold text-white">Double-Envelope Encryption</h5>
              <p className="text-[10px] text-text-secondary mt-0.5">Scramble layers over base TLS channel packet.</p>
            </div>
            <button
              onClick={() => handleToggle('doubleEncrypt')}
              className={`w-11 h-6 rounded-full transition-all duration-300 relative ${
                privacyToggles.doubleEncrypt ? 'bg-primary' : 'bg-neutral-800'
              }`}
            >
              <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${
                privacyToggles.doubleEncrypt ? 'left-6' : 'left-1'
              }`} />
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-black border border-border/80">
            <div>
              <h5 className="font-bold text-white">Metadata Scrubber</h5>
              <p className="text-[10px] text-text-secondary mt-0.5">Wipe device information and EXIF headers on media send.</p>
            </div>
            <button
              onClick={() => handleToggle('scrubMetadata')}
              className={`w-11 h-6 rounded-full transition-all duration-300 relative ${
                privacyToggles.scrubMetadata ? 'bg-primary' : 'bg-neutral-800'
              }`}
            >
              <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${
                privacyToggles.scrubMetadata ? 'left-6' : 'left-1'
              }`} />
            </button>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-black border border-border/80">
            <div>
              <h5 className="font-bold text-white">Stealth Active Connection</h5>
              <p className="text-[10px] text-text-secondary mt-0.5">Hide active/online indicators entirely.</p>
            </div>
            <button
              onClick={() => handleToggle('stealthMode')}
              className={`w-11 h-6 rounded-full transition-all duration-300 relative ${
                privacyToggles.stealthMode ? 'bg-primary' : 'bg-neutral-800'
              }`}
            >
              <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all duration-300 ${
                privacyToggles.stealthMode ? 'left-6' : 'left-1'
              }`} />
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-black border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 self-start sm:self-auto">
              <h5 className="font-bold text-white flex items-center space-x-1.5">
                <Key size={13} className="text-primary" />
                <span>Active Diffie-Hellman Keyring</span>
              </h5>
              <p className="text-[10px] text-text-secondary">Expire and refresh active session seed blocks.</p>
            </div>

            <Button
              onClick={handleRotateKeys}
              isLoading={keyRotating}
              className="py-2.5 px-4 text-xs font-bold rounded-lg w-full sm:w-auto"
              variant={keyRotated ? 'outline' : 'primary'}
            >
              {keyRotated ? (
                <span className="flex items-center space-x-1">
                  <Check size={12} className="text-primary" />
                  <span>Keyring Refreshed</span>
                </span>
              ) : (
                <span className="flex items-center space-x-1">
                  <RefreshCw size={12} className={keyRotating ? 'animate-spin' : ''} />
                  <span>Rotate Seed Keys</span>
                </span>
              )}
            </Button>
          </div>
        </div>
      ),
    },
    {
      id: 'notifications',
      title: 'Alert Frequencies',
      icon: Bell,
      description: 'Configure encrypted sound notifications and pushes.',
      content: (
        <div className="space-y-3 pt-3 text-xs animate-slide-up">
          <div className="flex items-center justify-between py-2 border-b border-border/10">
            <span className="text-text-secondary">Push Notifications</span>
            <span className="text-emerald-400 font-bold">Enabled</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border/10">
            <span className="text-text-secondary">Decrypted Title Previews</span>
            <span className="text-text-secondary">Disabled (Masked)</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-text-secondary">Audio Ringtone</span>
            <span className="text-white font-semibold">Pulse-Tone (Vibe)</span>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="flex-1 flex flex-col space-y-8 max-w-4xl mx-auto p-4 md:p-0 animate-fade-in pb-16">


      {/* Identity Card Block */}
      <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-border/40 shadow-lg flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6">
        {/* Clickable Avatar Circle */}
        <div className="relative flex-shrink-0">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-primary to-secondary p-[3px] shadow-neon-purple flex items-center justify-center relative overflow-hidden">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Profile Avatar"
                className="w-full h-full object-cover rounded-full border border-black"
              />
            ) : (
              <div className="w-full h-full bg-[#121212] rounded-full border border-black flex items-center justify-center text-white font-black text-2xl tracking-widest">
                {userInitials}
              </div>
            )}
          </div>
          <span className="absolute bottom-1.5 right-1.5 p-1.5 rounded-full bg-primary border-2 border-surface text-white">
            <Shield size={12} className="fill-white/10" />
          </span>
        </div>

        {/* User Details */}
        <div className="flex-1 space-y-4">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {profile.username}
              </h2>
              <span className="text-[9px] bg-primary/20 border border-primary/30 text-primary font-bold px-2 py-0.5 rounded-full uppercase tracking-wider self-center">
                Operator Nodes
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-1 font-mono">@{profile.username.toLowerCase()}</p>
          </div>

          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-xl">
            {profile.bio || 'Operator has not deployed a public transmission biography.'}
          </p>

          {/* Real-time Dynamic Metrics counts */}
          <div className="flex justify-center sm:justify-start items-center space-x-6 sm:space-x-10 text-center select-none pt-2">
            <div>
              <span className="block text-lg sm:text-xl font-black text-white">
                {loadingMetrics ? (
                  <Loader2 className="animate-spin text-text-muted w-4 h-4 mx-auto" />
                ) : (
                  vaultFilesCount
                )}
              </span>
              <span className="text-[10px] text-text-muted uppercase tracking-wider">Vault Files</span>
            </div>
            <div className="w-px h-6 bg-border" />
            <div>
              <span className="block text-lg sm:text-xl font-black text-white">
                {loadingMetrics ? (
                  <Loader2 className="animate-spin text-text-muted w-4 h-4 mx-auto" />
                ) : (
                  activeChannelsCount
                )}
              </span>
              <span className="text-[10px] text-text-muted uppercase tracking-wider">Active Channels</span>
            </div>
            <div className="w-px h-6 bg-border" />
            <div>
              <span className="block text-lg sm:text-xl font-black text-primary">100%</span>
              <span className="text-[10px] text-text-muted uppercase tracking-wider">Trust Rating</span>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Sections Accordion */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white tracking-wide uppercase px-1">
          Settings Dashboard
        </h3>

        <div className="space-y-3">
          {settingsList.map((sec) => {
            const Icon = sec.icon;
            const isOpen = expandedSection === sec.id;

            return (
              <div
                key={sec.id}
                className="bg-surface/50 border border-border/80 rounded-2xl overflow-hidden shadow-sm transition-all duration-300"
              >
                {/* Header click bar */}
                <div
                  onClick={() => toggleSection(sec.id)}
                  className="flex items-center justify-between p-4 sm:p-5 cursor-pointer hover:bg-surface-hover/60 transition-colors select-none"
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-2 rounded-xl bg-primary/10 border border-primary/20 text-primary shadow-neon-purple/10">
                      <Icon size={18} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{sec.title}</h4>
                      <p className="text-[10px] text-text-secondary mt-0.5">{sec.description}</p>
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center bg-border/20 border border-border/30 text-text-secondary transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  >
                    <svg className="w-3 h-3 text-current" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>

                {/* Sliding collapsible content wrapper */}
                <div
                  className={`transition-all duration-300 ease-in-out border-t border-border/10 px-5 sm:px-6 overflow-hidden ${
                    isOpen ? 'max-h-[500px] py-5 bg-surface/30' : 'max-h-0 py-0'
                  }`}
                >
                  {sec.content}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Profile;
