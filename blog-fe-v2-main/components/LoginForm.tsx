'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useUserStore } from '@/store/userStore'
import { signInWithPhonePassword, signUpWithPhoneCode, signInWithGithub, sendVerificationCode } from '@/app/actions/auth'

export default function LoginForm() {
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  
  // 倒计时状态
  const [countdown, setCountdown] = useState(0)

  const router = useRouter()
  const { initialize } = useUserStore()

  const handleGithubLogin = async () => {
    startTransition(async () => {
      setError('')
      try {
        const result = await signInWithGithub()
        if (result?.error) {
          setError(result.error)
        }
      } catch (err: any) {
        console.error('GitHub login error:', err)
        setError(err.message || 'GitHub 登录失败')
      }
    })
  }

  const handleSendCode = async () => {
    if (!phone) {
        setError('请填写手机号')
        return
    }
    if (!/^1[3-9]\d{9}$/.test(phone)) {
        setError('手机号格式不正确')
        return
    }

    setError('')
    setMessage('')
    
    // 开始倒计时
    setCountdown(60)
    const timer = setInterval(() => {
        setCountdown((prev) => {
            if (prev <= 1) {
                clearInterval(timer)
                return 0
            }
            return prev - 1
        })
    }, 1000)

    try {
        const result = await sendVerificationCode(phone)
        if (!result.success) {
            setError(result.error || '发送失败')
            clearInterval(timer)
            setCountdown(0)
        } else {
            setMessage('验证码已发送，请注意查收')
        }
    } catch (err: any) {
        console.error(err)
        setError('发送异常')
        clearInterval(timer)
        setCountdown(0)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const formData = new FormData()
    formData.append('phone', phone)
    formData.append('password', password)
    if (isSignUp) {
        formData.append('code', code)
    }

    startTransition(async () => {
      try {
        if (isSignUp) {
          // 注册: 手机号 + 验证码 + 密码
          const result = await signUpWithPhoneCode(formData)
          
          if (!result.success) {
            setError(result.error || '注册失败')
            return
          }

          setMessage(result.message || '注册成功！')
          // 注册成功后，可以直接登录，或者让用户手动登录
          // 这里为了体验，可以尝试自动登录，或者提示用户登录
          // 为了简单，我们提示成功，并切换到登录态
          setIsSignUp(false)
          setPhone('') // 清空手机号，让用户重新输入以登录（或者保留也可以，看体验）
          setPassword('')
          setCode('')
          setError('') // 清除错误信息
          alert('注册成功！请使用设置的密码登录。') // 弹窗提醒用户设置密码已生效
        } else {
          // 登录: 手机号 + 密码
          const result = await signInWithPhonePassword(formData)

          if (!result.success) {
            setError(result.error || '登录失败')
            return
          }

          // 登录成功后，初始化用户状态
          await initialize()

          router.push('/')
          router.refresh()
        }
      } catch (err: any) {
        console.error('Auth error:', err)
        setError(err.message || '操作失败，请重试')
      }
    })
  }

  const isLoading = isPending

  return (
    <div className="space-y-6">
      {/* 手机号表单 */}
      <form onSubmit={handleSubmit} className="space-y-4 text-white">
        <div>
          <label htmlFor="phone" className="block text-sm font-medium mb-2">
            手机号
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-700 dark:text-white"
            required
            disabled={isLoading}
            placeholder="请输入手机号"
            maxLength={11}
          />
        </div>

        {/* 注册时显示验证码 */}
        {isSignUp && (
            <div>
                <label htmlFor="code" className="block text-sm font-medium mb-2">
                    验证码
                </label>
                <div className="flex gap-2">
                    <input
                        id="code"
                        name="code"
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-700 dark:text-white"
                        required={isSignUp}
                        disabled={isLoading}
                        placeholder="6位数字验证码"
                        maxLength={6}
                    />
                    <button
                        type="button"
                        onClick={handleSendCode}
                        disabled={isLoading || countdown > 0 || !phone || phone.length !== 11}
                        className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm whitespace-nowrap min-w-[100px]"
                    >
                        {countdown > 0 ? `${countdown}s` : '获取验证码'}
                    </button>
                </div>
            </div>
        )}

        <div>
          <label htmlFor="password" className="block text-sm font-medium mb-2">
            {isSignUp ? '设置密码' : '密码'}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-700 dark:text-white"
            required
            disabled={isLoading}
            minLength={6}
            placeholder={isSignUp ? "请设置登录密码" : "请输入登录密码"}
          />
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-600 dark:text-green-400 px-4 py-3 rounded-lg text-sm">
            {message}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-primary text-primary-foreground py-3 rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
        >
          {isLoading ? '处理中...' : isSignUp ? '立即注册' : '登录'}
        </button>

        <div className="text-center space-y-2">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp)
              setError('')
              setMessage('')
              setPhone('')
              setPassword('')
              setCode('')
            }}
            className="text-primary hover:opacity-80 dark:text-primary dark:hover:opacity-80 text-sm"
          >
            {isSignUp ? '已有账号？去登录' : '没有账号？去注册'}
          </button>
        </div>
      </form>

      {/* 分隔线 */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 text-gray-300 mb-4">第三方登录</span>
        </div>
      </div>

      <div className="space-y-4">
        {/* GitHub 登录 */}
        <button
          type="button"
          onClick={handleGithubLogin}
          disabled={isLoading}
          className="flex items-center justify-center w-full px-4 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
          </svg>
          GitHub 账号登录
        </button>
      </div>
    </div>
  )
}
