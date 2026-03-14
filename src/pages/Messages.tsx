import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, where, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { ChatSession, ChatMessage, UserProfile } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Search, User as UserIcon, MoreVertical, Phone, Video, MessageSquare, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useSearchParams } from 'react-router-dom';

export default function Messages() {
  const { profile } = useAuth();
  const [searchParams] = useSearchParams();
  const initialChatId = searchParams.get('chatId');
  
  const [chats, setChats] = useState<(ChatSession & { otherUser?: UserProfile })[]>([]);
  const [activeChat, setActiveChat] = useState<(ChatSession & { otherUser?: UserProfile }) | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profile) return;
    const q = query(collection(db, 'chats'), where('participants', 'array-contains', profile.uid), orderBy('updatedAt', 'desc'));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const chatData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatSession));
      
      // Fetch other user profiles for each chat
      const chatsWithUsers = await Promise.all(chatData.map(async (chat) => {
        const otherUserId = chat.participants.find(id => id !== profile.uid);
        if (otherUserId) {
          const userDoc = await getDoc(doc(db, 'users', otherUserId));
          if (userDoc.exists()) {
            return { ...chat, otherUser: userDoc.data() as UserProfile };
          }
        }
        return chat;
      }));

      setChats(chatsWithUsers);
      setLoading(false);

      // Handle initial chat ID from URL
      if (initialChatId && !activeChat) {
        const targetChat = chatsWithUsers.find(c => c.id === initialChatId);
        if (targetChat) setActiveChat(targetChat);
      }
    });
    return unsubscribe;
  }, [profile, initialChatId]);

  useEffect(() => {
    if (!activeChat) return;
    const q = query(collection(db, `chats/${activeChat.id}/messages`), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage)));
    });
    return unsubscribe;
  }, [activeChat]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !newMessage.trim() || !profile) return;

    const text = newMessage;
    setNewMessage('');

    try {
      await addDoc(collection(db, `chats/${activeChat.id}/messages`), {
        chatId: activeChat.id,
        senderId: profile.uid,
        text,
        createdAt: new Date().toISOString(),
      });

      await updateDoc(doc(db, 'chats', activeChat.id), {
        lastMessage: text,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  return (
    <div className="h-[calc(100vh-120px)] bg-white rounded-3xl border border-slate-200 overflow-hidden flex shadow-sm">
      {/* Sidebar */}
      <div className="w-full md:w-80 border-r border-slate-100 flex flex-col">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search chats..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-slate-400 text-sm">Loading chats...</div>
          ) : chats.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              No messages yet. Start a conversation from the directory!
            </div>
          ) : (
            chats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => setActiveChat(chat)}
                className={`w-full p-4 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left ${
                  activeChat?.id === chat.id ? 'bg-emerald-50 border-r-4 border-emerald-500' : ''
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-slate-200 flex-shrink-0 flex items-center justify-center text-slate-400 overflow-hidden">
                  {chat.otherUser?.profilePhoto ? (
                    <img src={chat.otherUser.profilePhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <UserIcon className="w-6 h-6" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className="font-semibold text-slate-900 truncate">
                      {chat.otherUser?.name || 'User'}
                    </h3>
                    <span className="text-[10px] text-slate-400 uppercase font-bold">
                      {formatDistanceToNow(new Date(chat.updatedAt), { addSuffix: false })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 truncate">{chat.lastMessage || 'No messages yet'}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="hidden md:flex flex-1 flex-col bg-slate-50/30">
        {activeChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button onClick={() => setActiveChat(null)} className="md:hidden p-2 -ml-2 text-slate-500">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 overflow-hidden">
                  {activeChat.otherUser?.profilePhoto ? (
                    <img src={activeChat.otherUser.profilePhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <UserIcon className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{activeChat.otherUser?.name || 'User'}</h3>
                  <p className="text-xs text-emerald-500 font-medium">Online</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"><Phone className="w-5 h-5" /></button>
                <button className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"><Video className="w-5 h-5" /></button>
                <button className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"><MoreVertical className="w-5 h-5" /></button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((msg) => (
                <div 
                  key={msg.id}
                  className={`flex ${msg.senderId === profile?.uid ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] px-4 py-2 rounded-2xl text-sm shadow-sm ${
                    msg.senderId === profile?.uid 
                      ? 'bg-emerald-600 text-white rounded-tr-none' 
                      : 'bg-white text-slate-900 rounded-tl-none border border-slate-100'
                  }`}>
                    {msg.text}
                    <div className={`text-[10px] mt-1 ${msg.senderId === profile?.uid ? 'text-emerald-100' : 'text-slate-400'}`}>
                      {formatDistanceToNow(new Date(msg.createdAt))} ago
                    </div>
                  </div>
                </div>
              ))}
              <div ref={scrollRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-slate-100">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-3 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 border border-transparent focus:bg-white transition-all"
                />
                <button 
                  type="submit"
                  disabled={!newMessage.trim()}
                  className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center hover:bg-emerald-700 transition-all active:scale-90 disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <MessageSquare className="w-10 h-10" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Select a chat</h3>
            <p className="max-w-xs">Pick a conversation from the left to start messaging with professionals or businesses.</p>
          </div>
        )}
      </div>
    </div>
  );
}
