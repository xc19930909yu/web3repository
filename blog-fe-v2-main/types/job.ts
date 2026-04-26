export interface Tag {
  tagId: number;
  tagName: string;
}

export interface Job {
  topicId: number;
  positionName: string;
  company: string;
  companyLogo: string;
  companySizeName: string;
  base: string;
  officeModeName: string; // e.g. "Remote/On-site"
  workTypeName: string;   // e.g. "Full Time"
  minSalary: number;
  maxSalary: number;
  createTime: number;
  leverName: string;      // e.g. "Urgent"
  tags: Tag[];
  url: string;
}

export interface JobUser {
  id: number;
  nickname: string;
  avatar: string;
  smallAvatar: string;
  topicCount: number;
  commentCount: number;
  fansCount: number;
  followCount: number;
  score: number;
  description: string;
  createTime: number;
  walletAddress: string;
  followed: boolean;
}

export interface JobDetail {
  topicId: number;
  user: JobUser;
  content: string;
  content2?: string;
  content3?: string;
  content5?: string;
  email: string;
  phone: string;
  wechat: string;
  telegram: string;
  positionName: string;
  positionId: number;
  viewCount: number;
  applied: boolean;
  applyCount: number;
  createTime: number;
  url: string;
  workTypeId: number;
  workTypeName: string;
  officeModeId: number;
  officeModeName: string;
  company: string;
  companyIntroduction: string;
  companySizeName: string;
  companyLogo: string;
  companyWebsite: string;
  companyId: number;
  minSalary: number;
  maxSalary: number;
  leverId: number;
  leverName: string;
  location: string;
  tags: Tag[];
  base: string;
  status: number;
}

export interface JobApiResponse {
  errorCode: number;
  message: string;
  data: {
    page: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
    results: Job[];
  };
}

export interface JobDetailApiResponse {
  errorCode: number;
  message: string;
  data: JobDetail;
  success: boolean;
}
