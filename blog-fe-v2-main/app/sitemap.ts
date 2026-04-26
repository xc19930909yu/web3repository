import { MetadataRoute } from 'next'
import { createClient } from '@/lib/supabase/server'
import { fetchJobs } from '@/app/actions/jobs'
import { Job } from '@/types/job'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient()
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.zood.cn'

  // 1. Static Routes
  const staticRoutes = [
    '',
    '/login',
    '/faucet',
    '/posts',
    '/qas',
    '/interview',
    '/interview/reserve',
    '/interview/reserve/comprehensive',
    '/interview/reserve/resume',
    '/jobs',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 1,
  }))

  // 2. Dynamic Routes: Posts
  const { data: posts } = await supabase
    .from('posts')
    .select('slug, updated_at')
    .eq('published', true)
    
  const postRoutes = (posts || []).map((post) => ({
    url: `${baseUrl}/posts/${post.slug}`,
    lastModified: new Date(post.updated_at || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  // 3. Dynamic Routes: Categories (post_cates)
  const { data: categories } = await supabase
    .from('post_cates')
    .select('slug, created_at')

  const categoryRoutes = (categories || []).map((category) => ({
    url: `${baseUrl}/categories/${category.slug}`,
    lastModified: new Date(category.created_at || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))
  
  // 4. Dynamic Routes: Interview Collections
  const { data: collections } = await supabase
    .from('interview_collections')
    .select('id, updated_at')
    
  const collectionRoutes = (collections || []).map((col) => ({
    url: `${baseUrl}/interview/${col.id}`,
    lastModified: new Date(col.updated_at || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  // 5. Dynamic Routes: Interview Questions
  const { data: questions } = await supabase
    .from('interview_question')
    .select('id, updated_at')
    
  const questionRoutes = (questions || []).map((q) => ({
    url: `${baseUrl}/interview/question/${q.id}`,
    lastModified: new Date(q.updated_at || new Date()),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))
  
  // 6. Dynamic Routes: QAs
    const { data: qas } = await supabase
    .from('qa')
    .select('id, updated_at')
    .eq('is_public', true)
    
  const qaRoutes = (qas || []).map((qa) => ({
    url: `${baseUrl}/qas/${qa.id}`,
    lastModified: new Date(qa.updated_at || new Date()),
    changeFrequency: 'daily' as const,
    priority: 0.7,
  }))

  // 7. Dynamic Routes: Jobs
  let jobRoutes: MetadataRoute.Sitemap = []
  try {
     const jobsData = await fetchJobs(1, 100)
     if (jobsData.data && jobsData.data.results) {
        jobRoutes = jobsData.data.results.map((job: Job) => ({
            url: `${baseUrl}/jobs/${job.topicId}`,
            lastModified: new Date(job.createTime),
            changeFrequency: 'daily' as const,
            priority: 0.6,
        }))
     }
  } catch (error) {
    console.error('Failed to fetch jobs for sitemap', error)
  }

  return [
    ...staticRoutes,
    ...postRoutes,
    ...categoryRoutes,
    ...collectionRoutes,
    ...questionRoutes,
    ...qaRoutes,
    ...jobRoutes,
  ]
}

