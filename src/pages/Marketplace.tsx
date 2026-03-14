import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { AdListing } from '../types';
import { useAuth } from '../App';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Search, Tag, Filter, ExternalLink, Plus, X, Image as ImageIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getOrCreateChat } from '../services/chatService';

export default function Marketplace() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [ads, setAds] = useState<AdListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<AdListing['adType'] | 'all'>('all');
  const [showCreateOffer, setShowCreateOffer] = useState(false);

  // New Offer Form
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerType, setOfferType] = useState<AdListing['adType']>('product');
  const [offerImage, setOfferImage] = useState('');

  useEffect(() => {
    let q = query(collection(db, 'ads'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAds(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AdListing)));
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !offerTitle || !offerDesc) return;

    try {
      await addDoc(collection(db, 'ads'), {
        businessId: profile.uid,
        businessName: profile.name,
        title: offerTitle,
        description: offerDesc,
        adType: offerType,
        imageUrl: offerImage || undefined,
        createdAt: new Date().toISOString(),
        isSponsored: false,
      });
      setShowCreateOffer(false);
      setOfferTitle('');
      setOfferDesc('');
      setOfferImage('');
    } catch (error) {
      console.error('Failed to post offer:', error);
    }
  };

  const handleContact = async (businessId: string) => {
    if (!profile) return;
    try {
      const chatId = await getOrCreateChat(profile.uid, businessId);
      navigate(`/messages?chatId=${chatId}`);
    } catch (error) {
      console.error('Failed to start chat:', error);
    }
  };

  const filteredAds = ads.filter(ad => {
    const matchesSearch = ad.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          ad.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || ad.adType === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Business Marketplace</h1>
          <p className="text-slate-500">Discover products, services, and industrial equipment</p>
        </div>
        <button 
          onClick={() => setShowCreateOffer(true)}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-emerald-700 transition-all self-start"
        >
          <Plus className="w-5 h-5" />
          Post Offer
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search products, services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white shadow-sm"
          />
        </div>
        <div className="flex bg-slate-100 p-1 rounded-2xl overflow-x-auto no-scrollbar">
          {['all', 'product', 'service', 'recruitment', 'event'].map((f) => (
            <button 
              key={f}
              onClick={() => setFilter(f as any)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                filter === f ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showCreateOffer && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Post an Offer</h3>
                <button onClick={() => setShowCreateOffer(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-6 h-6 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleCreateOffer} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Offer Title</label>
                  <input 
                    type="text" 
                    required
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="e.g. Industrial Solar Panels"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea 
                    required
                    value={offerDesc}
                    onChange={(e) => setOfferDesc(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 h-32"
                    placeholder="Describe your product or service..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
                    <select 
                      value={offerType}
                      onChange={(e) => setOfferType(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="product">Product</option>
                      <option value="service">Service</option>
                      <option value="event">Event</option>
                      <option value="recruitment">Recruitment</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Image URL (Optional)</label>
                    <div className="relative">
                      <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="url" 
                        value={offerImage}
                        onChange={(e) => setOfferImage(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setShowCreateOffer(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                  >
                    Post Offer
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-12 text-slate-400">Loading marketplace...</div>
        ) : filteredAds.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
            <p className="text-slate-500">No items found matching your criteria.</p>
          </div>
        ) : (
          filteredAds.map((ad) => (
            <motion.div 
              key={ad.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col"
            >
              <div className="aspect-square bg-slate-100 relative overflow-hidden group">
                {ad.imageUrl ? (
                  <img src={ad.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <ShoppingBag className="w-12 h-12" />
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-emerald-700 rounded-full text-xs font-bold shadow-sm uppercase">
                    {ad.adType}
                  </span>
                </div>
                {ad.isSponsored && (
                  <div className="absolute top-3 right-3">
                    <span className="px-3 py-1 bg-emerald-600 text-white rounded-full text-[10px] font-bold shadow-sm uppercase tracking-wider">
                      Sponsored
                    </span>
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="mb-3">
                  <h3 className="font-bold text-slate-900 text-lg line-clamp-1 mb-1">{ad.title}</h3>
                  <p className="text-emerald-600 text-sm font-medium">{ad.businessName}</p>
                </div>
                <p className="text-slate-500 text-sm line-clamp-3 mb-6 flex-1">{ad.description}</p>
                
                <div className="flex gap-2 mt-auto">
                  <button 
                    onClick={() => handleContact(ad.businessId)}
                    className="flex-1 bg-slate-900 text-white py-2 rounded-xl text-sm font-semibold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                  >
                    Contact Seller
                  </button>
                  <button className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-emerald-600 hover:border-emerald-200 transition-all">
                    <ExternalLink className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
