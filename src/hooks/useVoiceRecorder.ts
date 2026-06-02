import { useState, useRef, useCallback, useEffect } from 'react';

export interface VoiceRecorderState {
  /** Whether the mic is actively recording */
  isRecording: boolean;
  /** Elapsed recording time in seconds */
  duration: number;
  /** Human-readable timer string MM:SS */
  formattedDuration: string;
  /** The finished recording blob (null while recording or before first recording) */
  audioBlob: Blob | null;
  /** Whether the recorded blob is being played back */
  isPlaying: boolean;
  /** Playback progress 0–1 */
  playbackProgress: number;
}

export interface VoiceRecorderActions {
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  playRecording: () => void;
  stopPlayback: () => void;
  discardRecording: () => void;
}

const fmt = (secs: number): string => {
  const m = Math.floor(secs / 60).toString().padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

/**
 * Hook that wraps the MediaRecorder API for voice note capture.
 * Produces an audio/webm Blob that can be stored via VoiceStorageService.
 */
export const useVoiceRecorder = (): VoiceRecorderState & VoiceRecorderActions => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      // Stop any active media tracks
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Choose a supported mime type
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        // Release mic
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start(200); // collect chunks every 200ms
      setIsRecording(true);
      setDuration(0);
      setAudioBlob(null);
      setPlaybackProgress(0);

      // Tick timer
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch {
      alert('🎤 Microphone access is required for voice notes. Please allow permissions and try again.');
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const playRecording = useCallback(() => {
    if (!audioBlob) return;

    // Revoke previous URL
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);

    const url = URL.createObjectURL(audioBlob);
    blobUrlRef.current = url;

    const audio = new Audio(url);
    audioRef.current = audio;

    // Track progress
    const tick = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setPlaybackProgress(audio.currentTime / audio.duration);
      }
      if (!audio.paused) {
        animFrameRef.current = requestAnimationFrame(tick);
      }
    };

    audio.onplay = () => {
      setIsPlaying(true);
      animFrameRef.current = requestAnimationFrame(tick);
    };

    audio.onended = () => {
      setIsPlaying(false);
      setPlaybackProgress(0);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };

    audio.play().catch(() => {
      setIsPlaying(false);
    });
  }, [audioBlob]);

  const stopPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setPlaybackProgress(0);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
  }, []);

  const discardRecording = useCallback(() => {
    stopPlayback();
    setAudioBlob(null);
    setDuration(0);
    setPlaybackProgress(0);
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, [stopPlayback]);

  return {
    isRecording,
    duration,
    formattedDuration: fmt(duration),
    audioBlob,
    isPlaying,
    playbackProgress,
    startRecording,
    stopRecording,
    playRecording,
    stopPlayback,
    discardRecording,
  };
};

export default useVoiceRecorder;
