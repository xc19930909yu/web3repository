import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatDate } from '@/lib/utils'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import CommentSection from '@/components/CommentSection'
import CodeBlock from '@/components/CodeBlock'
import ArticleToc from '@/components/ArticleToc'
import MarkdownHeading from '@/components/MarkdownHeading'

export const revalidate = 60

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: post } = await supabase
    .from('posts')
    .select('title, excerpt')
    .eq('slug', slug)
    .single()

  const postMeta = post as any

  return {
    title: postMeta?.title || '文章详情',
    description: postMeta?.excerpt || '',
  }
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  // 获取文章详情
  const { data: post, error } = await supabase
    .from('posts')
    .select(`
      *,
      author:user_profiles!fk_user_profiles_posts (
        username,
        display_name,
        avatar_url,
        bio
      )
    `)
    .eq('slug', slug)
    .eq('published', true)
    .eq('is_public', true)
    .single()

  if (error || !post) {
    notFound()
  }

  // 类型断言
  const postData = post as any

  // 获取文章分类
  const { data: categories } = await supabase
    .from('post_cate_relations')
    .select(`
      post_cates (
        id,
        name,
        slug
      )
    `)
    .eq('post_id', postData.id)

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      {/* 文章目录导航 */}
      <ArticleToc content={postData.content} />

      <article className="max-w-4xl mx-auto">
        {/* 文章头部 */}
        <header className="mb-8 bg-black/30 backdrop-blur-sm border border-white/10 rounded-2xl p-8 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          
          <div className="relative z-10">
            <h1 className="text-3xl md:text-4xl font-bold mb-6 text-white tracking-tight">{postData.title}</h1>

            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                {postData.author?.avatar_url ? (
                  <img
                    src={postData.author.avatar_url}
                    alt={postData.author.display_name || postData.author.username}
                    className="w-12 h-12 rounded-full border-2 border-primary/20"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-gray-400 font-bold text-xl border border-white/10">
                    {(postData.author?.display_name || postData.author?.username || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-medium text-white text-lg">
                    {postData.author?.display_name || postData.author?.username || '匿名'}
                  </p>
                  {postData.created_at && (
                    <time dateTime={postData.created_at} className="text-sm text-gray-400">
                      {formatDate(postData.created_at)}
                    </time>
                  )}
                </div>
              </div>

              {categories && categories.length > 0 && (
                <div className="flex gap-2">
                  {categories.map((item: any) => (
                    <a
                      key={item.post_cates.id}
                      href={`/categories/${item.post_cates.slug}`}
                      className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-sm hover:bg-primary/20 transition-colors"
                    >
                      {item.post_cates.name}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* 文章内容 */}
        <div className="bg-black/30 backdrop-blur-sm border border-white/10 rounded-2xl p-8 mb-8">
          <div className="prose prose-lg prose-invert max-w-none overflow-x-auto 
            prose-headings:text-white 
            prose-p:text-[#f5f5f5] prose-p:leading-relaxed
            prose-strong:text-white prose-strong:font-bold
            prose-a:text-primary prose-a:no-underline hover:prose-a:underline 
            prose-blockquote:border-primary prose-blockquote:bg-white/5 prose-blockquote:text-[#f5f5f5] prose-blockquote:not-italic prose-blockquote:py-2 prose-blockquote:px-4 prose-blockquote:rounded-r-lg 
            prose-pre:bg-black/50 prose-pre:border prose-pre:border-white/10
            prose-code:text-primary prose-code:bg-primary/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none
            prose-ul:list-disc prose-ul:pl-5 prose-li:text-[#f5f5f5] prose-li:marker:text-primary prose-li:my-1
            prose-ol:list-decimal prose-ol:pl-5 prose-ol:marker:text-primary
            ">
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]}
              components={{
                code: CodeBlock as any,
                h1: (props) => <MarkdownHeading level={1} {...props} />,
                h2: (props) => <MarkdownHeading level={2} {...props} />,
                h3: (props) => <MarkdownHeading level={3} {...props} />,
                h4: (props) => <MarkdownHeading level={4} {...props} />,
                h5: (props) => <MarkdownHeading level={5} {...props} />,
                h6: (props) => <MarkdownHeading level={6} {...props} />,
              }}
            >
              {postData.content}
            </ReactMarkdown>
          </div>
        </div>

        {/* 作者信息 */}
        {postData.author?.bio && (
          <div className="bg-black/30 backdrop-blur-sm border border-white/10 rounded-2xl p-8 mb-8 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/0 via-primary/50 to-primary/0"></div>
            <h3 className="text-lg font-bold mb-3 text-white">关于作者</h3>
            <p className="text-gray-300 leading-relaxed">
              {postData.author.bio}
            </p>
          </div>
        )}

        {/* 评论区 */}
        <CommentSection postId={postData.id} />
      </article>
    </div>
  )
}

