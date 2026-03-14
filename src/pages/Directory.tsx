import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, BusinessProfile } from '../types';
import { useAuth } from '../App';
import { motion } from 'framer-motion';
import { Search, MapPin, Building2, User as UserIcon, MessageSquare } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { getOrCreateChat } from '../services/chatService';

export default function Directory() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'professionals' | 'companies'>('professionals');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const qUsers = query(collection(db, 'users'), where('accountType', '==', 'individual'));
    const qBiz = query(collection(db, 'businesses'));

    const unsubUsers = onSnapshot(qUsers, (snap) => {
      setUsers(snap.docs.map(doc => doc.data() as UserProfile));
    });

    const unsubBiz = onSnapshot(qBiz, (snap) => {
      setBusinesses(snap.docs.map(doc => doc.data() as BusinessProfile));
      setLoading(false);
    });

    return () => { unsubUsers(); unsubBiz(); };
  }, []);

  const handleMessage = async (recipientId: string) => {
    if (!profile) return;
    try {
      const chatId = await getOrCreateChat(profile.uid, recipientId);
      navigate(`/messages?chatId=${chatId}`);
    } catch (error) {
      console.error('Failed to start chat:', error);
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.profession?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.location?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredBiz = businesses.filter(b => 
    b.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.industry.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Industry Directory</h1>
        <p className="text-slate-500">Connect with professionals and organizations</p>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder={`Search ${tab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white shadow-sm"
          />
        </div>
        <div className="flex bg-slate-100 p-1 rounded-2xl">
          <button 
            onClick={() => setTab('professionals')}
            className={`px-6 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === 'professionals' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Professionals
          </button>
          <button 
            onClick={() => setTab('companies')}
            className={`px-6 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === 'companies' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Companies
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-12 text-slate-400">Loading directory...</div>
        ) : tab === 'professionals' ? (
          filteredUsers.map((user) => (
            <motion.div 
              key={user.uid}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all text-center"
            >
              <div className="w-20 h-20 rounded-full bg-slate-100 mx-auto mb-4 overflow-hidden flex items-center justify-center">
                {user.profilePhoto ? (
                  <img src={user.profilePhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <UserIcon className="w-10 h-10 text-slate-300" />
                )}
              </div>
              <h3 className="font-bold text-slate-900 text-lg">{user.name}</h3>
              <p className="text-emerald-600 text-sm font-medium mb-2">{user.profession || 'Professional'}</p>
              <div className="flex items-center justify-center gap-1 text-slate-400 text-xs mb-4">
                <MapPin className="w-3 h-3" />
                {user.location || 'Unknown Location'}
              </div>
              <div className="flex gap-2">
                <button className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-all">
                  View Profile
                </button>
                <button 
                  onClick={() => handleMessage(user.uid)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-200 transition-all"
                >
                  <MessageSquare className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          ))
        ) : (
          filteredBiz.map((biz) => (
            <motion.div 
              key={biz.uid}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 overflow-hidden flex items-center justify-center flex-shrink-0">
                  {biz.logo ? (
                    <img src={biz.logo} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <Building2 className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 truncate">{biz.companyName}</h3>
                  <p className="text-emerald-600 text-sm font-medium truncate">{biz.industry}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-slate-400 text-xs mb-4">
                <MapPin className="w-3 h-3" />
                {biz.location}
              </div>
              <p className="text-slate-500 text-sm line-clamp-2 mb-4 h-10">{biz.description || 'No description provided.'}</p>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleMessage(biz.uid)}
                  className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-all"
                >
                  Message
                </button>
                <button className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all">
                  Details
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
