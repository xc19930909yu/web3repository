'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { encrypt, decrypt } from '@/lib/crypto'
import { UserProfile } from '@/types/user'

/**
 * 获取当前登录用户信息
 */
export async function getCurrentUser() {
  try {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
      return { success: false, error: '未登录' }
    }

    // 查询用户资料
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError) {
      console.error('获取用户资料失败:', profileError)
      return { success: false, error: '获取资料失败' }
    }

    // 解密手机号
    if (profile && profile.phone) {
      try {
        profile.phone = decrypt(profile.phone)
      } catch (e) {
        console.error('解密手机号失败:', e)
        // 如果解密失败，保留原值或设为 null，视情况而定
      }
    }

    return { success: true, data: { user, profile } }
  } catch (error) {
    console.error('getCurrentUser 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 更新用户资料（用户只能更新自己的资料）
 */
export async function updateUserProfile(updates: {
  username?: string
  display_name?: string
  bio?: string
  avatar_url?: string
  phone?: string
}): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return { success: false, error: '未登录' }
    }

    // 处理数据更新
    const updateData: any = {
      id: user.id,
      ...updates,
      updated_at: new Date().toISOString(),
    }

    // 如果包含手机号，进行加密
    if (updates.phone) {
      updateData.phone = encrypt(updates.phone)
    }

    // 使用普通客户端更新（RLS 会确保用户只能更新自己的数据）
    // 使用 upsert 以确保如果 profile 不存在则创建
    const { data, error } = await supabase
      .from('user_profiles')
      .upsert(updateData, {
        onConflict: 'id'
      })
      .select()
      .single<UserProfile>()

    if (error) {
      console.error('更新用户资料失败:', error)
      return { success: false, error: `更新失败: ${error.message}` }
    }

    // 如果返回了数据且包含手机号，解密后返回给前端
    if (data && data?.phone) {
        data.phone = decrypt(data.phone)
    }

    // 重新验证个人中心页面
    revalidatePath('/profile')

    return { success: true, data }
  } catch (error) {
    console.error('updateUserProfile 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 收藏面试题
 */
export async function favoriteQuestion(questionId: string) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return { success: false, error: '未登录' }
    }

    // 检查是否已收藏
    const { data: existing } = await (supabase
      .from('user_question_favorites' as any) as any)
      .select('id')
      .eq('user_id', user.id)
      .eq('question_id', questionId)
      .maybeSingle()

    if (existing) {
      // 已收藏，则取消收藏
      const { error } = await (supabase
        .from('user_question_favorites' as any) as any)
        .delete()
        .eq('id', existing.id)

      if (error) {
        console.error('取消收藏失败:', error)
        return { success: false, error: '取消收藏失败' }
      }

      revalidatePath(`/question/${questionId}`)
      return { success: true, favorited: false }
    } else {
      // 未收藏，则添加收藏
      const { error } = await (supabase
        .from('user_question_favorites' as any) as any)
        .insert({
          user_id: user.id,
          question_id: questionId,
        })

      if (error) {
        console.error('添加收藏失败:', error)
        return { success: false, error: '添加收藏失败' }
      }

      revalidatePath(`/question/${questionId}`)
      return { success: true, favorited: true }
    }
  } catch (error) {
    console.error('favoriteQuestion 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 提交答案
 */
export async function submitAnswer(questionId: string, content: string) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return { success: false, error: '未登录' }
    }

    if (!content.trim()) {
      return { success: false, error: '答案内容不能为空' }
    }

    // 插入答案
    const { data, error } = await (supabase
      .from('user_answers' as any) as any)
      .insert({
        user_id: user.id,
        question_id: questionId,
        content: content.trim(),
      })
      .select()
      .single()

    if (error) {
      console.error('提交答案失败:', error)
      return { success: false, error: `提交失败: ${error.message}` }
    }

    // 重新验证题目页面
    revalidatePath(`/question/${questionId}`)

    return { success: true, data }
  } catch (error) {
    console.error('submitAnswer 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 获取用户的收藏列表
 */
export async function getUserFavorites() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return { success: false, error: '未登录' }
    }

    const { data, error } = await (supabase
      .from('user_question_favorites' as any) as any)
      .select(`
        id,
        created_at,
        question:interview_questions (
          id,
          title,
          difficulty,
          tags
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('获取收藏列表失败:', error)
      return { success: false, error: '获取收藏失败' }
    }

    return { success: true, data }
  } catch (error) {
    console.error('getUserFavorites 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 创建新的 QA
 */
export async function createQA(title: string, content: string) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return { success: false, error: '未登录' }
    }

    if (!title.trim() || !content.trim()) {
      return { success: false, error: '标题和内容不能为空' }
    }

    const { data, error } = await supabase
      .from('qa')
      .insert({
        user_id: user.id,
        title: title.trim(),
        content: content.trim(),
        is_public: false, // 默认私有，需管理员审核或自己设为公开（看需求，这里先默认私有）
      })
      .select()
      .single()

    if (error) {
      console.error('创建 QA 失败:', error)
      return { success: false, error: `创建失败: ${error.message}` }
    }

    return { success: true, data }
  } catch (error) {
    console.error('createQA 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}

/**
 * 回复 QA
 */
export async function replyQA(qaId: string, content: string) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return { success: false, error: '未登录' }
    }

    if (!content.trim()) {
      return { success: false, error: '回复内容不能为空' }
    }

    const { data, error } = await supabase
      .from('qa_discussions')
      .insert({
        user_id: user.id,
        qa_id: qaId,
        content: content.trim(),
      })
      .select()
      .single()

    if (error) {
      console.error('回复 QA 失败:', error)
      return { success: false, error: `回复失败: ${error.message}` }
    }

    revalidatePath(`/qas/${qaId}`)
    return { success: true, data }
  } catch (error) {
    console.error('replyQA 错误:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误'
    }
  }
}
