'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import CodeBlock from './CodeBlock'

interface MarkdownRendererProps {
  content: string
  className?: string
}

export default function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  return (
    <div className={`prose dark:prose-invert max-w-none prose-p:my-1 prose-headings:my-2 ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ node, inline, className, children, ...props }: any) {
            return (
              <CodeBlock
                inline={inline}
                className={className}
                {...props}
              >
                {children}
              </CodeBlock>
            )
          },
          // 优化段落间距
          p: ({ children }) => <p className="my-2 leading-relaxed break-words">{children}</p>,
          // 优化列表样式
          ul: ({ children }) => <ul className="list-disc list-inside my-2 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside my-2 space-y-1">{children}</ol>,
          // 引用块样式
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-gray-300 dark:border-gray-600 pl-4 my-4 italic text-gray-600 dark:text-gray-400">
              {children}
            </blockquote>
          ),
          // 链接样式
          a: ({ href, children }) => (
            <a 
              href={href} 
              className="text-primary hover:underline break-all" 
              target="_blank" 
              rel="noopener noreferrer"
            >
              {children}
            </a>
          )
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}

