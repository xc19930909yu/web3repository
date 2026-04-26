# Supabase 客户端快速参考

## 🎯 我应该使用哪个客户端？

```
┌─────────────────────────────────────────────────────────────────┐
│                     选择合适的客户端                               │
└─────────────────────────────────────────────────────────────────┘

问题 1: 代码在哪里运行？
├─ 🌐 客户端（浏览器）
│  └─ 使用：createClient() from '@/lib/supabase/client'
│
└─ 🖥️  服务端（Server）
   │
   └─ 问题 2: 需要什么权限？
      │
      ├─ 👤 用户级别（遵循 RLS）
      │  └─ 使用：createClient() from '@/lib/supabase/server'
      │
      └─ 👑 管理员级别（绕过 RLS）
         └─ 使用：createAdminClient() from '@/lib/supabase/server'
            ⚠️  使用前必须验证权限！
```

---

## 📋 使用速查表

| 场景 | 客户端 | 文件位置 | 权限 | 环境变量 |
|------|--------|----------|------|----------|
| 客户端组件 | Browser Client | `lib/supabase/client.ts` | 遵循 RLS | `ANON_KEY` |
| Server Component | Server Client | `lib/supabase/server.ts` | 遵循 RLS | `ANON_KEY` |
| API Route（用户操作） | Server Client | `lib/supabase/server.ts` | 遵循 RLS | `ANON_KEY` |
| Server Action（用户操作） | Server Client | `lib/supabase/server.ts` | 遵循 RLS | `ANON_KEY` |
| Server Action（管理员操作） | Admin Client | `lib/supabase/server.ts` | 绕过 RLS ⚠️ | `SERVICE_ROLE_KEY` |
| 批量数据处理 | Admin Client | `lib/supabase/server.ts` | 绕过 RLS ⚠️ | `SERVICE_ROLE_KEY` |
| CRON 任务 | Admin Client | `lib/supabase/server.ts` | 绕过 RLS ⚠️ | `SERVICE_ROLE_KEY` |

---

## 💻 代码模板

### 1️⃣ 客户端组件

```typescript
'use client'

import { createClient } from '@/lib/supabase/client'

export default function MyComponent() {
  const supabase = createClient()
  
  const handleClick = async () => {
    const { data } = await supabase
      .from('table')
      .select('*')
  }
  
  return <button onClick={handleClick}>查询</button>
}
```

### 2️⃣ Server Component

```typescript
import { createClient } from '@/lib/supabase/server'

export default async function MyPage() {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('table')
    .select('*')
  
  return <div>{/* 渲染数据 */}</div>
}
```

### 3️⃣ Server Action（用户操作）

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'

export async function updateMyData(newValue: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('未登录')
  
  // RLS 确保用户只能更新自己的数据
  const { data } = await supabase
    .from('table')
    .update({ value: newValue })
    .eq('user_id', user.id)
  
  return data
}
```

### 4️⃣ Server Action（管理员操作）⚠️

```typescript
'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function adminUpdateData(userId: string, newValue: string) {
  // 步骤 1: 验证权限
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) throw new Error('未登录')
  
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single()
  
  if (!profile?.is_admin) throw new Error('权限不足')
  
  // 步骤 2: 使用管理员客户端
  const adminSupabase = createAdminClient()
  
  const { data } = await adminSupabase
    .from('table')
    .update({ value: newValue })
    .eq('user_id', userId)  // 可以修改任何用户的数据
  
  return data
}
```

---

## ⚡ 常见操作

### 查询当前用户数据

```typescript
// ✅ 客户端
const { data: { user } } = await supabase.auth.getUser()

// ✅ 服务端（异步）
const supabase = await createClient()
const { data: { user } } = await supabase.auth.getUser()
```

### 插入数据

```typescript
// 用户级别（RLS 会自动添加 user_id）
const { data } = await supabase
  .from('my_table')
  .insert({ content: 'Hello' })

// 管理员级别（可以指定任意 user_id）
const adminSupabase = createAdminClient()
const { data } = await adminSupabase
  .from('any_table')
  .insert({ user_id: 'xxx', content: 'Hello' })
```

### 更新数据

```typescript
// 用户级别（只能更新自己的数据）
const { data } = await supabase
  .from('my_table')
  .update({ status: 'done' })
  .eq('id', itemId)  // RLS 会验证所有权

// 管理员级别（可以更新任何数据）
const adminSupabase = createAdminClient()
const { data } = await adminSupabase
  .from('any_table')
  .update({ status: 'done' })
  .eq('id', itemId)  // 绕过 RLS
```

### 删除数据

```typescript
// 用户级别（只能删除自己的数据）
const { error } = await supabase
  .from('my_table')
  .delete()
  .eq('id', itemId)

// 管理员级别（可以删除任何数据）
const adminSupabase = createAdminClient()
const { error } = await adminSupabase
  .from('any_table')
  .delete()
  .eq('id', itemId)
```

---

## 🚨 安全检查清单

使用管理员客户端前：

- [ ] 代码包含 `'use server'` 指令
- [ ] 已验证用户登录状态
- [ ] 已验证用户管理员权限
- [ ] 已添加适当的错误处理
- [ ] 已考虑操作的安全影响
- [ ] 已添加操作日志
- [ ] 代码不在客户端组件中

---

## 🔍 调试技巧

### 检查当前用户

```typescript
const { data: { user } } = await supabase.auth.getUser()
console.log('当前用户:', user?.id, user?.email)
```

### 检查 RLS 策略

```typescript
// 如果查询返回空结果，可能是 RLS 策略阻止了访问
const { data, error } = await supabase.from('table').select('*')
console.log('数据:', data)
console.log('错误:', error)
```

### 测试管理员权限

```typescript
const { data: profile } = await supabase
  .from('user_profiles')
  .select('is_admin')
  .eq('id', user.id)
  .single()

console.log('是否管理员:', profile?.is_admin)
```

---

## 📖 更多信息

详细文档请参考：[Supabase 客户端使用指南](./SUPABASE_CLIENTS_GUIDE.md)

---

**记住三个原则**：

1. 🌐 客户端 = Browser Client
2. 👤 服务端用户操作 = Server Client  
3. 👑 服务端管理员操作 = Admin Client（先验证权限！）

