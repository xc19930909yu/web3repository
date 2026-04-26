'use server';

import { JobApiResponse, JobDetailApiResponse } from '@/types/job';

export async function fetchJobs(
  page: number = 1, 
  limit: number = 20,
  workTypeId?: number,
  officeModeId?: number,
  minSalary?: number,
  keyword?: string
): Promise<JobApiResponse> {
  let url = `https://dejob.ai/api/worker/topics?page=${page}&limit=${limit}`;
  
  if (workTypeId !== undefined) {
    url += `&workTypeId=${workTypeId}`;
  }
  
  if (officeModeId !== undefined) {
    url += `&officeModeId=${officeModeId}`;
  }

  if (minSalary !== undefined) {
    url += `&minSalary=${minSalary}`;
  }

  if (keyword) {
    url += `&keyword=${encodeURIComponent(keyword)}`;
  }

  const res = await fetch(url, {
    next: { revalidate: 60 },
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });
  
  if (!res.ok) {
    throw new Error('Failed to fetch jobs');
  }

  return res.json();
}

export async function fetchJobDetail(id: string): Promise<JobDetailApiResponse> {
  const url = `https://dejob.ai/api/worker/${id}`;
  
  const res = await fetch(url, {
    next: { revalidate: 60 },
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });

  if (!res.ok) {
    throw new Error('Failed to fetch job detail');
  }

  return res.json();
}
