import React, { useState, useEffect } from 'react';
import { Folder, Layers, Lock, ArrowLeft, ArrowRight, Eye, Download, Info, ShieldAlert, Plus, Trash2, Loader2 } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import {
  type VaultItem,
  type VaultAlbum,
  fetchVaultItems,
  createVaultAlbum,
  fetchVaultAlbums,
  deleteVaultItem,
} from '../../services/vault';

export const Vault: React.FC = () => {
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'albums' | 'all'>('all');
  const [items, setItems] = useState<VaultItem[]>([]);
  const [albums, setAlbums] = useState<VaultAlbum[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection and Modal View states
  const [selectedMediaIndex, setSelectedMediaIndex] = useState<number | null>(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(''); // empty means all or none
  
  const [isAlbumModalOpen, setIsAlbumModalOpen] = useState(false);
  const [newAlbumTitle, setNewAlbumTitle] = useState('');
  const [isCreatingAlbum, setIsCreatingAlbum] = useState(false);
  const [albumError, setAlbumError] = useState<string | null>(null);

  // Load vault items & albums
  const loadVaultData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const fetchedItems = await fetchVaultItems(user.uid);
      const fetchedAlbums = await fetchVaultAlbums(user.uid);
      setItems(fetchedItems);
      setAlbums(fetchedAlbums);
    } catch (err) {
      console.error('[MUN-T Vault] Failed to sync storage vault:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVaultData();
  }, [user]);

  // Filter items if an album is selected
  const displayedItems = selectedAlbumId
    ? items.filter((item) => item.albumId === selectedAlbumId)
    : items;

  const activeMedia = selectedMediaIndex !== null ? displayedItems[selectedMediaIndex] : null;

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedMediaIndex === null) return;
    setSelectedMediaIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : displayedItems.length - 1));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedMediaIndex === null) return;
    setSelectedMediaIndex((prev) => (prev !== null && prev < displayedItems.length - 1 ? prev + 1 : 0));
  };



  // Create Album
  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlbumTitle.trim() || !user) return;

    setIsCreatingAlbum(true);
    setAlbumError(null);

    try {
      const newAlbum = await createVaultAlbum(user.uid, newAlbumTitle.trim());
      setAlbums((prev) => [newAlbum, ...prev]);
      setNewAlbumTitle('');
      setIsAlbumModalOpen(false);
    } catch (err: any) {
      console.error('[MUN-T Vault Album Failed]:', err);
      setAlbumError(err.message || 'Failed to initialize folder node.');
    } finally {
      setIsCreatingAlbum(false);
    }
  };

  // Delete Vault Item
  const handleDeleteItem = async (e: React.MouseEvent, itemToDelete: VaultItem) => {
    e.stopPropagation();
    if (!window.confirm('⚠️ CRITICAL COMMS NOTICE: Permanently delete this encrypted vault record?')) return;

    try {
      await deleteVaultItem(itemToDelete);
      setItems((prev) => prev.filter((i) => i.id !== itemToDelete.id));
      setSelectedMediaIndex(null);
    } catch (err) {
      console.error('[MUN-T Vault Delete Failed]:', err);
      alert('Handshake rejection. Could not clear file records.');
    }
  };

  // Calculate items count helper per album
  const getAlbumItemCount = (albumId: string) => {
    return items.filter((item) => item.albumId === albumId).length;
  };

  const getShortenedHash = (hash: string) => {
    if (!hash) return '';
    return `0x${hash.substring(0, 4)}...${hash.substring(hash.length - 4)}`;
  };

  return (
    <div className="flex-1 flex flex-col space-y-6 h-full p-4 md:p-0 animate-fade-in pb-12">


      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white flex items-center space-x-2.5">
            <Lock className="text-primary" size={24} />
            <span>Secure Storage Vault</span>
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            Zero-knowledge media storage with offline client cryptography
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3 self-start sm:self-auto">
          {selectedAlbumId && (
            <button
              onClick={() => setSelectedAlbumId('')}
              className="px-3 py-2 rounded-xl bg-neutral-900 border border-border text-xs text-text-secondary hover:text-white transition-colors flex items-center space-x-1.5"
            >
              <ArrowLeft size={13} />
              <span>Back to All</span>
            </button>
          )}

          <button
            onClick={() => setIsAlbumModalOpen(true)}
            className="px-3 py-2 rounded-xl bg-neutral-900 border border-border text-xs text-text-secondary hover:text-white transition-colors flex items-center space-x-1.5"
          >
            <Plus size={13} />
            <span>New Folder</span>
          </button>

          <Button
            onClick={() => alert('Storage integration coming soon.')}
            className="py-2.5 px-4 text-xs font-bold rounded-xl flex items-center space-x-1.5 opacity-50 cursor-not-allowed"
            disabled
          >
            <Plus size={14} />
            <span>Upload File</span>
          </Button>
        </div>
      </div>



      {/* Tab Controls */}
      {!selectedAlbumId && (
        <div className="flex bg-[#0E0E0E] p-1 border border-border rounded-xl self-start select-none">
          <button
            onClick={() => setActiveTab('all')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
              activeTab === 'all'
                ? 'bg-primary text-white shadow-neon-purple'
                : 'text-text-secondary hover:text-white'
            }`}
          >
            <Layers size={13} />
            <span>All Assets</span>
          </button>
          <button
            onClick={() => setActiveTab('albums')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
              activeTab === 'albums'
                ? 'bg-primary text-white shadow-neon-purple'
                : 'text-text-secondary hover:text-white'
            }`}
          >
            <Folder size={13} />
            <span>Albums</span>
          </button>
        </div>
      )}

      {/* Display States */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center py-24 text-center">
          <Loader2 className="animate-spin text-primary w-8 h-8 mb-3" />
          <span className="text-xs text-text-secondary font-mono">Synchronizing encrypted vault database...</span>
        </div>
      ) : activeTab === 'albums' && !selectedAlbumId ? (
        /* Albums Grid Layout */
        albums.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {albums.map((album) => {
              const count = getAlbumItemCount(album.id);
              return (
                <div
                  key={album.id}
                  onClick={() => {
                    setSelectedAlbumId(album.id);
                    setActiveTab('all');
                  }}
                  className="group relative rounded-2xl overflow-hidden bg-surface border border-border hover:border-primary/50 cursor-pointer shadow-lg hover:shadow-neon-purple/20 transition-all duration-300"
                >
                  {/* Cover Graphic */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={album.coverImage}
                      alt={album.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500 filter brightness-90 group-hover:brightness-100"
                    />
                    {/* Lock Overlay Icon */}
                    <div className="absolute top-4 right-4 p-2 rounded-xl bg-black/60 border border-white/10 backdrop-blur-md text-primary">
                      <Lock size={15} />
                    </div>
                  </div>

                  {/* Album Specs */}
                  <div className="p-4 bg-surface-hover/80 backdrop-blur-sm border-t border-border/40">
                    <h4 className="font-bold text-white group-hover:text-primary transition-colors truncate">
                      {album.title}
                    </h4>
                    <div className="flex justify-between items-center mt-2.5">
                      <span className="text-[10px] text-primary bg-primary/10 px-2 py-0.5 border border-primary/25 rounded-md font-bold">
                        {count} items
                      </span>
                      <span className="text-[10px] text-text-muted">Folder node</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 border border-dashed border-border/60 rounded-2xl bg-surface/10 text-center p-4">
            <Folder size={32} className="text-text-muted mb-3" />
            <h4 className="text-sm font-bold text-white">No Secure Albums Deployed</h4>
            <p className="text-xs text-text-secondary mt-1">Create your first directory folder node using the header button.</p>
          </div>
        )
      ) : (
        /* Media Item Grid Layout */
        displayedItems.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {displayedItems.map((item, index) => (
              <div
                key={item.id}
                onClick={() => setSelectedMediaIndex(index)}
                className="group relative aspect-square rounded-xl overflow-hidden bg-surface border border-border hover:border-primary/50 cursor-pointer shadow-md transition-all duration-300"
              >
                {item.type === 'image' ? (
                  <img
                    src={item.url}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500 filter brightness-90 group-hover:brightness-100"
                  />
                ) : item.type === 'video' ? (
                  <div className="w-full h-full bg-neutral-950 flex flex-col items-center justify-center border-b border-border/40 relative">
                    <video src={item.url} className="w-full h-full object-cover filter brightness-75 group-hover:scale-105 transition-all duration-500" muted />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Eye size={18} className="text-white opacity-80" />
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full bg-[#121214] flex flex-col items-center justify-center space-y-2 p-3 text-center border-b border-border/40">
                    <div className="p-3 bg-neutral-900 border border-border rounded-xl text-primary">
                      <Lock size={20} />
                    </div>
                    <span className="text-[10px] text-text-secondary truncate w-full font-mono">{item.title}</span>
                  </div>
                )}
                
                {/* Media Card Hover Overlay */}
                <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3 select-none">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] text-primary bg-primary/20 border border-primary/30 px-2 py-0.5 rounded font-black tracking-wider uppercase">
                      {item.size}
                    </span>
                    <div className="flex space-x-2">
                      <button
                        onClick={(e) => handleDeleteItem(e, item)}
                        className="p-1 rounded bg-red-500/20 hover:bg-red-500/50 border border-red-500/30 text-red-400 hover:text-white transition-colors"
                        title="Delete asset"
                      >
                        <Trash2 size={11} />
                      </button>
                      <Eye size={14} className="text-white animate-pulse" />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white truncate">{item.title}</h4>
                    <p className="text-[9px] text-text-secondary mt-0.5">{item.resolution}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 border border-dashed border-border/60 rounded-2xl bg-surface/10 text-center p-4">
            <Lock size={32} className="text-text-muted mb-3" />
            <h4 className="text-sm font-bold text-white">Encrypted Database Empty</h4>
            <p className="text-xs text-text-secondary mt-1">Upload files, binaries, or media parameters into your secure vault directory.</p>
          </div>
        )
      )}

      {/* Create Album Modal Dialog */}
      <Modal
        isOpen={isAlbumModalOpen}
        onClose={() => {
          setIsAlbumModalOpen(false);
          setAlbumError(null);
        }}
        title="Initialize Folder Node"
        size="md"
      >
        <form onSubmit={handleCreateAlbum} className="space-y-4 text-white">
          <p className="text-xs text-text-secondary">
            Assign a secure identifier namespace to group your cryptographic envelopes.
          </p>

          {albumError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-2.5 rounded-lg text-xs">
              {albumError}
            </div>
          )}

          <Input
            label="Folder Name"
            type="text"
            placeholder="e.g. Secret Blueprint Backups"
            value={newAlbumTitle}
            onChange={(e) => setNewAlbumTitle(e.target.value)}
            required
            autoFocus
          />

          <div className="flex space-x-3 justify-end pt-2">
            <button
              type="button"
              onClick={() => setIsAlbumModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-border bg-transparent text-xs text-text-secondary hover:text-white transition-colors"
            >
              Cancel
            </button>
            <Button type="submit" isLoading={isCreatingAlbum} className="py-2 px-5 text-xs font-bold rounded-xl">
              Create Folder
            </Button>
          </div>
        </form>
      </Modal>

      {/* Fullscreen Media Viewer Layout */}
      <Modal
        isOpen={selectedMediaIndex !== null}
        onClose={() => {
          setSelectedMediaIndex(null);
        }}
        title={activeMedia?.title || 'Vault Asset'}
        size="full"
      >
        {activeMedia && (
          <div className="flex flex-col lg:flex-row h-full max-h-[75vh] min-h-[50vh] gap-6 text-white relative">
            {/* Viewer Screen Layout */}
            <div className="flex-1 bg-black/60 rounded-xl overflow-hidden border border-border flex items-center justify-center relative min-h-[300px]">
              {activeMedia.type === 'image' ? (
                <img
                  src={activeMedia.url}
                  alt={activeMedia.title}
                  className="max-h-[60vh] max-w-full object-contain select-none shadow-2xl"
                />
              ) : activeMedia.type === 'video' ? (
                <video
                  src={activeMedia.url}
                  controls
                  autoPlay
                  className="max-h-[60vh] max-w-full object-contain shadow-2xl"
                />
              ) : (
                <div className="flex flex-col items-center space-y-4 p-8 text-center bg-neutral-900 border border-border rounded-2xl max-w-xs mx-auto">
                  <div className="p-4 bg-primary/10 border border-primary/20 text-primary rounded-2xl shadow-neon-purple/20">
                    <Lock size={36} />
                  </div>
                  <div className="space-y-1">
                    <h5 className="font-bold text-white truncate max-w-[200px]">{activeMedia.title}</h5>
                    <p className="text-[10px] text-text-secondary font-mono">{activeMedia.size}</p>
                  </div>
                  <p className="text-[11px] text-text-muted">
                    This file is encrypted and must be downloaded to be read by external system applications.
                  </p>
                </div>
              )}

              {/* Navigation Sliders */}
              <button
                onClick={handlePrev}
                className="absolute left-4 p-3 rounded-full bg-black/60 hover:bg-neutral-800 border border-border text-white transition-all transform active:scale-90"
                aria-label="Previous image"
              >
                <ArrowLeft size={18} />
              </button>

              <button
                onClick={handleNext}
                className="absolute right-4 p-3 rounded-full bg-black/60 hover:bg-neutral-800 border border-border text-white transition-all transform active:scale-90"
                aria-label="Next image"
              >
                <ArrowRight size={18} />
              </button>
            </div>

            {/* Asset Metadata Sidebar Card */}
            <div className="w-full lg:w-80 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                {/* Cryptography Badge */}
                <div className="bg-[#18181B] border border-border/80 rounded-xl p-4 space-y-3">
                  <div className="flex items-center space-x-2 text-primary font-bold text-sm">
                    <Info size={16} />
                    <span>Cryptographic Envelope</span>
                  </div>
                  <div className="divide-y divide-border/20 text-xs">
                    <div className="flex justify-between py-2">
                      <span className="text-text-secondary">File Name</span>
                      <span className="font-semibold truncate max-w-[150px]">{activeMedia.title}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-text-secondary">Resolution</span>
                      <span className="font-semibold">{activeMedia.resolution}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-text-secondary">Asset Weight</span>
                      <span className="font-semibold">{activeMedia.size}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-text-secondary">SHA-256 Hash</span>
                      <span className="font-mono text-primary font-semibold select-all text-right max-w-[150px] truncate" title={activeMedia.hash}>
                        {getShortenedHash(activeMedia.hash)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-red-500/5 border border-red-500/10 rounded-xl p-4 flex items-start space-x-3 text-xs leading-relaxed text-red-300">
                  <ShieldAlert size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <p>
                    Encryption keys reside exclusively on this client. Restoring, saving, or exporting this information sends an encrypted handshake.
                  </p>
                </div>
              </div>

              {/* Action Triggers */}
              <div className="flex space-x-3">
                <a
                  href={activeMedia.url}
                  target="_blank"
                  rel="noreferrer"
                  download={activeMedia.title}
                  className="flex-1 bg-surface-hover hover:bg-surface-active text-white border border-border py-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all active:scale-95 cursor-pointer"
                >
                  <Download size={14} />
                  <span>Download Original</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Vault;
