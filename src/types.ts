export type AccountType = 'individual' | 'business';
export type UserRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'verified';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  gender?: string;
  location?: string;
  profession?: string;
  education?: string;
  experience?: string;
  skills?: string[];
  cvUrl?: string;
  profilePhoto?: string;
  isAvailable?: boolean;
  accountType: AccountType;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: string;
}

export interface BusinessProfile {
  uid: string;
  companyName: string;
  logo?: string;
  industry: string;
  location: string;
  contact: string;
  website?: string;
  description: string;
  employees?: number;
  services?: string[];
  products?: string[];
  createdAt: string;
}

export interface JobListing {
  id: string;
  companyId: string;
  companyName: string;
  companyLogo?: string;
  title: string;
  description: string;
  requirements: string;
  salary?: string;
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'internship';
  createdAt: string;
}

export interface AdListing {
  id: string;
  businessId: string;
  businessName: string;
  title: string;
  description: string;
  imageUrl?: string;
  adType: 'product' | 'service' | 'recruitment' | 'event';
  isSponsored?: boolean;
  likes?: string[];
  createdAt: string;
}

export interface ChatSession {
  id: string;
  participants: string[];
  lastMessage?: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export type ApplicationStatus = 'Applied' | 'Reviewed' | 'Interviewing' | 'Hired' | 'Rejected';

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhoto?: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface JobAlert {
  id: string;
  userId: string;
  keywords: string;
  location?: string;
  createdAt: string;
}
