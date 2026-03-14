import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { motion } from 'framer-motion';
import { UserProfile, AccountType, BusinessProfile } from '../types';
import { User, Building2, ArrowRight, Check } from 'lucide-react';

export default function ProfileSetup() {
  const [step, setStep] = useState(1);
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Individual Form
  const [name, setName] = useState(auth.currentUser?.displayName || '');
  const [profession, setProfession] = useState('');
  const [location, setLocation] = useState('');
  
  // Business Form
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');

  const handleComplete = async () => {
    if (!auth.currentUser || !accountType) return;
    setLoading(true);

    try {
      const userProfile: UserProfile = {
        uid: auth.currentUser.uid,
        name: accountType === 'individual' ? name : companyName,
        email: auth.currentUser.email || '',
        accountType,
        role: 'user',
        accountStatus: 'active',
        createdAt: new Date().toISOString(),
        profilePhoto: auth.currentUser.photoURL || undefined,
        profession: accountType === 'individual' ? profession : undefined,
        location: location || '',
      };

      await setDoc(doc(db, 'users', auth.currentUser.uid), userProfile);

      if (accountType === 'business') {
        const businessProfile: BusinessProfile = {
          uid: auth.currentUser.uid,
          companyName,
          industry,
          location,
          contact: auth.currentUser.email || '',
          description: '',
          createdAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'businesses', auth.currentUser.uid), businessProfile);
      }

      window.location.reload(); // Refresh to update auth context
    } catch (error) {
      console.error('Setup failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-xl w-full">
        <div className="mb-8 flex justify-between items-center">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-center flex-1 last:flex-none">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-colors ${
                step >= i ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-400'
              }`}>
                {step > i ? <Check className="w-5 h-5" /> : i}
              </div>
              {i === 1 && (
                <div className={`h-1 flex-1 mx-4 rounded-full transition-colors ${
                  step > 1 ? 'bg-emerald-600' : 'bg-slate-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-3xl shadow-xl p-8 md:p-12"
        >
          {step === 1 ? (
            <>
              <h2 className="text-2xl font-bold text-slate-900 mb-2 text-center">Choose Account Type</h2>
              <p className="text-slate-500 mb-8 text-center">How do you want to use BizConnect?</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => { setAccountType('individual'); setStep(2); }}
                  className={`p-6 rounded-2xl border-2 transition-all text-left group ${
                    accountType === 'individual' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 hover:border-emerald-200'
                  }`}
                >
                  <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <User className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-1">Individual</h3>
                  <p className="text-sm text-slate-500">Showcase skills, apply for jobs, and network.</p>
                </button>

                <button
                  onClick={() => { setAccountType('business'); setStep(2); }}
                  className={`p-6 rounded-2xl border-2 transition-all text-left group ${
                    accountType === 'business' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 hover:border-emerald-200'
                  }`}
                >
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-1">Business</h3>
                  <p className="text-sm text-slate-500">Promote brand, products, and hire talent.</p>
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-slate-900 mb-2 text-center">
                {accountType === 'individual' ? 'Tell us about yourself' : 'Tell us about your company'}
              </h2>
              <p className="text-slate-500 mb-8 text-center">Complete your profile to get started.</p>

              <div className="space-y-4">
                {accountType === 'individual' ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                      <input 
                        type="text" 
                        value={name} 
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Profession</label>
                      <input 
                        type="text" 
                        value={profession} 
                        onChange={(e) => setProfession(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        placeholder="Software Engineer"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                      <input 
                        type="text" 
                        value={companyName} 
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        placeholder="Acme Corp"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Industry</label>
                      <input 
                        type="text" 
                        value={industry} 
                        onChange={(e) => setIndustry(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        placeholder="Technology"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                  <input 
                    type="text" 
                    value={location} 
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    placeholder="New York, USA"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 px-6 py-4 rounded-2xl font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleComplete}
                    disabled={loading}
                    className="flex-[2] bg-emerald-600 text-white px-6 py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all disabled:opacity-50"
                  >
                    {loading ? 'Setting up...' : 'Complete Setup'}
                    {!loading && <ArrowRight className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
