import React, { useState } from 'react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { auth } from '../firebase';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, ShoppingBag, Users, Mail, Lock, User as UserIcon, ArrowRight, AlertCircle } from 'lucide-react';

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error('Login failed:', error);
      setError('Google login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-emerald-50 to-slate-100">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 md:p-10 text-center"
      >
        <div className="px-6 h-16 bg-[#0a66c2] rounded-2xl flex items-center justify-center text-white font-bold text-3xl mx-auto mb-6 shadow-lg shadow-blue-200 w-fit">
          AFRICAin
        </div>
        
        <h1 className="text-2xl font-bold text-slate-900 mb-1">BizConnect</h1>
        <p className="text-slate-500 mb-8 text-sm">Professional Social & Industry Network</p>

        <div className="space-y-6">
          <p className="text-slate-600 text-sm">
            Join the professional community. Connect, share, and grow your career.
          </p>

          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-xl">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white border border-slate-200 text-slate-700 py-3 rounded-xl font-medium flex items-center justify-center gap-3 hover:bg-slate-50 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <img src="https://www.google.com/favicon.ico" alt="" className="w-5 h-5" />
                Continue with Google
              </>
            )}
          </button>
        </div>

        <p className="mt-12 text-[10px] text-slate-400 uppercase tracking-widest font-bold">
          Secure Professional Authentication
        </p>
      </motion.div>
    </div>
  );
}
