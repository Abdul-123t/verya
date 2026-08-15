export interface User {
  id: string;
  email: string;
  fullName: string;
  username: string;
  isAdmin?: boolean;
  emailVerified?: boolean;
  phoneNumber?: string;
  phoneVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  userId: string;
  avatarUrl?: string;
  bio?: string;
  experienceLevel?: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  availability?: 'Full-time' | 'Part-time' | 'Flexible' | 'Advisory';
  location?: string;
  timezone?: string;
  portfolioUrl?: string;
  githubUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Skill {
  id: string;
  name: string;
  category: 'Engineering' | 'Design' | 'Business' | 'Creative' | 'Research';
}

export interface UserSkill {
  id: string;
  userId: string;
  skillId: string;
  skillName: string;
  category: string;
  proficiency: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface UserInterest {
  id: string;
  userId: string;
  interest: string;
}

export interface FullUser {
  user: User;
  profile: UserProfile;
  skills: UserSkill[];
  interests: string[];
}

export interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
