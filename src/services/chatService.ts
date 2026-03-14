import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { ChatSession } from '../types';

export async function getOrCreateChat(user1Id: string, user2Id: string): Promise<string> {
  // Sort IDs to ensure consistent chatId if we were using composite IDs, 
  // but here we'll just search for a session with these two participants.
  const participants = [user1Id, user2Id].sort();
  
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', user1Id)
  );
  
  const snapshot = await getDocs(q);
  const existingChat = snapshot.docs.find(doc => {
    const data = doc.data() as ChatSession;
    return data.participants.includes(user2Id) && data.participants.length === 2;
  });

  if (existingChat) {
    return existingChat.id;
  }

  // Create new chat
  const newChat = await addDoc(collection(db, 'chats'), {
    participants,
    lastMessage: '',
    updatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  });

  return newChat.id;
}
