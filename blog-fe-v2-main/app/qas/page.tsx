import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import Image from "next/image";

export const dynamic = "force-dynamic";

export default async function QAsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: qas, error } = await supabase
    .from("qa")
    .select(
      `
      *,
      user_profiles (
        username,
        display_name,
        avatar_url
      ),
      qa_discussions (count)
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error loading QAs:", error);
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-50 text-red-500 p-4 rounded-lg">
          加载问答列表失败: {error.message}
        </div>
      </div>
    );
  }

  // 由于 TypeScript 推断可能不准确，我们手动断言一下类型
  const typedQas = qas as any[];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">
          学员问答
        </h1>
        <Link
          href="/qas/create"
          className="bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
        >
          我要提问
        </Link>
      </div>

      <div className="space-y-4">
        {typedQas && typedQas.length > 0 ? (
          typedQas.map((qa) => (
            <Link
              key={qa.id}
              href={`/qas/${qa.id}`}
              className="block bg-black/30 backdrop-blur-sm p-6 rounded-xl border border-white/10 hover:border-primary transition-colors shadow-sm hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">

                  <h3 className="text-lg font-bold text-white mb-2 line-clamp-1">
                    {qa.title}
                  </h3>

                  <p className="text-sm text-gray-400 line-clamp-2 mb-4">
                    {qa.content}
                  </p>

                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <div className="flex items-center gap-2">
                      {qa.user_profiles?.avatar_url ? (
                        <img
                          src={qa.user_profiles.avatar_url}
                          alt={qa.user_profiles.display_name || ""}
                          width={20}
                          height={20}
                          className="w-5 h-5 rounded-full"
                        />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-[10px]">
                          {(
                            qa.user_profiles?.display_name ||
                            qa.user_profiles?.username ||
                            "U"
                          )
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}
                      <span>
                        {qa.user_profiles?.display_name ||
                          qa.user_profiles?.username ||
                          "未知用户"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                      </svg>
                      <span>{qa.qa_discussions?.[0]?.count || 0} 回复</span>

                      <span className="text-xs ml-2 text-gray-500">
                        {new Date(qa.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))
        ) : (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
            <div className="text-gray-400 mb-4">
              <svg
                className="w-12 h-12 mx-auto"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-gray-500 mb-4">暂无问答</p>
            <Link
              href="/qas/create"
              className="text-primary hover:underline font-medium"
            >
              发起第一个提问
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
