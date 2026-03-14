import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, where, orderBy } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, AccountType } from './types';
import { 
  Home, 
  Briefcase, 
  ShoppingBag, 
  Users as UsersIcon, 
  MessageSquare, 
  Bell, 
  User as UserIcon, 
  LogOut, 
  Search, 
  Plus,
  PlusCircle,
  ShieldCheck,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Auth Context
interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true, isAdmin: false });
export const useAuth = () => useContext(AuthContext);

// Components
import LoginPage from './pages/Login';
import HomePage from './pages/Home';
import ProfileSetupPage from './pages/ProfileSetup';
import DirectoryPage from './pages/Directory';
import JobsPage from './pages/Jobs';
import MarketplacePage from './pages/Marketplace';
import MessagesPage from './pages/Messages';
import AdminPage from './pages/Admin';
import NotificationsPage from './pages/Notifications';
import JobApplicationsPage from './pages/JobApplications';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const docRef = doc(db, 'users', firebaseUser.uid);
        const unsubscribeProfile = onSnapshot(docRef, (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        });
        return () => unsubscribeProfile();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  const isAdmin = profile?.role === 'admin' || user?.email === 'kinofelsen@gmail.com' || user?.email === 'miaosupile@gmail.com';

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin }}>
      <Router>
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
              <Route path="/setup" element={user && !profile ? <ProfileSetupPage /> : (user && profile ? <Navigate to="/" /> : <Navigate to="/login" />)} />
              
              <Route path="/*" element={
                user ? (
                  profile ? (
                    <Layout>
                      <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/directory" element={<DirectoryPage />} />
                        <Route path="/jobs" element={<JobsPage />} />
                        <Route path="/marketplace" element={<MarketplacePage />} />
                        <Route path="/messages" element={<MessagesPage />} />
                        <Route path="/notifications" element={<NotificationsPage />} />
                        <Route path="/job-applications" element={<JobApplicationsPage />} />
                        <Route path="/admin" element={isAdmin ? <AdminPage /> : <Navigate to="/" />} />
                        <Route path="*" element={<Navigate to="/" />} />
                      </Routes>
                    </Layout>
                  ) : <Navigate to="/setup" />
                ) : <Navigate to="/login" />
              } />
            </Routes>
          </AnimatePresence>
        </div>
      </Router>
    </AuthContext.Provider>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  const { profile, isAdmin } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'My Network', path: '/directory', icon: UsersIcon },
    { name: 'Jobs', path: '/jobs', icon: Briefcase },
    { name: 'Marketplace', path: '/marketplace', icon: ShoppingBag },
    { name: 'Messaging', path: '/messages', icon: MessageSquare },
    { name: 'Notifications', path: '/notifications', icon: Bell },
  ];

  if (profile?.accountType === 'business') {
    navItems.push({ name: 'Applications', path: '/job-applications', icon: Briefcase });
  }

  if (isAdmin) {
    navItems.push({ name: 'Admin', path: '/admin', icon: ShieldCheck });
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 h-14 bg-white border-b border-slate-200 z-50 flex justify-center px-4">
        <div className="max-w-6xl w-full flex items-center justify-between h-full">
          {/* Logo and Search */}
          <div className="flex items-center gap-2 flex-1">
            <Link to="/" className="flex-shrink-0">
              <div className="px-2 h-9 bg-[#0a66c2] rounded flex items-center justify-center text-white font-bold text-xl">AFRICAin</div>
            </Link>
            <div className="hidden md:flex items-center bg-[#edf3f8] px-3 py-1.5 rounded w-72 group focus-within:w-96 transition-all border border-transparent focus-within:border-slate-400">
              <Search className="w-4 h-4 text-slate-600 mr-2" />
              <input 
                type="text" 
                placeholder="Search" 
                className="bg-transparent text-sm outline-none w-full placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Nav Items */}
          <div className="flex items-center h-full">
            <Link
              to="/"
              className="hidden lg:flex items-center gap-2 bg-emerald-600 text-white px-4 py-1.5 rounded-full text-sm font-bold hover:bg-emerald-700 transition-all mr-4 shadow-md shadow-emerald-100"
            >
              <Plus className="w-4 h-4" />
              Post
            </Link>
            {navItems.map((item) => (
              <Link
                key={item.name}
                to={item.path}
                className={cn(
                  "flex flex-col items-center justify-center h-full px-3 min-w-[80px] border-b-2 transition-all group",
                  location.pathname === item.path 
                    ? "border-slate-900 text-slate-900" 
                    : "border-transparent text-slate-500 hover:text-slate-900"
                )}
              >
                <div className="relative">
                  <item.icon className="w-6 h-6" />
                  {item.name === 'Notifications' && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-white">3</span>
                  )}
                </div>
                <span className="text-[12px] mt-0.5 hidden sm:block">{item.name}</span>
              </Link>
            ))}

            {/* Profile Dropdown */}
            <div className="flex flex-col items-center justify-center h-full px-3 min-w-[80px] border-b-2 border-transparent text-slate-500 hover:text-slate-900 cursor-pointer group relative">
              <div className="w-6 h-6 rounded-full bg-slate-200 overflow-hidden border border-slate-200">
                {profile?.profilePhoto ? (
                  <img src={profile.profilePhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400"><UserIcon className="w-4 h-4" /></div>
                )}
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="text-[12px] hidden sm:block">Me</span>
                <Menu className="w-3 h-3" />
              </div>
              
              {/* Simple Tooltip/Menu on hover could go here */}
              <div className="absolute top-full right-0 mt-1 w-48 bg-white shadow-xl rounded-lg border border-slate-200 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity py-2">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900">{profile?.name}</p>
                  <p className="text-xs text-slate-500 truncate capitalize">{profile?.accountType}</p>
                </div>
                <button 
                  onClick={() => signOut(auth)}
                  className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="pt-14 min-h-screen">
        <div className="max-w-6xl mx-auto px-4 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
