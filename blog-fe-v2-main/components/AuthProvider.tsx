'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useUserStore } from '@/store/userStore'
import type { User } from '@/types/user'

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  // 使用 store 的 initialize 方法和其他 actions
  const { initialize, setUser, setProfile, clearUser } = useUserStore()

  useEffect(() => {
    console.log('AuthProvider 初始化开始')
    
    // 1. 应用启动时，调用 store 的初始化方法
    // 这会根据当前的 Token 请求最新的 user 和 user_profiles
    initialize().catch((error) => {
      console.error('初始化用户状态失败:', error)
    })

    // 2. 监听认证状态变化
  
  }, [initialize, setUser, setProfile, clearUser])

  return <>{children}</>
}
