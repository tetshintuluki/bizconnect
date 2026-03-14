import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, getDocs, where, updateDoc, doc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { AdListing, UserProfile, JobAlert } from '../types';
import { motion } from 'framer-motion';
import { Image, MoreHorizontal, MessageCircle, Share2, Heart, Plus, User as UserIcon, Briefcase, ShoppingBag, X, AlertCircle, Calendar } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function Home() {
  const { profile } = useAuth();
  const [ads, setAds] = useState<AdListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateAd, setShowCreateAd] = useState(false);
  const [showCreateJob, setShowCreateJob] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  
  // Profile Edit Form
  const [newName, setNewName] = useState(profile?.name || '');
  const [newProfession, setNewProfession] = useState(profile?.profession || '');
  const [newLocation, setNewLocation] = useState(profile?.location || '');

  // New Ad Form
  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adType, setAdType] = useState<AdListing['adType']>('product');
  const [adImage, setAdImage] = useState('');

  // New Job Form
  const [jobTitle, setJobTitle] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [jobReq, setJobReq] = useState('');
  const [jobLoc, setJobLoc] = useState('');
  const [jobSalary, setJobSalary] = useState('');
  const [jobType, setJobType] = useState<'full-time' | 'part-time' | 'contract' | 'internship'>('full-time');

  useEffect(() => {
    const q = query(collection(db, 'ads'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAds(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AdListing)));
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      const { doc, updateDoc } = await import('firebase/firestore');
      const userRef = doc(db, 'users', profile.uid);
      await updateDoc(userRef, {
        name: newName,
        profession: newProfession,
        location: newLocation,
      });
      setShowEditProfile(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !adTitle || !adDesc) return;

    try {
      await addDoc(collection(db, 'ads'), {
        businessId: profile.uid,
        businessName: profile.name,
        title: adTitle,
        description: adDesc,
        adType,
        imageUrl: adImage || undefined,
        likes: [],
        createdAt: new Date().toISOString(),
        isSponsored: false,
      });
      setShowCreateAd(false);
      setAdTitle('');
      setAdDesc('');
      setAdImage('');
    } catch (error) {
      console.error('Failed to post ad:', error);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !jobTitle || !jobDesc) return;

    try {
      const jobData = {
        companyId: profile.uid,
        companyName: profile.name,
        companyLogo: profile.profilePhoto || '',
        title: jobTitle,
        description: jobDesc,
        requirements: jobReq,
        location: jobLoc,
        salary: jobSalary,
        type: jobType,
        createdAt: new Date().toISOString(),
      };

      await addDoc(collection(db, 'jobs'), jobData);

      // Trigger alerts
      const alertsSnap = await getDocs(collection(db, 'job_alerts'));
      alertsSnap.docs.forEach(async (alertDoc) => {
        const alert = alertDoc.data() as JobAlert;
        const matchesKeywords = jobTitle.toLowerCase().includes(alert.keywords.toLowerCase()) || 
                                jobDesc.toLowerCase().includes(alert.keywords.toLowerCase());
        const matchesLocation = !alert.location || jobLoc.toLowerCase().includes(alert.location.toLowerCase());

        if (matchesKeywords && matchesLocation && alert.userId !== profile.uid) {
          await addDoc(collection(db, 'notifications'), {
            userId: alert.userId,
            title: 'New Job Match!',
            message: `${profile.name} posted a new job: ${jobTitle}`,
            type: 'job',
            read: false,
            createdAt: new Date().toISOString(),
          });
        }
      });

      setShowCreateJob(false);
      setJobTitle('');
      setJobDesc('');
      setJobReq('');
      setJobLoc('');
      setJobSalary('');
    } catch (error) {
      console.error('Failed to post job:', error);
    }
  };

  const handleLike = async (adId: string, currentLikes: string[] = []) => {
    if (!profile) return;

    const adRef = doc(db, 'ads', adId);
    const isLiked = currentLikes.includes(profile.uid);

    try {
      await updateDoc(adRef, {
        likes: isLiked ? arrayRemove(profile.uid) : arrayUnion(profile.uid)
      });
    } catch (error) {
      console.error('Failed to update like:', error);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Left Column: Profile Summary & Suggestions */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
          <div className="h-14 bg-[#0a66c2] relative">
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full border-2 border-white bg-white overflow-hidden">
              {profile?.profilePhoto ? (
                <img src={profile.profilePhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
                  <UserIcon className="w-8 h-8" />
                </div>
              )}
            </div>
          </div>
          <div className="pt-10 pb-4 px-4 text-center border-b border-slate-100">
            <h2 className="font-bold text-slate-900 hover:underline cursor-pointer">{profile?.name}</h2>
            <p className="text-xs text-slate-500 mt-1">{profile?.accountType === 'business' ? 'Company Page' : (profile?.profession || 'Professional Profile')}</p>
            <button 
              onClick={() => {
                setNewName(profile?.name || '');
                setNewProfession(profile?.profession || '');
                setNewLocation(profile?.location || '');
                setShowEditProfile(true);
              }}
              className="mt-2 text-[10px] text-[#0a66c2] font-bold hover:underline"
            >
              Edit Profile
            </button>
          </div>
          <div className="py-3 px-4 text-xs space-y-2">
            <div className="flex justify-between text-slate-500">
              <span>Profile viewers</span>
              <span className="text-[#0a66c2] font-bold">42</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Post impressions</span>
              <span className="text-[#0a66c2] font-bold">128</span>
            </div>
          </div>
          <div className="p-3 border-t border-slate-100 bg-slate-50/50 hover:bg-slate-100 cursor-pointer transition-colors">
            <p className="text-[10px] text-slate-500 uppercase font-bold">My Items</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-3 shadow-sm sticky top-20">
          <p className="text-xs font-bold text-slate-900 mb-3">Recent</p>
          <div className="space-y-2">
            {['#networking', '#business', '#innovation'].map(tag => (
              <div key={tag} className="flex items-center gap-2 text-xs text-slate-500 hover:bg-slate-100 p-1 rounded cursor-pointer">
                <span>{tag}</span>
              </div>
            ))}
          </div>
          
          <div className="mt-6 pt-6 border-t border-slate-100">
            <h3 className="font-bold text-slate-900 text-xs mb-3">Trending News</h3>
            <div className="space-y-3">
              {[
                { title: 'The future of remote work', meta: '2d ago' },
                { title: 'Top 10 skills for 2026', meta: '1d ago' },
              ].map((news, i) => (
                <div key={i} className="group cursor-pointer">
                  <p className="text-[11px] font-bold text-slate-800 group-hover:underline leading-snug">{news.title}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{news.meta}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Center Column: Feed */}
      <div className="lg:col-span-3 space-y-4">
        {/* Create Post Box */}
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="flex gap-3 mb-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 overflow-hidden flex-shrink-0">
              {profile?.profilePhoto ? (
                <img src={profile.profilePhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400"><UserIcon /></div>
              )}
            </div>
            <button 
              onClick={() => { setAdType('event'); setShowCreateAd(true); }}
              className="flex-1 bg-white border border-slate-300 rounded-full px-4 text-left text-sm font-medium text-slate-500 hover:bg-slate-100 transition-colors"
            >
              Start a post
            </button>
          </div>
          <div className="flex justify-between px-2">
            <button 
              onClick={() => { setAdType('event'); setShowCreateAd(true); }}
              className="flex-1 flex items-center justify-center gap-2 text-sm text-slate-500 hover:bg-slate-100 p-2 rounded transition-colors"
            >
              <Image className="w-5 h-5 text-[#378fe9]" />
              <span className="hidden sm:inline">Media</span>
            </button>
            <button 
              onClick={() => setShowCreateJob(true)}
              className="flex-1 flex items-center justify-center gap-2 text-sm text-slate-500 hover:bg-slate-100 p-2 rounded transition-colors"
            >
              <Briefcase className="w-5 h-5 text-[#a872e8]" />
              <span className="hidden sm:inline">Job</span>
            </button>
            <button 
              onClick={() => { setAdType('event'); setShowCreateAd(true); }}
              className="flex-1 flex items-center justify-center gap-2 text-sm text-slate-500 hover:bg-slate-100 p-2 rounded transition-colors"
            >
              <Calendar className="w-5 h-5 text-[#c37d16]" />
              <span className="hidden sm:inline">Event</span>
            </button>
            <button 
              onClick={() => { setAdType('product'); setShowCreateAd(true); }}
              className="flex-1 flex items-center justify-center gap-2 text-sm text-slate-500 hover:bg-slate-100 p-2 rounded transition-colors"
            >
              <ShoppingBag className="w-5 h-5 text-[#e7a33e]" />
              <span className="hidden sm:inline">Offer</span>
            </button>
          </div>
        </div>

        {showEditProfile && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-medium text-slate-800">Edit Profile</h3>
                <button onClick={() => setShowEditProfile(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-6 h-6 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleUpdateProfile} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                  <input 
                    type="text" 
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                  />
                </div>
                {profile?.accountType === 'individual' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Profession</label>
                    <input 
                      type="text" 
                      value={newProfession}
                      onChange={(e) => setNewProfession(e.target.value)}
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                  <input 
                    type="text" 
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                  />
                </div>
                <div className="flex justify-end pt-4">
                  <button 
                    type="submit" 
                    className="bg-[#0a66c2] text-white px-6 py-2 rounded-full font-bold hover:bg-[#004182]"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

        {showCreateAd && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="bg-white w-full max-w-xl rounded-xl shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-medium text-slate-800">
                  {adType === 'event' ? 'Create an Event' : adType === 'product' ? 'Create an Offer' : 'Create a Post'}
                </h3>
                <button onClick={() => setShowCreateAd(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-6 h-6 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleCreateAd} className="p-6 space-y-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 overflow-hidden">
                    {profile?.profilePhoto && <img src={profile.profilePhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{profile?.name}</p>
                    <p className="text-xs text-slate-500">Post to Anyone</p>
                  </div>
                </div>
                <textarea 
                  value={adDesc}
                  onChange={(e) => setAdDesc(e.target.value)}
                  className="w-full text-lg outline-none min-h-[150px] placeholder:text-slate-400"
                  placeholder="What do you want to talk about?"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input 
                    type="text" 
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                    placeholder="Title (Optional)"
                  />
                  <input 
                    type="url" 
                    value={adImage}
                    onChange={(e) => setAdImage(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                    placeholder="Image URL (Optional)"
                  />
                </div>
                <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                  <select 
                    value={adType}
                    onChange={(e) => setAdType(e.target.value as any)}
                    className="text-sm border-none outline-none bg-slate-50 rounded px-2 py-1"
                  >
                    <option value="event">Event</option>
                    <option value="product">Product Offer</option>
                    <option value="service">Service Offer</option>
                    <option value="recruitment">Recruitment</option>
                  </select>
                  <button 
                    type="submit" 
                    disabled={!adDesc}
                    className="bg-[#0a66c2] text-white px-6 py-1.5 rounded-full font-bold hover:bg-[#004182] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Post
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

        {showCreateJob && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-900">Post a Job</h3>
                <button onClick={() => setShowCreateJob(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-6 h-6 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleCreateJob} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Job Title</label>
                    <input 
                      type="text" 
                      required
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                      placeholder="e.g. Senior Product Designer"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                    <textarea 
                      required
                      value={jobDesc}
                      onChange={(e) => setJobDesc(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2] h-24"
                      placeholder="Job responsibilities..."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Requirements</label>
                    <textarea 
                      value={jobReq}
                      onChange={(e) => setJobReq(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2] h-24"
                      placeholder="Skills, experience, qualifications..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                    <input 
                      type="text" 
                      value={jobLoc}
                      onChange={(e) => setJobLoc(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                      placeholder="Remote or City"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Salary Range</label>
                    <input 
                      type="text" 
                      value={jobSalary}
                      onChange={(e) => setJobSalary(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                      placeholder="e.g. $80k - $120k"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Job Type</label>
                    <select 
                      value={jobType}
                      onChange={(e) => setJobType(e.target.value as any)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#0a66c2]"
                    >
                      <option value="full-time">Full-time</option>
                      <option value="part-time">Part-time</option>
                      <option value="contract">Contract</option>
                      <option value="internship">Internship</option>
                    </select>
                  </div>
                </div>
                <div className="pt-4 flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setShowCreateJob(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 bg-[#0a66c2] text-white px-4 py-2.5 rounded-xl font-semibold hover:bg-[#004182] transition-all"
                  >
                    Post Job
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

        {/* Feed */}
        <div className="space-y-2">
          {loading ? (
            <div className="text-center py-12 text-slate-400">Loading feed...</div>
          ) : ads.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border border-slate-200">
              <p className="text-slate-500">No updates yet. Follow some companies to see their posts!</p>
            </div>
          ) : (
            ads.map((ad) => (
              <motion.div 
                key={ad.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm mb-2"
              >
                <div className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center text-slate-400 overflow-hidden">
                      <Building2 className="w-8 h-8" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 hover:text-[#0a66c2] hover:underline cursor-pointer">{ad.businessName}</h3>
                      <p className="text-[11px] text-slate-500">
                        {formatDistanceToNow(new Date(ad.createdAt))} ago • <span className="capitalize">{ad.adType}</span>
                      </p>
                    </div>
                  </div>
                  <button className="text-slate-500 hover:bg-slate-100 p-1.5 rounded-full">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                </div>

                <div className="px-4 pb-3">
                  {ad.title && <h4 className="font-bold text-sm text-slate-900 mb-1">{ad.title}</h4>}
                  <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{ad.description}</p>
                </div>

                {ad.imageUrl && (
                  <div className="aspect-video bg-slate-100 border-y border-slate-100">
                    <img src={ad.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                )}

                <div className="px-4 py-1 border-t border-slate-50 flex flex-col">
                  {ad.likes && ad.likes.length > 0 && (
                    <div className="px-2 py-1.5 text-xs text-slate-500 flex items-center gap-1">
                      <Heart className="w-3 h-3 fill-red-500 text-red-500" />
                      <span>{ad.likes.length} {ad.likes.length === 1 ? 'like' : 'likes'}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => handleLike(ad.id, ad.likes)}
                      className={`flex-1 py-2.5 flex items-center justify-center gap-2 rounded transition-colors text-sm font-bold ${
                        ad.likes?.includes(profile?.uid || '') 
                          ? 'text-red-500 hover:bg-red-50' 
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${ad.likes?.includes(profile?.uid || '') ? 'fill-current' : ''}`} />
                      <span>Like</span>
                    </button>
                    <button className="flex-1 py-2.5 flex items-center justify-center gap-2 text-slate-500 hover:bg-slate-100 rounded transition-colors text-sm font-bold">
                      <MessageCircle className="w-5 h-5" />
                      <span>Comment</span>
                    </button>
                    <button className="flex-1 py-2.5 flex items-center justify-center gap-2 text-slate-500 hover:bg-slate-100 rounded transition-colors text-sm font-bold">
                      <Share2 className="w-5 h-5" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function Building2({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
      <path d="M10 6h4"/>
      <path d="M10 10h4"/>
      <path d="M10 14h4"/>
      <path d="M10 18h4"/>
    </svg>
  );
}
