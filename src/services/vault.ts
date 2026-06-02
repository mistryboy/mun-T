import {
  collection,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  deleteDoc,
  addDoc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';

export interface VaultItem {
  id: string;
  userId: string;
  title: string;
  url: string;
  type: 'image' | 'video' | 'file';
  size: string;
  resolution: string;
  hash: string;
  albumId: string;
  createdAt: any;
}

export interface VaultAlbum {
  id: string;
  userId: string;
  title: string;
  coverImage: string;
  createdAt: any;
}

/**
 * Fetch all vault items for a specific user (read-only for now).
 */
export const fetchVaultItems = async (userId: string, albumId?: string): Promise<VaultItem[]> => {
  const vaultRef = collection(db, 'vault');
  let q = query(vaultRef, where('userId', '==', userId), orderBy('createdAt', 'desc'));
  
  if (albumId !== undefined) {
    q = query(
      vaultRef,
      where('userId', '==', userId),
      where('albumId', '==', albumId),
      orderBy('createdAt', 'desc')
    );
  }

  const snapshot = await getDocs(q);
  const items: VaultItem[] = [];
  snapshot.forEach((docSnap) => {
    items.push(docSnap.data() as VaultItem);
  });
  return items;
};

/**
 * Fetch all albums for a specific user
 */
export const fetchVaultAlbums = async (userId: string): Promise<VaultAlbum[]> => {
  const albumsRef = collection(db, 'vault_albums');
  const q = query(albumsRef, where('userId', '==', userId), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  const albums: VaultAlbum[] = [];
  snapshot.forEach((docSnap) => {
    albums.push(docSnap.data() as VaultAlbum);
  });
  return albums;
};

/**
 * Create a new vault album/folder in Firestore
 */
export const createVaultAlbum = async (userId: string, title: string): Promise<VaultAlbum> => {
  const albumsRef = collection(db, 'vault_albums');
  const newAlbumData = {
    userId,
    title,
    coverImage: '',
    createdAt: serverTimestamp(),
  };
  const docRef = await addDoc(albumsRef, newAlbumData);
  await updateDoc(docRef, { id: docRef.id });
  return {
    id: docRef.id,
    ...newAlbumData,
    createdAt: new Date(),
  };
};

/**
 * Delete a vault item from Firestore only (storage integration deferred).
 */
export const deleteVaultItem = async (item: VaultItem): Promise<void> => {
  const docRef = doc(db, 'vault', item.id);
  await deleteDoc(docRef);
};
