import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, orderBy, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { JobApplication, ApplicationStatus } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Calendar, CheckCircle, Clock, XCircle, ChevronRight, Briefcase } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function JobApplications() {
  const { profile } = useAuth();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<ApplicationStatus | 'All'>('All');

  useEffect(() => {
    if (!profile || profile.accountType !== 'business') {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'job_applications'), 
      where('companyId', '==', profile.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setApplications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as JobApplication)));
      setLoading(false);
    });

    return unsubscribe;
  }, [profile]);

  const updateStatus = async (applicationId: string, newStatus: ApplicationStatus) => {
    try {
      const appRef = doc(db, 'job_applications', applicationId);
      await updateDoc(appRef, { status: newStatus });
      
      // Notify applicant
      const app = applications.find(a => a.id === applicationId);
      if (app) {
        await addDoc(collection(db, 'notifications'), {
          userId: app.applicantId,
          title: 'Application Update',
          message: `Your application for ${app.jobTitle} has been updated to: ${newStatus}`,
          type: 'application_update',
          read: false,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const filteredApps = filterStatus === 'All' 
    ? applications 
    : applications.filter(app => app.status === filterStatus);

  if (profile?.accountType !== 'business') {
    return (
      <div className="text-center py-20">
        <Briefcase className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-800">Business Access Only</h2>
        <p className="text-slate-500 mt-2">This page is for businesses to track job applications.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Job Applications</h1>
          <p className="text-slate-500">Track and manage candidates for your job listings</p>
        </div>
        
        <div className="flex gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          {['All', 'Applied', 'Reviewed', 'Interviewing', 'Hired', 'Rejected'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status as any)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                filterStatus === status 
                  ? 'bg-emerald-600 text-white shadow-md' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-400">Loading applications...</div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-20 text-center">
          <User className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">No applications found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredApps.map((app) => (
              <motion.div
                key={app.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-all"
              >
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="w-16 h-16 rounded-full bg-slate-100 overflow-hidden flex-shrink-0 border-2 border-white shadow-sm">
                    {app.applicantPhoto ? (
                      <img src={app.applicantPhoto} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400"><User /></div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900">{app.applicantName}</h3>
                        <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
                          <Briefcase className="w-4 h-4" />
                          <span>Applied for </span>
                          <span className="font-bold text-emerald-600">{app.jobTitle}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <StatusBadge status={app.status} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Mail className="w-4 h-4 text-slate-400" />
                        {app.applicantEmail}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        Applied {formatDistanceToNow(new Date(app.createdAt))} ago
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-50">
                      <p className="w-full text-[10px] uppercase font-bold text-slate-400 mb-2">Update Status</p>
                      <button 
                        onClick={() => updateStatus(app.id, 'Reviewed')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600 transition-all"
                      >
                        Reviewed
                      </button>
                      <button 
                        onClick={() => updateStatus(app.id, 'Interviewing')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600 transition-all"
                      >
                        Interviewing
                      </button>
                      <button 
                        onClick={() => updateStatus(app.id, 'Hired')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-600 transition-all"
                      >
                        Hired
                      </button>
                      <button 
                        onClick={() => updateStatus(app.id, 'Rejected')}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-600 hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-all"
                      >
                        Rejected
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
  const styles = {
    Applied: 'bg-blue-50 text-blue-700 border-blue-100',
    Reviewed: 'bg-purple-50 text-purple-700 border-purple-100',
    Interviewing: 'bg-amber-50 text-amber-700 border-amber-100',
    Hired: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    Rejected: 'bg-red-50 text-red-700 border-red-100',
  };

  const icons = {
    Applied: Clock,
    Reviewed: User,
    Interviewing: Calendar,
    Hired: CheckCircle,
    Rejected: XCircle,
  };

  const Icon = icons[status];

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${styles[status]}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}
