"use client";

import { useState, useTransition } from "react";
import { toggleQAPublic, deleteQADiscussion } from "@/app/actions/admin";
import { useRouter } from "next/navigation";
import Link from "next/link";

// 定义类型
// 由于 Supabase 类型推断在客户端组件中有时比较麻烦，这里为了方便直接使用 any 
// 实际项目中建议从 database.types.ts 推断完整类型
interface QAManagerProps {
  initialQAs: any[]; 
}

export default function QAManager({ initialQAs }: QAManagerProps) {
  const router = useRouter();
  const [expandedQaId, setExpandedQaId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleTogglePublic = async (qaId: string, currentStatus: boolean) => {
    startTransition(async () => {
      const result = await toggleQAPublic(qaId, !currentStatus);
      if (result.success) {
        // 这里的 refresh 会重新执行 Server Component，获取最新数据
        // 注意：由于是 Client Component 接收 initialQAs，refresh 后 initialQAs 会更新
      } else {
        alert("更新失败: " + result.error);
      }
    });
  };

  const handleDeleteDiscussion = async (discussionId: string) => {
    if (!confirm("确定要删除这条评论吗？")) return;
    
    startTransition(async () => {
      const result = await deleteQADiscussion(discussionId);
      if (result.success) {
        // refresh
      } else {
        alert("删除失败: " + result.error);
      }
    });
  };

  return (
    <div className="space-y-4">
      {initialQAs.map((qa) => (
        <div 
          key={qa.id} 
          className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden"
        >
          {/* QA Header / Summary */}
          <div className="p-4 flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-0.5 text-xs rounded-full ${
                  qa.is_public 
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" 
                    : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                }`}>
                  {qa.is_public ? "公开" : "私有"}
                </span>
                <span className="text-sm text-gray-500">
                  {new Date(qa.created_at).toLocaleString()}
                </span>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
                {qa.title}
              </h3>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>提问者: {qa.user_profiles?.display_name || qa.user_profiles?.username || "未知用户"}</span>
                <span>•</span>
                <span>{qa.qa_discussions?.length || 0} 条讨论</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleTogglePublic(qa.id, qa.is_public)}
                disabled={isPending}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  qa.is_public
                    ? "bg-yellow-50 text-yellow-600 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:hover:bg-yellow-900/40"
                    : "bg-green-50 text-green-600 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/40"
                }`}
              >
                {qa.is_public ? "设为私有" : "设为公开"}
              </button>
              <button
                onClick={() => setExpandedQaId(expandedQaId === qa.id ? null : qa.id)}
                className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-md transition-colors"
              >
                {expandedQaId === qa.id ? "收起" : "详情"}
              </button>
            </div>
          </div>

          {/* Expanded Details */}
          {expandedQaId === qa.id && (
            <div className="border-t border-gray-200 dark:border-gray-800 p-4 bg-gray-50 dark:bg-gray-900/50">
              {/* Question Content */}
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-500 mb-2 uppercase">问题详情</h4>
                <div className="prose dark:prose-invert max-w-none text-sm bg-white dark:bg-gray-900 p-4 rounded-lg border border-gray-200 dark:border-gray-800">
                  <div className="whitespace-pre-wrap">{qa.content}</div>
                </div>
              </div>

              {/* Discussions */}
              <div>
                <h4 className="text-sm font-semibold text-gray-500 mb-2 uppercase">讨论记录</h4>
                {qa.qa_discussions && qa.qa_discussions.length > 0 ? (
                  <div className="space-y-3">
                    {qa.qa_discussions.map((discussion: any) => (
                      <div 
                        key={discussion.id}
                        className="flex gap-3 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800"
                      >
                        <div className="flex-shrink-0">
                           {discussion.user_profiles?.avatar_url ? (
                            <img 
                              src={discussion.user_profiles.avatar_url} 
                              alt="avatar" 
                              className="w-8 h-8 rounded-full"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                              {(discussion.user_profiles?.display_name || discussion.user_profiles?.username || "U").charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-sm text-gray-900 dark:text-white">
                              {discussion.user_profiles?.display_name || discussion.user_profiles?.username || "未知用户"}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(discussion.created_at).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">
                            {discussion.content}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          <button
                            onClick={() => handleDeleteDiscussion(discussion.id)}
                            disabled={isPending}
                            className="text-red-500 hover:text-red-700 p-1 text-xs"
                          >
                            删除
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 text-sm py-4">
                    暂无讨论
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ))}

      {initialQAs.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          暂无问答数据
        </div>
      )}
    </div>
  );
}

