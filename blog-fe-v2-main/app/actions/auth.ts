'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { sendSms } from '@/lib/sms'
import { encrypt } from '@/lib/crypto'

// 生成6位数字验证码
function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/**
 * 发送验证码
 */
export async function sendVerificationCode(phone: string) {
  if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
    return { success: false, error: '手机号格式不正确' }
  }

  const supabase = await createClient()
  const code = generateCode()
  
  // 检查是否频繁发送 (1分钟内)
  const { data: recentCode } = await (supabase
    .from('verification_codes' as any) as any)
    .select('created_at')
    .eq('phone', phone)
    .gt('created_at', new Date(Date.now() - 60 * 1000).toISOString())
    .maybeSingle()
    
  if (recentCode) {
    return { success: false, error: '请勿频繁发送验证码' }
  }

  // 保存验证码 (5分钟有效)
  const { error: dbError } = await (supabase
    .from('verification_codes' as any) as any)
    .insert({
      phone,
      code,
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString()
    })

  if (dbError) {
    console.error('保存验证码失败:', dbError)
    return { success: false, error: '发送失败，请稍后重试' }
  }

  // 发送短信
  const content = `MetaNode Academy: 您的验证码是 ${code}。如非本人操作，请忽略此短信。`
  const smsResult = await sendSms(phone, content)

  if (!smsResult.success) {
      console.error('短信发送失败:', smsResult.message)
      return { success: false, error: `短信发送失败: ${smsResult.message}` }
  }

  return { success: true, message: '验证码已发送' }
}


/**
 * 手机号+密码登录
 */
export async function signInWithPhonePassword(formData: FormData) {
  const phone = formData.get('phone') as string
  const password = formData.get('password') as string

  if (!phone || !password) {
      return { success: false, error: '手机号和密码不能为空' }
  }

  // const email = `${phone}@zood-blog.com` // 构造伪造邮箱

  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    phone,
    password,
  })

  if (error) {
    let msg = error.message
    if (msg.includes('Invalid login credentials')) {
        msg = '手机号或密码错误'
    }
    return {
      success: false,
      error: msg,
    }
  }

  return {
    success: true,
    error: null,
  }
}

/**
 * 手机号+验证码注册
 */
export async function signUpWithPhoneCode(formData: FormData) {
  const phone = formData.get('phone') as string
  const code = formData.get('code') as string
  const password = formData.get('password') as string
  
  if (!phone || !code || !password) {
      return { success: false, error: '信息填写不完整' }
  }

  const supabase = await createClient()

  // 1. 验证验证码
  const { data: validCode, error: codeError } = await (supabase
    .from('verification_codes' as any) as any)
    .select('id')
    .eq('phone', phone)
    .eq('code', code)
    .gt('expires_at', new Date().toISOString()) // 未过期
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (codeError || !validCode) {
      return { success: false, error: '验证码无效或已过期' }
  }

  // 验证码使用后删除
  await (supabase.from('verification_codes' as any) as any).delete().eq('id', validCode.id)

  // 2. 注册 Supabase 用户
  const email = `${phone}@MetaNode.Academy`
  
  const { data: authData, error: authError } = await supabase.auth.signUp({
    // email,
    phone,
    password,
    options: {
        data: {
            phone_encrypted: encrypt(phone)
        }
    }
  })

  console.log('authData', authData)
  console.log('authError', authError)

  if (authError) {
      if (authError.message.includes('already registered')) {
          return { success: false, error: '该手机号已注册' }
      }
      return { success: false, error: authError.message }
  }

  if (authData.user) {
      // 3. 创建/更新 user_profiles
      const { error: profileError } = await supabase
          .from('user_profiles')
          .upsert({
              id: authData.user.id,
              username: phone, // 默认用手机号当用户名
              phone: encrypt(phone), // 加密存储
              updated_at: new Date().toISOString()
          } as any, { onConflict: 'id' })
          
      if (profileError) {
          console.error('Profile update failed:', profileError)
      }
  }

  return {
    success: true,
    message: '注册成功',
    error: null,
  }
}

/**
 * GitHub 登录
 */
export async function signInWithGithub() {
  const origin = (await headers()).get('origin')
  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  })

  if (error) {
    return {
      success: false,
      error: error.message,
    }
  }

  if (data.url) {
    redirect(data.url)
  }

  return {
    success: false,
    error: '获取登录链接失败',
  }
}

/**
 * 登出
 */
export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
