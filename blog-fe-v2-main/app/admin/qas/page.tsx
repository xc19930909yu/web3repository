import { createClient } from "@/lib/supabase/server";
import QAManager from "@/components/admin/QAManager";

// 强制动态渲染，因为我们需要获取最新数据
export const dynamic = 'force-dynamic';

export default async function QAsPage() {
  const supabase = await createClient();
  
  const { data: qas, error } = await supabase
    .from("qa")
    .select(`
      *,
      user_profiles (
        username,
        display_name,
        avatar_url
      ),
      qa_discussions (
        *,
        user_profiles (
          username,
          display_name,
          avatar_url
        )
      )
    `)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error loading QAs:", error);
    return (
        <div className="p-4 bg-red-50 text-red-500 rounded-lg border border-red-200">
            Error loading QAs: {error.message}
        </div>
    );
  }

  return (
    <div>
        <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">学员问答管理</h1>
            <p className="text-gray-500 mt-1">
                管理学员提问，设置公开状态以及管理相关讨论。
            </p>
        </div>
        <QAManager initialQAs={qas || []} />
    </div>
  );
}
