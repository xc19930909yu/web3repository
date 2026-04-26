'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createQA } from '@/app/actions/user'
import MarkdownRenderer from '@/components/MarkdownRenderer'

export default function CreateQAsPage() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPreview, setIsPreview] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // 自动调整高度
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.max(textarea.scrollHeight, 200) + 'px'
    }
  }, [content, isPreview])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !content.trim()) {
      alert('请填写标题和内容')
      return
    }

    try {
      setIsSubmitting(true)
      const result = await createQA(title, content)
      
      if (result.success) {
        alert('提交成功！')
        router.push('/profile')
      } else {
        alert('提交失败: ' + result.error)
      }
    } catch (error) {
      console.error('提交出错:', error)
      alert('提交出错，请稍后重试')
    } finally {
      setIsSubmitting(false)
    }
  }

  // 插入 Markdown 语法
  const insertFormat = (format: string) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = content.substring(start, end)
    
    let newText = ''
    let newCursorPos = 0

    switch (format) {
      case 'bold':
        newText = content.substring(0, start) + `**${selectedText}**` + content.substring(end)
        newCursorPos = end + 4
        break
      case 'italic':
        newText = content.substring(0, start) + `*${selectedText}*` + content.substring(end)
        newCursorPos = end + 2
        break
      case 'code':
        newText = content.substring(0, start) + `\`${selectedText}\`` + content.substring(end)
        newCursorPos = end + 2
        break
      case 'codeblock':
        newText = content.substring(0, start) + `\n\`\`\`\n${selectedText}\n\`\`\`\n` + content.substring(end)
        newCursorPos = end + 8
        break
      default:
        return
    }
    
    setContent(newText)
    setTimeout(() => {
      textarea.focus()
      textarea.setSelectionRange(newCursorPos, newCursorPos)
    }, 0)
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 标题输入 - 类似 Discord 的 Channel Header 风格 */}
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xl">
            #
          </div>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full pl-8 pr-4 py-3 bg-[#ebedef] dark:bg-[#383a40] text-[#2e3338] dark:text-[#dcddde] rounded-lg border-none focus:ring-0 placeholder-gray-500 font-bold text-lg"
            placeholder="问题标题"
            required
            autoComplete="off"
          />
        </div>

        {/* 内容编辑器 - 类似 Discord Input 风格 */}
        <div className="bg-[#ebedef] dark:bg-[#383a40] rounded-lg p-4 relative min-h-[300px] flex flex-col">
            {/* 工具栏 (模拟 Discord 的附件/表情栏，但换成 Markdown 工具) */}
            <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-300 dark:border-gray-600/50">
               {/* 左侧类似上传按钮 */}
               <button type="button" className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
               </button>
               
               <div className="h-6 w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>

               {/* Markdown 工具 */}
               <button type="button" onClick={() => insertFormat('bold')} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" title="加粗 **text**">
                 <span className="font-bold text-sm">B</span>
               </button>
               <button type="button" onClick={() => insertFormat('italic')} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" title="斜体 *text*">
                 <span className="italic text-serif text-sm">I</span>
               </button>
               <button type="button" onClick={() => insertFormat('code')} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" title="代码 `code`">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
               </button>
               <button type="button" onClick={() => insertFormat('codeblock')} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200" title="代码块">
                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
               </button>

               <div className="ml-auto flex items-center gap-2">
                 <button 
                    type="button" 
                    onClick={() => setIsPreview(!isPreview)}
                    className={`text-xs px-2 py-1 rounded transition-colors ${isPreview ? 'bg-primary text-primary-foreground' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'}`}
                 >
                   {isPreview ? '返回编辑' : '预览效果'}
                 </button>
               </div>
            </div>

            {/* 编辑/预览区域 */}
            <div className="flex-1 relative">
                {isPreview ? (
                   <div className="prose dark:prose-invert max-w-none p-2">
                      <MarkdownRenderer content={content || '*预览区域*'} />
                   </div>
                ) : (
                   <textarea
                     ref={textareaRef}
                     value={content}
                     onChange={(e) => setContent(e.target.value)}
                     className="w-full h-full bg-transparent border-none outline-none resize-none text-[#2e3338] dark:text-[#dcddde] placeholder-gray-500 font-normal leading-relaxed custom-scrollbar"
                     placeholder="在此输入问题详情 (支持 Markdown)..."
                     spellCheck={false}
                   />
                )}
            </div>
        </div>

        {/* 提交按钮 - 类似 Discord 发送按钮 */}
        <div className="flex justify-end items-center gap-4">
          <span className="text-xs text-gray-400 hidden sm:block">
             **粗体**, *斜体*, `代码`, ```代码块```
          </span>
          <button
            type="submit"
            disabled={isSubmitting || !title.trim() || !content.trim()}
            className="px-6 py-2.5 bg-[#5865F2] hover:bg-[#4752C4] text-white font-medium rounded-[3px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                发布中
              </>
            ) : (
              '发布问题'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
