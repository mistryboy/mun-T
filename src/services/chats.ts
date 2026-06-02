import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  collection,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
  where,
  getDocs,
  increment,
  limit,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';

export interface ChatRoom {
  roomId: string;
  participants: string[];
  lastMessage: string;
  lastTimestamp: unknown;
  unreadCounts: Record<string, number>;
}

export interface Message {
  messageId: string;
  roomId: string;
  senderId: string;
  content: string;
  type: 'text' | 'voice';
  timestamp: unknown;
  read: boolean;
  /** Duration in seconds (voice notes only) */
  duration?: number;
  /** Local VoiceStorageService key (voice notes only) */
  voiceId?: string;
}

/**
 * Generate a deterministic room ID from two user UIDs.
 * Always sorted alphabetically to prevent duplicates.
 */
export const getRoomId = (uid1: string, uid2: string): string => {
  return [uid1, uid2].sort().join('_');
};

/**
 * Get or create a chatroom between two users.
 * Uses deterministic room ID to prevent duplicates.
 */
export const getOrCreateChatRoom = async (
  currentUid: string,
  otherUid: string
): Promise<ChatRoom> => {
  const roomId = getRoomId(currentUid, otherUid);
  const roomRef = doc(db, 'chatrooms', roomId);
  const roomSnap = await getDoc(roomRef);

  if (roomSnap.exists()) {
    return roomSnap.data() as ChatRoom;
  }

  // Create a new chatroom
  const newRoom: ChatRoom = {
    roomId,
    participants: [currentUid, otherUid],
    lastMessage: '',
    lastTimestamp: serverTimestamp(),
    unreadCounts: {
      [currentUid]: 0,
      [otherUid]: 0,
    },
  };

  await setDoc(roomRef, newRoom);
  return newRoom;
};

/**
 * Send a message to a chatroom.
 * Supports text and voice note types.
 */
export const sendMessage = async (
  roomId: string,
  senderId: string,
  content: string,
  type: 'text' | 'voice' = 'text',
  metadata?: { duration?: number; voiceId?: string }
): Promise<void> => {
  // 1. Add message document to the messages subcollection
  const messagesRef = collection(db, 'chatrooms', roomId, 'messages');
  await addDoc(messagesRef, {
    roomId,
    senderId,
    content,
    type,
    timestamp: serverTimestamp(),
    createdAt: serverTimestamp(),
    read: false,
    ...(metadata || {}),
  });

  // 2. Get the chatroom to find other participants
  const roomRef = doc(db, 'chatrooms', roomId);
  const roomSnap = await getDoc(roomRef);

  if (roomSnap.exists()) {
    const roomData = roomSnap.data() as ChatRoom;
    // Build unread count updates: increment for everyone except the sender
    const unreadUpdates: Record<string, unknown> = {};
    for (const participantUid of roomData.participants) {
      if (participantUid !== senderId) {
        unreadUpdates[`unreadCounts.${participantUid}`] = increment(1);
      }
    }

    // 3. Update the chatroom metadata
    const lastMsg =
      type === 'voice'
        ? `🎤 Voice Note (${metadata?.duration ? `${Math.floor(metadata.duration / 60)}:${(metadata.duration % 60).toString().padStart(2, '0')}` : '0:00'})`
        : content;

    await updateDoc(roomRef, {
      lastMessage: lastMsg,
      lastTimestamp: serverTimestamp(),
      ...unreadUpdates,
    });
  }
};

/**
 * Mark all messages in a chatroom as read for a specific user.
 * Also resets the unread count for that user.
 */
export const markMessagesAsRead = async (
  roomId: string,
  readerId: string
): Promise<void> => {
  // Reset the reader's unread count on the chatroom document
  const roomRef = doc(db, 'chatrooms', roomId);
  await updateDoc(roomRef, {
    [`unreadCounts.${readerId}`]: 0,
  });

  // Mark individual unread messages as read
  const messagesRef = collection(db, 'chatrooms', roomId, 'messages');
  const q = query(
    messagesRef,
    where('read', '==', false),
    where('senderId', '!=', readerId)
  );
  const snapshot = await getDocs(q);
  const updates = snapshot.docs.map((docSnap) =>
    updateDoc(docSnap.ref, { read: true })
  );
  await Promise.all(updates);
};

/**
 * Subscribe to real-time messages in a chatroom.
 * Returns an unsubscribe function.
 */
export const subscribeToMessages = (
  roomId: string,
  limitCount: number,
  callback: (messages: Message[]) => void
): Unsubscribe => {
  const messagesRef = collection(db, 'chatrooms', roomId, 'messages');
  const q = query(messagesRef, orderBy('timestamp', 'desc'), limit(limitCount));

  return onSnapshot(q, (snapshot) => {
    const messages: Message[] = [];
    snapshot.forEach((docSnap) => {
      messages.push({
        messageId: docSnap.id,
        ...docSnap.data(),
      } as Message);
    });
    // Reverse to chronological order (ascending) for UI timeline
    messages.reverse();
    callback(messages);
  });
};

/**
 * Subscribe to real-time chatroom list for a specific user.
 * Returns an unsubscribe function.
 */
export const subscribeToInbox = (
  uid: string,
  callback: (rooms: ChatRoom[]) => void
): Unsubscribe => {
  const chatroomsRef = collection(db, 'chatrooms');
  const q = query(
    chatroomsRef,
    where('participants', 'array-contains', uid)
  );

  return onSnapshot(q, (snapshot) => {
    const rooms: ChatRoom[] = [];
    snapshot.forEach((docSnap) => {
      rooms.push(docSnap.data() as ChatRoom);
    });
    
    // Sort client-side by lastTimestamp desc (handles Firestore Timestamp objects and ServerTimestamp null states)
    rooms.sort((a, b) => {
      const getMs = (timestamp: any) => {
        if (!timestamp) return Date.now(); // Put new/pending updates at the top
        if (typeof timestamp.toMillis === 'function') return timestamp.toMillis();
        if (timestamp.seconds) return timestamp.seconds * 1000;
        return new Date(timestamp).getTime();
      };
      return getMs(b.lastTimestamp) - getMs(a.lastTimestamp);
    });

    callback(rooms);
  });
};
