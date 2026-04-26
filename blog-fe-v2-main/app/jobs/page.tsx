import JobList from './JobList';
import { fetchJobs } from '@/app/actions/jobs';
import { JobApiResponse } from '@/types/job';

export default async function JobsPage() {
  let data: JobApiResponse | null = null;
  
  try {
    data = await fetchJobs(1);
  } catch (error) {
    console.error("Error loading jobs:", error);
  }

  const jobs = data?.data?.results || [];
  const totalJobs = data?.data?.page?.total || 0;

  return (
    <div className="min-h-screen  py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 页面标题 */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">
            浏览 <span className="text-primary mx-1">1653</span> 家Web3公司的 
            <span className="text-primary mx-1">{totalJobs}</span> 个职位
          </h1>
        </div>

        {/* 职位列表 (包含筛选) */}
        <JobList initialJobs={jobs} />
      </div>
    </div>
  );
}
