import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, where, getDocs, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../App';
import { JobListing, JobAlert, JobApplication } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, MapPin, Clock, DollarSign, Plus, Search, Bell, X, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function Jobs() {
  const { profile } = useAuth();
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [alerts, setAlerts] = useState<JobAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateJob, setShowCreateJob] = useState(false);
  const [showCreateAlert, setShowCreateAlert] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [applications, setApplications] = useState<JobApplication[]>([]);

  // New Job Form
  const [jobTitle, setJobTitle] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [jobReq, setJobReq] = useState('');
  const [jobLoc, setJobLoc] = useState('');
  const [jobSalary, setJobSalary] = useState('');
  const [jobType, setJobType] = useState<JobListing['type']>('full-time');

  // New Alert Form
  const [alertKeywords, setAlertKeywords] = useState('');
  const [alertLoc, setAlertLoc] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setJobs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as JobListing)));
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!profile) return;
    const q = query(collection(db, 'job_alerts'), where('userId', '==', profile.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAlerts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as JobAlert)));
    });
    return unsubscribe;
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    const q = query(collection(db, 'job_applications'), where('applicantId', '==', profile.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setApplications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as JobApplication)));
    });
    return unsubscribe;
  }, [profile]);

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

      const docRef = await addDoc(collection(db, 'jobs'), jobData);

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

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !alertKeywords) return;

    try {
      await addDoc(collection(db, 'job_alerts'), {
        userId: profile.uid,
        keywords: alertKeywords,
        location: alertLoc,
        createdAt: new Date().toISOString(),
      });
      setShowCreateAlert(false);
      setAlertKeywords('');
      setAlertLoc('');
    } catch (error) {
      console.error('Failed to create alert:', error);
    }
  };

  const deleteAlert = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'job_alerts', id));
    } catch (error) {
      console.error('Failed to delete alert:', error);
    }
  };

  const handleApply = async (job: JobListing) => {
    if (!profile) return;
    
    const alreadyApplied = applications.some(app => app.jobId === job.id);
    if (alreadyApplied) {
      alert('You have already applied for this job.');
      return;
    }

    try {
      await addDoc(collection(db, 'job_applications'), {
        jobId: job.id,
        jobTitle: job.title,
        companyId: job.companyId,
        applicantId: profile.uid,
        applicantName: profile.name,
        applicantEmail: profile.email,
        applicantPhoto: profile.profilePhoto || '',
        status: 'Applied',
        createdAt: new Date().toISOString(),
      });

      // Notify company
      await addDoc(collection(db, 'notifications'), {
        userId: job.companyId,
        title: 'New Job Application',
        message: `${profile.name} applied for ${job.title}`,
        type: 'application',
        read: false,
        createdAt: new Date().toISOString(),
      });

      alert('Application submitted successfully!');
    } catch (error) {
      console.error('Failed to apply:', error);
    }
  };

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Job Market</h1>
            <p className="text-slate-500">Find your next career opportunity</p>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setShowCreateAlert(true)}
              className="bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-slate-50 transition-all shadow-sm"
            >
              <Bell className="w-5 h-5 text-emerald-600" />
              Job Alert
            </button>
            <button 
              onClick={() => setShowCreateJob(!showCreateJob)}
              className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-medium flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
            >
              <Plus className="w-5 h-5" />
              Post Job
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search jobs, companies, or locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white shadow-sm"
          />
        </div>

        <AnimatePresence>
          {showCreateJob && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-900">Post a New Vacancy</h2>
                <button onClick={() => setShowCreateJob(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleCreateJob} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Job Title</label>
                  <input 
                    type="text" 
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="e.g. Senior Product Designer"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea 
                    required
                    value={jobDesc}
                    onChange={(e) => setJobDesc(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 h-24"
                    placeholder="Job responsibilities..."
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Requirements</label>
                  <textarea 
                    value={jobReq}
                    onChange={(e) => setJobReq(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 h-24"
                    placeholder="Skills, experience, qualifications..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                  <input 
                    type="text" 
                    value={jobLoc}
                    onChange={(e) => setJobLoc(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="Remote or City"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Salary Range</label>
                  <input 
                    type="text" 
                    value={jobSalary}
                    onChange={(e) => setJobSalary(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="e.g. $80k - $120k"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Job Type</label>
                  <select 
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value as any)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="full-time">Full-time</option>
                    <option value="part-time">Part-time</option>
                    <option value="contract">Contract</option>
                    <option value="internship">Internship</option>
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <button type="submit" className="w-full bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-100">
                    Post Job
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showCreateAlert && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="text-xl font-bold text-slate-900">Create Job Alert</h3>
                  <button onClick={() => setShowCreateAlert(false)} className="p-2 hover:bg-slate-100 rounded-full">
                    <X className="w-6 h-6 text-slate-500" />
                  </button>
                </div>
                <form onSubmit={handleCreateAlert} className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Keywords</label>
                    <input 
                      type="text" 
                      required
                      value={alertKeywords}
                      onChange={(e) => setAlertKeywords(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="e.g. Designer, Developer"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Location (Optional)</label>
                    <input 
                      type="text" 
                      value={alertLoc}
                      onChange={(e) => setAlertLoc(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="e.g. Remote, Nairobi"
                    />
                  </div>
                  <div className="pt-4 flex gap-3">
                    <button 
                      type="button" 
                      onClick={() => setShowCreateAlert(false)}
                      className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-all"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="flex-1 bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                    >
                      Create Alert
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 gap-4">
          {loading ? (
            <div className="text-center py-12 text-slate-400">Loading jobs...</div>
          ) : filteredJobs.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200">
              <p className="text-slate-500">No jobs found matching your search.</p>
            </div>
          ) : (
            filteredJobs.map((job) => (
              <motion.div 
                key={job.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
              >
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="w-16 h-16 bg-slate-50 rounded-2xl flex-shrink-0 overflow-hidden flex items-center justify-center">
                    {job.companyLogo ? (
                      <img src={job.companyLogo} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <Briefcase className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{job.title}</h3>
                        <p className="text-emerald-600 font-medium">{job.companyName}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-wider">
                          {job.type}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-4">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {job.location}
                      </div>
                      {job.salary && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          {job.salary}
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatDistanceToNow(new Date(job.createdAt))} ago
                      </div>
                    </div>

                    <p className="text-slate-600 line-clamp-2 mb-4 text-sm leading-relaxed">{job.description}</p>

                    <div className="flex gap-3">
                      <button 
                        onClick={() => handleApply(job)}
                        disabled={applications.some(app => app.jobId === job.id)}
                        className="bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-emerald-700 transition-all active:scale-95 shadow-lg shadow-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {applications.some(app => app.jobId === job.id) ? 'Applied' : 'Apply Now'}
                      </button>
                      <button className="px-6 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-all">
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900">Your Job Alerts</h2>
            <Bell className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No alerts set up yet.</p>
            ) : (
              alerts.map(alert => (
                <div key={alert.id} className="p-3 bg-slate-50 rounded-2xl flex items-center justify-between group">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{alert.keywords}</p>
                    <p className="text-xs text-slate-500">{alert.location || 'Anywhere'}</p>
                  </div>
                  <button 
                    onClick={() => deleteAlert(alert.id)}
                    className="p-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-emerald-600 p-6 rounded-3xl text-white shadow-lg shadow-emerald-100">
          <h3 className="font-bold text-lg mb-2">Premium Career Hub</h3>
          <p className="text-emerald-50 text-sm mb-4">Get noticed by top recruiters and unlock advanced job search tools.</p>
          <button className="w-full bg-white text-emerald-600 py-2 rounded-xl font-bold hover:bg-emerald-50 transition-all">
            Upgrade Now
          </button>
        </div>
      </div>
    </div>
  );
}
