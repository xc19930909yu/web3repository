import { createClient } from "@/lib/supabase/server";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import QAReplyForm from "@/components/QAReplyForm";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function QAPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const { id } = resolvedParams;
  const supabase = await createClient();
  
  // 获取当前用户
  const { data: { user } } = await supabase.auth.getUser();

  // 获取 QA 详情
  const { data: qaData, error } = await supabase
    .from("qa")
    .select(`
      *,
      user_profiles (
        username,
        display_name,
        avatar_url,
        vip_level
      ),
      qa_discussions (
        *,
        user_profiles (
          username,
          display_name,
          avatar_url,
          vip_level
        )
      )
    `)
    .eq("id", id)
    .single();

  if (error || !qaData) {
    console.error("Error loading QA:", error);
    return notFound();
  }

  // 手动类型断言
  const qa = qaData as any;

  // 排序讨论：按时间正序
  const discussions = qa.qa_discussions?.sort(
    (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  ) || [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* 顶部导航 */}
      <div className="mb-6">
        <Link 
          href="/qas"
          className="text-gray-500 hover:text-primary transition-colors flex items-center gap-1 text-sm"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          返回列表
        </Link>
      </div>

      <div className="space-y-6">
        {/* 主题帖 */}
        <div className="bg-black/30 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden shadow-sm">
          <div className="p-6">
            {/* 标题 */}
            <h1 className="text-2xl font-bold text-white mb-6 border-b border-gray-100 dark:border-gray-800 pb-4">
              {qa.title}
            </h1>

            {/* 用户信息和内容 */}
            <div className="flex gap-4">
              {/* 左侧头像 */}
              <div className="flex-shrink-0">
                 {qa.user_profiles?.avatar_url ? (
                    <img 
                      src={qa.user_profiles.avatar_url} 
                      alt={qa.user_profiles.display_name || ""} 
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary text-lg font-bold">
                      {(qa.user_profiles?.display_name || qa.user_profiles?.username || "U").charAt(0).toUpperCase()}
                    </div>
                  )}
              </div>

              {/* 右侧内容 */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-bold text-white text-lg">
                    {qa.user_profiles?.display_name || qa.user_profiles?.username || "未知用户"}
                  </span>
                  {/* 楼主标识 */}
                  <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-xs font-bold">
                    楼主
                  </span>
                  <span className="text-gray-400 text-sm ml-2">
                    {new Date(qa.created_at).toLocaleString()}
                  </span>
                </div>

                {/* Markdown 内容 */}
                <div className="text-gray-800 dark:text-gray-200">
                  <MarkdownRenderer content={qa.content || ""} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 回复列表 */}
        {discussions.length > 0 && (
          <div className="space-y-4">
             {discussions.map((discussion: any, index: number) => (
                <div 
                  key={discussion.id} 
                  id={`discussion-${discussion.id}`}
                  className="bg-black/30 backdrop-blur-sm rounded-xl border border-white/10 overflow-hidden shadow-sm p-6"
                >
                  <div className="flex gap-4">
                    {/* 左侧头像 */}
                    <div className="flex-shrink-0">
                       {discussion.user_profiles?.avatar_url ? (
                          <img 
                            src={discussion.user_profiles.avatar_url} 
                            alt={discussion.user_profiles.display_name || ""} 
                            width={40}
                            height={40}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-gray-500 font-bold">
                            {(discussion.user_profiles?.display_name || discussion.user_profiles?.username || "U").charAt(0).toUpperCase()}
                          </div>
                        )}
                    </div>

                    {/* 右侧内容 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-white">
                          {discussion.user_profiles?.display_name || discussion.user_profiles?.username || "未知用户"}
                        </span>
                         {/* 如果是楼主回复，显示楼主标识 */}
                        {discussion.user_id === qa.user_id && (
                          <span className="px-1.5 py-0.5 rounded bg-primary/20 text-primary text-xs font-bold">
                            楼主
                          </span>
                        )}
                        <span className="text-gray-400 text-sm ml-2">
                          {new Date(discussion.created_at).toLocaleString()}
                        </span>
                        <span className="text-gray-400 text-sm ml-auto">
                          #{index + 1}
                        </span>
                      </div>

                       {/* Markdown 内容 */}
                      <div className="text-gray-800 dark:text-gray-200">
                        <MarkdownRenderer content={discussion.content || ""} />
                      </div>
                    </div>
                  </div>
                </div>
             ))}
          </div>
        )}
        
        {/* 回复表单 (仅登录用户可见) */}
        {user ? (
          <QAReplyForm qaId={id} />
        ) : (
          <div className="mt-8 p-6 bg-black/30 backdrop-blur-sm rounded-xl text-center">
            <p className="text-white mb-4">
              登录后参与讨论
            </p>
            <Link 
              href="/login" 
              className="inline-block bg-primary text-primary-foreground px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
              去登录
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
