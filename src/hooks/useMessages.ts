import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  subscribeToMessages,
  sendMessage as sendChatMessage,
  markMessagesAsRead,
  type Message,
} from '../services/chats';
import { voiceStorage } from '../services/VoiceStorageService';

/**
 * Real-time messages hook for a specific chatroom.
 * Handles subscribing, sending text & voice, paginating, and marking messages as read.
 */
export const useMessages = (roomId: string | undefined) => {
  const { user } = useAuth();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [limitCount, setLimitCount] = useState(30);

  useEffect(() => {
    if (!roomId || !user) {
      setMessages([]);
      setLoading(false);
      return;
    }

    // Set loading to true initially, but don't flash it when updating limit
    if (messages.length === 0) {
      setLoading(true);
    }

    const unsubscribe = subscribeToMessages(roomId, limitCount, (msgs) => {
      setMessages(msgs);
      setLoading(false);

      // Mark messages as read when we receive them
      markMessagesAsRead(roomId, user.uid).catch(() => {});
    });

    return () => unsubscribe();
  }, [roomId, user, limitCount]);

  // Send standard text message
  const sendMessage = async (content: string): Promise<void> => {
    if (!roomId || !user || !content.trim()) return;
    await sendChatMessage(roomId, user.uid, content.trim(), 'text');
  };

  // Send a voice note
  const sendVoiceNote = async (blob: Blob, durationSecs: number): Promise<void> => {
    if (!roomId || !user) return;

    // 1. Store blob in the local (or future remote) provider
    const voiceId = await voiceStorage.uploadVoice(blob);

    // 2. Write metadata to Firestore
    await sendChatMessage(roomId, user.uid, voiceId, 'voice', {
      duration: durationSecs,
      voiceId,
    });
  };

  // Load more messages (older records)
  const loadMore = () => {
    setLimitCount((prev) => prev + 30);
  };

  return {
    messages,
    loading,
    sendMessage,
    sendVoiceNote,
    loadMore,
  };
};

export default useMessages;
