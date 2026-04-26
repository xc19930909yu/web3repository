# Supabase 客户端使用指南

本项目使用了多种 Supabase 客户端，针对不同的使用场景。理解它们的区别和使用场景非常重要。

## 📚 目录

- [客户端类型](#客户端类型)
- [环境变量配置](#环境变量配置)
- [使用场景](#使用场景)
- [安全注意事项](#安全注意事项)
- [代码示例](#代码示例)

---

## 客户端类型

### 1. 浏览器客户端 (Browser Client)

**文件位置**：`lib/supabase/client.ts`

**用途**：客户端组件（Client Components）

**特点**：
- ✅ 使用 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- ✅ 遵循 Row Level Security (RLS) 策略
- ✅ 基于用户的 session/token 进行操作
- ✅ 可以在浏览器中使用

```typescript
import { createClient } from '@/lib/supabase/client'

export default function MyComponent() {
  const supabase = createClient()
  // 只能访问当前登录用户有权限的数据
}
```

---

### 2. 服务端客户端 (Server Client)

**文件位置**：`lib/supabase/server.ts` → `createClient()`

**用途**：服务端组件（Server Components）、API Routes

**特点**：
- ✅ 使用 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- ✅ 遵循 Row Level Security (RLS) 策略
- ✅ 基于用户的 session/cookies 进行操作
- ✅ 只能在服务端使用

```typescript
import { createClient } from '@/lib/supabase/server'

export default async function MyServerComponent() {
  const supabase = await createClient()
  // 只能访问当前登录用户有权限的数据
}
```

---

### 3. 管理员客户端 (Admin Client) ⚠️

**文件位置**：`lib/supabase/server.ts` → `createAdminClient()`

**用途**：Server Actions、管理员操作、系统级任务

**特点**：
- ⚠️ 使用 `SUPABASE_SERVICE_ROLE_KEY`
- ⚠️ **绕过所有 RLS 策略**
- ⚠️ 拥有完全数据库权限
- ⚠️ 切勿在客户端使用
- ⚠️ 使用前必须验证用户权限

```typescript
'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function adminAction() {
  // 1️⃣ 首先验证用户是否有管理员权限
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('未登录')
  
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()
    
  if (!profile?.is_admin) throw new Error('权限不足')
  
  // 2️⃣ 验证通过后，使用管理员客户端
  const adminSupabase = createAdminClient()
  
  // 可以访问和修改任何数据
  const { data } = await adminSupabase
    .from('any_table')
    .select('*')
}
```

---

## 环境变量配置

### 必需的环境变量

在 `.env` 文件中配置：

```bash
# 公开的 Supabase URL（客户端和服务端都可见）
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co

# 匿名密钥（客户端和服务端都可见，有 RLS 限制）
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# ⚠️ 服务端专用密钥（完全权限，绕过 RLS）
# 切勿将此密钥暴露到客户端！
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 如何获取密钥

1. 登录 [Supabase Dashboard](https://app.supabase.com)
2. 选择你的项目
3. 进入 **Settings** → **API**
4. 复制对应的密钥：
   - `anon` `public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` `secret` → `SUPABASE_SERVICE_ROLE_KEY`

---

## 使用场景

### ✅ 使用浏览器客户端的场景

- 客户端组件中的数据查询
- 用户交互操作（点赞、收藏等）
- 实时订阅（Realtime）
- 用户认证相关操作

**示例**：
```typescript
'use client'

import { createClient } from '@/lib/supabase/client'

export default function QuestionCard({ id }: { id: string }) {
  const supabase = createClient()
  
  const handleLike = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    
    // RLS 确保用户只能插入自己的点赞记录
    await supabase
      .from('likes')
      .insert({ user_id: user.id, question_id: id })
  }
  
  return <button onClick={handleLike}>点赞</button>
}
```

---

### ✅ 使用服务端客户端的场景

- Server Components 中的数据查询
- 生成静态页面时获取数据
- API Routes 中的用户级操作

**示例**：
```typescript
import { createClient } from '@/lib/supabase/server'

export default async function ProfilePage() {
  const supabase = await createClient()
  
  // 获取当前登录用户的数据
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) redirect('/login')
  
  // RLS 确保只能查询到用户自己的资料
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()
    
  return <div>{profile?.username}</div>
}
```

---

### ⚠️ 使用管理员客户端的场景

> **重要**：使用前必须先验证用户权限！

- 管理员后台操作
- 批量数据处理
- 跨用户数据操作
- 系统级 CRON 任务
- 数据统计和分析

**示例**：参考 `app/actions/admin.ts`

---

## 安全注意事项

### 🔒 Service Role Key 安全规则

1. ✅ **必须**：仅在服务端使用
2. ✅ **必须**：使用前验证用户权限
3. ❌ **禁止**：在客户端组件中使用
4. ❌ **禁止**：在浏览器中暴露
5. ❌ **禁止**：提交到 Git 仓库（使用 .env）
6. ❌ **禁止**：在日志中输出完整密钥

### 权限验证模板

```typescript
'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'

async function verifyAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('未登录')
  
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()
    
  if (!profile?.is_admin) throw new Error('权限不足')
  
  return user
}

export async function dangerousAdminAction() {
  // 1️⃣ 先验证权限
  await verifyAdmin()
  
  // 2️⃣ 再使用管理员客户端
  const adminSupabase = createAdminClient()
  
  // 执行需要完全权限的操作
}
```

---

## 代码示例

### 示例 1：用户更新自己的资料

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'

export async function updateMyProfile(bio: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '未登录' }
  
  // RLS 策略：用户只能更新自己的资料
  const { data, error } = await supabase
    .from('user_profiles')
    .update({ bio })
    .eq('id', user.id)  // RLS 会自动验证
    .select()
    .single()
    
  return { data, error }
}
```

---

### 示例 2：管理员批量修改用户数据

```typescript
'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function adminBatchUpdateVIP(
  userIds: string[], 
  vipLevel: number
) {
  // 1️⃣ 验证管理员权限
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return { error: '未登录' }
  
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()
    
  if (!profile?.is_admin) return { error: '权限不足' }
  
  // 2️⃣ 使用管理员客户端执行批量操作
  const adminSupabase = createAdminClient()
  
  // 可以修改任何用户的数据（绕过 RLS）
  const { data, error } = await adminSupabase
    .from('user_profiles')
    .update({ vip_level: vipLevel })
    .in('id', userIds)
    .select()
    
  return { data, error }
}
```

---

### 示例 3：组合使用

```typescript
'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function processUserRequest(userId: string) {
  // 使用普通客户端验证请求者身份
  const userSupabase = await createClient()
  const { data: { user: currentUser } } = await userSupabase.auth.getUser()
  
  if (!currentUser) return { error: '未登录' }
  
  // 使用管理员客户端获取其他用户数据（需要权限验证）
  const { data: profile } = await userSupabase
    .from('user_profiles')
    .select('is_admin')
    .eq('id', currentUser.id)
    .single()
    
  if (!profile?.is_admin) return { error: '权限不足' }
  
  // 现在可以安全地使用管理员客户端
  const adminSupabase = createAdminClient()
  const { data: targetUser } = await adminSupabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single()
    
  return { data: targetUser }
}
```

---

## 参考资料

- [Supabase Auth 文档](https://supabase.com/docs/guides/auth)
- [Row Level Security (RLS)](https://supabase.com/docs/guides/auth/row-level-security)
- [Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)
- 项目示例：
  - `app/actions/user.ts` - 用户级 Server Actions
  - `app/actions/admin.ts` - 管理员级 Server Actions

---

## 快速检查清单

使用管理员客户端前，请确认：

- [ ] 已在 `.env` 中配置 `SUPABASE_SERVICE_ROLE_KEY`
- [ ] 代码在 Server Action 或 API Route 中（不在客户端）
- [ ] 已添加 `'use server'` 指令
- [ ] 已验证当前用户的管理员权限
- [ ] 已添加充足的错误处理
- [ ] 已添加必要的日志记录
- [ ] 已对敏感操作添加二次确认
- [ ] 已使用 `revalidatePath()` 更新缓存

---

**记住**：权力越大，责任越大！ 🦸‍♂️

