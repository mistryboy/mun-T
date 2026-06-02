import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Send,
  Sparkles,
  ShieldAlert,
  CheckCheck,
  Smile,
  Loader2,
  Mic,
  Square,
  Play,
  Pause,
  Trash2,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useMessages } from '../../hooks/useMessages';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import { voiceStorage } from '../../services/VoiceStorageService';
import { type UserProfile } from '../../services/users';

/* ─── Inline Voice Player (renders inside a chat bubble) ──────────── */
const VoiceNotePlayer: React.FC<{ voiceId?: string; duration?: number; isMine: boolean }> = ({
  voiceId,
  duration,
  isMine,
}) => {
  const [blob, setBlob] = useState<Blob | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const rafRef = useRef<number | null>(null);

  // Try to load blob from local storage
  useEffect(() => {
    if (!voiceId) return;
    voiceStorage.getVoice(voiceId).then((b) => setBlob(b));
  }, [voiceId]);

  const toggle = useCallback(() => {
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    if (!blob) return;

    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(blob);
    urlRef.current = url;

    const a = new Audio(url);
    audioRef.current = a;

    const tick = () => {
      if (a.duration && isFinite(a.duration)) setProgress(a.currentTime / a.duration);
      if (!a.paused) rafRef.current = requestAnimationFrame(tick);
    };

    a.onplay = () => {
      setPlaying(true);
      rafRef.current = requestAnimationFrame(tick);
    };
    a.onended = () => {
      setPlaying(false);
      setProgress(0);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    a.play().catch(() => setPlaying(false));
  }, [blob, playing]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioRef.current?.pause();
    };
  }, []);

  const fmtDur = (s?: number) => {
    if (!s) return '0:00';
    const m = Math.floor(s / 60);
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const available = !!blob;

  return (
    <div className="flex items-center space-x-2.5 px-4 py-3 min-w-[180px]">
      {/* Play / Pause button */}
      <button
        onClick={toggle}
        disabled={!available}
        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
          available
            ? isMine
              ? 'bg-white/20 hover:bg-white/30 text-white'
              : 'bg-primary/20 hover:bg-primary/30 text-primary'
            : 'bg-white/10 text-white/30 cursor-not-allowed'
        }`}
      >
        {playing ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
      </button>

      {/* Waveform / progress bar */}
      <div className="flex-1 flex flex-col space-y-1.5">
        <div className="relative h-1.5 rounded-full overflow-hidden bg-white/10">
          <div
            className={`absolute inset-y-0 left-0 rounded-full transition-all duration-100 ${
              isMine ? 'bg-white/60' : 'bg-primary/60'
            }`}
            style={{ width: `${progress * 100}%` }}
          />
          {/* Fake waveform bars */}
          <div className="absolute inset-0 flex items-center justify-around px-0.5">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className={`w-[2px] rounded-full ${
                  i / 20 < progress
                    ? isMine
                      ? 'bg-white/80'
                      : 'bg-primary/80'
                    : 'bg-white/20'
                }`}
                style={{
                  height: `${30 + Math.sin(i * 1.3) * 40 + Math.cos(i * 0.7) * 30}%`,
                }}
              />
            ))}
          </div>
        </div>
        <span className={`text-[9px] font-mono ${isMine ? 'text-white/60' : 'text-text-muted'}`}>
          {available ? `🎤 ${fmtDur(duration)}` : '🔒 Storage pending'}
        </span>
      </div>
    </div>
  );
};

/* ─── ChatRoom Component ──────────────────────────────────────────── */
export const ChatRoom: React.FC = () => {
  const { chatId } = useParams<{ chatId: string }>();
  const { user } = useAuth();

  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [inputText, setInputText] = useState('');

  const {
    messages,
    loading: messagesLoading,
    sendMessage,
    sendVoiceNote,
    loadMore,
  } = useMessages(chatId);

  const voice = useVoiceRecorder();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  // Extract other user UID from deterministic room ID
  const otherUid = chatId && user
    ? chatId.split('_').find((uid) => uid !== user.uid)
    : null;

  // Subscribe to other user's profile changes
  useEffect(() => {
    if (!otherUid) return;
    const docRef = doc(db, 'users', otherUid);
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (docSnap.exists()) {
          setOtherUser(docSnap.data() as UserProfile);
        }
      },
      (error) => {
        console.error('[MUN-T] Failed to subscribe to partner profile:', error);
      }
    );
    return () => unsubscribe();
  }, [otherUid]);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Scroll to bottom when messages initially load
  useEffect(() => {
    if (messages.length > 0 && !messagesLoading) {
      scrollToBottom();
    }
  }, [messagesLoading]);

  // Dynamic pagination on scroll top
  const handleTimelineScroll = () => {
    if (!timelineRef.current) return;
    const { scrollTop } = timelineRef.current;
    if (scrollTop === 0 && messages.length >= 30) {
      loadMore();
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !chatId) return;

    const textToSend = inputText.trim();
    setInputText('');

    try {
      await sendMessage(textToSend);
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('[MUN-T] Error sending transmission:', err);
    }
  };

  const handleSendVoice = async () => {
    if (!voice.audioBlob || !chatId) return;
    try {
      await sendVoiceNote(voice.audioBlob, voice.duration);
      voice.discardRecording();
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      console.error('[MUN-T] Voice note send failed:', err);
    }
  };

  const formatTime = (timestamp: any): string => {
    if (!timestamp) return 'Sending...';
    let date: Date;
    if (typeof timestamp.toMillis === 'function') {
      date = new Date(timestamp.toMillis());
    } else if (timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatLastSeen = (timestamp: any): string => {
    if (!timestamp) return 'offline';
    let date: Date;
    if (typeof timestamp.toMillis === 'function') {
      date = new Date(timestamp.toMillis());
    } else if (timestamp.seconds) {
      date = new Date(timestamp.seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    return `Last seen ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  if (!chatId || !user) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <span className="text-text-secondary text-xs">No transmission room targeted.</span>
      </div>
    );
  }

  // Header details
  const partnerName = otherUser ? otherUser.username : 'Loading Operator...';
  const partnerInitials = otherUser ? otherUser.username.slice(0, 2).toUpperCase() : '??';
  const isOnline = otherUser ? otherUser.online : false;

  // Determine if we're in "voice mode" (recording or have a recorded blob ready)
  const isVoiceMode = voice.isRecording || voice.audioBlob !== null;

  return (
    <div className="flex-1 flex flex-col bg-surface/20 border border-border/40 rounded-2xl overflow-hidden glass-panel h-[calc(100vh-140px)] md:h-[calc(100vh-80px)] animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-surface/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center space-x-3.5 min-w-0">
          <Link
            to="/chats"
            className="p-1.5 rounded-full hover:bg-surface-hover text-text-secondary hover:text-white transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>

          {/* User Profile Info */}
          <div className="flex items-center space-x-3 min-w-0">
            <div className="relative flex-shrink-0">
              {otherUser?.profilePicture ? (
                <img
                  src={otherUser.profilePicture}
                  alt={partnerName}
                  className="w-10 h-10 rounded-full object-cover border border-border"
                />
              ) : (
                <div className="w-10 h-10 bg-surface border border-border text-white flex items-center justify-center font-bold text-xs rounded-full">
                  {partnerInitials}
                </div>
              )}
              {isOnline && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-surface rounded-full shadow-lg" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                {partnerName}
              </h3>
              <p className="text-[10px] text-emerald-400 font-semibold tracking-wide flex items-center space-x-1 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400 animate-ping' : 'bg-zinc-600'}`} />
                <span className={isOnline ? 'text-emerald-400' : 'text-text-secondary'}>
                  {isOnline ? 'Active Connection' : otherUser ? formatLastSeen(otherUser.lastSeen) : 'offline'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Security badges */}
        <div className="flex items-center space-x-2">
          <span className="hidden sm:inline-flex items-center space-x-1.5 bg-neutral-900 border border-border px-3 py-1 rounded-full text-[10px] text-text-secondary font-bold select-none">
            <Sparkles size={11} className="text-primary animate-pulse" />
            <span>P2P Shield</span>
          </span>
          <button className="p-2 rounded-full hover:bg-surface-hover text-text-secondary hover:text-red-400 transition-colors">
            <ShieldAlert size={18} />
          </button>
        </div>
      </div>

      {/* Messages timeline */}
      <div
        ref={timelineRef}
        onScroll={handleTimelineScroll}
        className="flex-1 overflow-y-auto p-5 space-y-4"
      >
        {messagesLoading ? (
          <div className="flex flex-col items-center justify-center py-10 space-y-2">
            <Loader2 className="animate-spin text-primary" size={20} />
            <span className="text-[10px] text-text-secondary font-mono">Decrypting timeline...</span>
          </div>
        ) : messages.length > 0 ? (
          messages.map((msg) => {
            const isMe = msg.senderId === user.uid;

            return (
              <div key={msg.messageId} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                <div className={`flex flex-col max-w-[75%] space-y-1`}>
                  {/* Message Bubble */}
                  <div
                    className={`rounded-2xl text-sm leading-relaxed shadow-lg overflow-hidden ${
                      msg.type === 'voice'
                        ? isMe
                          ? 'bg-primary text-white rounded-tr-sm shadow-neon-purple/20'
                          : 'bg-surface border border-border/80 text-white rounded-tl-sm'
                        : isMe
                          ? 'bg-primary text-white px-5 py-3 rounded-tr-sm shadow-neon-purple/20'
                          : 'bg-surface border border-border/80 text-white px-5 py-3 rounded-tl-sm'
                    }`}
                  >
                    {msg.type === 'voice' ? (
                      <VoiceNotePlayer
                        voiceId={msg.voiceId || msg.content}
                        duration={msg.duration}
                        isMine={isMe}
                      />
                    ) : (
                      <p>{msg.content}</p>
                    )}
                  </div>

                  {/* Meta details */}
                  <div className={`flex items-center space-x-1.5 px-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <span className="text-[9px] text-text-muted">{formatTime(msg.timestamp)}</span>
                    {isMe && (
                      <CheckCheck size={11} className={msg.read ? 'text-primary' : 'text-text-muted'} />
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center text-text-muted text-xs">
            <p>No recorded transmissions on this channel.</p>
            <p className="mt-1">All messages are end-to-end encrypted.</p>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── Voice recording strip (shown when recording or blob ready) ── */}
      {isVoiceMode && (
        <div className="px-4 py-3 border-t border-border/30 bg-neutral-950/90 backdrop-blur flex items-center space-x-3 animate-fade-in">
          {voice.isRecording ? (
            /* ── Active recording ── */
            <>
              {/* Pulsing red dot */}
              <span className="relative flex h-3 w-3 flex-shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
              </span>

              <span className="text-sm text-red-400 font-mono font-bold tracking-wider flex-1">
                {voice.formattedDuration}
              </span>

              {/* Stop button */}
              <button
                onClick={voice.stopRecording}
                className="p-2.5 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                aria-label="Stop recording"
              >
                <Square size={16} />
              </button>
            </>
          ) : voice.audioBlob ? (
            /* ── Recorded blob ready to review / send ── */
            <>
              {/* Play / Pause */}
              <button
                onClick={voice.isPlaying ? voice.stopPlayback : voice.playRecording}
                className="p-2.5 rounded-xl bg-primary/20 text-primary hover:bg-primary/30 transition-colors"
                aria-label={voice.isPlaying ? 'Pause playback' : 'Play preview'}
              >
                {voice.isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
              </button>

              {/* Progress + Timer */}
              <div className="flex-1 flex flex-col space-y-1">
                <div className="relative h-1.5 rounded-full overflow-hidden bg-white/10">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-primary/70 transition-all duration-100"
                    style={{ width: `${voice.playbackProgress * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-text-muted font-mono">
                  {voice.formattedDuration}
                </span>
              </div>

              {/* Discard */}
              <button
                onClick={voice.discardRecording}
                className="p-2.5 rounded-xl bg-border/20 text-red-400 hover:bg-red-500/20 transition-colors"
                aria-label="Discard voice note"
              >
                <Trash2 size={16} />
              </button>

              {/* Send */}
              <button
                onClick={handleSendVoice}
                className="p-3 rounded-xl bg-primary text-white hover:bg-primary-hover shadow-neon-purple active:scale-95 transition-all duration-200"
                aria-label="Send voice note"
              >
                <Send size={16} />
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* ── Input panel form ── */}
      {!isVoiceMode && (
        <form
          onSubmit={handleSend}
          className="p-4 border-t border-border/50 bg-surface/50 backdrop-blur-sm flex items-center space-x-3.5"
        >
          {/* Mic button */}
          <button
            type="button"
            onClick={voice.startRecording}
            className="p-2.5 rounded-xl bg-border/20 text-text-secondary hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
            title="Record Voice Note"
            aria-label="Record Voice Note"
          >
            <Mic size={18} />
          </button>

          <div className="relative flex-1 flex items-center">
            <input
              type="text"
              placeholder="Secure message..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full bg-[#0E0E0E] text-white placeholder-text-muted text-xs rounded-xl border border-border/80 pl-4 pr-11 py-3.5 focus:outline-none focus:border-primary transition-all duration-300"
            />
            <button
              type="button"
              className="absolute right-3 text-text-muted hover:text-white transition-colors opacity-50 cursor-not-allowed"
              disabled
              aria-label="Add Emoji"
            >
              <Smile size={18} />
            </button>
          </div>

          <button
            type="submit"
            disabled={!inputText.trim()}
            className="p-3.5 rounded-xl bg-primary text-white hover:bg-primary-hover shadow-neon-purple disabled:opacity-50 disabled:pointer-events-none active:scale-95 transition-all duration-300"
            aria-label="Send Message"
          >
            <Send size={16} />
          </button>
        </form>
      )}
    </div>
  );
};

export default ChatRoom;
