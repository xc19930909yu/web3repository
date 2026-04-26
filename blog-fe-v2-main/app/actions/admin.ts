'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { UserProfile } from '@/types/user'
import { revalidatePath } from 'next/cache'

/**
 * 验证当前用户是否为管理员
 * @returns 如果是管理员返回用户信息，否则抛出错误
 */
async function verifyAdmin() {
  const supabase = await createClient()
  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (userError || !user) {
    throw new Error('未登录')
  }

  // 查询用户的管理员权限
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (profileError) {
    console.error('查询用户权限失败:', profileError)
    throw new Error('权限验证失败')
  }

  if (!profile?.is_admin) {
    throw new Error('权限不足：需要管理员权限')
  }

  return user
}

/**
 * 示例：批量更新用户 VIP 等级（管理员操作）
 */
export async function batchUpdateUserVipLevel(
  userIds: string[],
  vipLevel: number
) {
  try {
    // 1. 验证管理员权限
    await verifyAdmin()

    // 2. 使用管理员客户端执行操作
    const adminSupabase = createAdminClient()

    const { data, error } = await adminSupabase
      .from('user_profiles')
      .update({ vip_level: vipLevel })
      .in('id', userIds)
      .select()

    if (error) {
      console.error('批量更新 VIP 等级失败:', error)
      throw new Error(`更新失败: ${error.message}`)
    }

    // 3. 重新验证相关页面
    revalidatePath('/admin')
    revalidatePath('/profile')

    return { success: true, data }
  } catch (error) {
    console.error('batchUpdateUserVipLevel 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 示例：获取所有用户统计数据（管理员查看）
 */
export async function getAllUsersStats() {
  try {
    // 1. 验证管理员权限
    await verifyAdmin()

    // 2. 使用管理员客户端查询所有用户数据
    const adminSupabase = createAdminClient()

    const { data: users, error } = await adminSupabase
      .from('user_profiles')
      .select('id, username, vip_level, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('获取用户统计失败:', error)
      throw new Error(`查询失败: ${error.message}`)
    }

    // 3. 统计分析
    const stats = {
      totalUsers: users.length,
      vipUsers: users.filter(u => u.vip_level > 0).length,
      freeUsers: users.filter(u => u.vip_level === 0).length,
      users: users,
    }

    return { success: true, data: stats }
  } catch (error) {
    console.error('getAllUsersStats 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 示例：删除用户（管理员操作）
 */
export async function deleteUser(userId: string) {
  try {
    // 1. 验证管理员权限
    const admin = await verifyAdmin()

    // 防止管理员删除自己
    if (admin.id === userId) {
      throw new Error('不能删除自己的账号')
    }

    // 2. 使用管理员客户端执行删除
    const adminSupabase = createAdminClient()

    // 先删除用户资料
    const { error: profileError } = await adminSupabase
      .from('user_profiles')
      .delete()
      .eq('id', userId)

    if (profileError) {
      console.error('删除用户资料失败:', profileError)
      throw new Error(`删除失败: ${profileError.message}`)
    }

    // 然后删除认证用户（需要 Auth Admin API）
    const { error: authError } = await adminSupabase.auth.admin.deleteUser(userId)

    if (authError) {
      console.error('删除认证用户失败:', authError)
      throw new Error(`删除认证用户失败: ${authError.message}`)
    }

    // 3. 重新验证相关页面
    revalidatePath('/admin/users')

    return { success: true, message: '用户删除成功' }
  } catch (error) {
    console.error('deleteUser 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 示例：批量导入面试题（管理员操作）
 */
export async function bulkImportQuestions(questions: Array<{
  title: string
  content: string
  difficulty: string
  tags: string[]
}>) {
  try {
    // 1. 验证管理员权限
    await verifyAdmin()

    // 2. 使用管理员客户端批量插入
    const adminSupabase = createAdminClient()

    const { data, error } = await adminSupabase
      .from('interview_questions')
      .insert(questions)
      .select()

    if (error) {
      console.error('批量导入题目失败:', error)
      throw new Error(`导入失败: ${error.message}`)
    }

    // 3. 重新验证相关页面
    revalidatePath('/admin/questions')
    revalidatePath('/interview')

    return { 
      success: true, 
      message: `成功导入 ${data.length} 道题目`,
      data 
    }
  } catch (error) {
    console.error('bulkImportQuestions 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

// QA 管理相关 Actions

/**
 * 切换 QA 的公开状态
 */
export async function toggleQAPublic(qaId: string, isPublic: boolean) {
  try {
    await verifyAdmin()
    const adminSupabase = createAdminClient()

    const { error } = await adminSupabase
      .from('qa')
      .update({ is_public: isPublic })
      .eq('id', qaId)

    if (error) {
      throw error
    }

    revalidatePath('/admin/qas')
    return { success: true }
  } catch (error) {
    console.error('toggleQAPublic error:', error)
    return { success: false, error: error instanceof Error ? error.message : '未知错误' }
  }
}

/**
 * 删除 QA 讨论
 */
export async function deleteQADiscussion(discussionId: string) {
  try {
    await verifyAdmin()
    const adminSupabase = createAdminClient()

    const { error } = await adminSupabase
      .from('qa_discussions')
      .delete()
      .eq('id', discussionId)

    if (error) {
      throw error
    }

    revalidatePath('/admin/qas')
    return { success: true }
  } catch (error) {
    console.error('deleteQADiscussion error:', error)
    return { success: false, error: error instanceof Error ? error.message : '未知错误' }
  }
}
