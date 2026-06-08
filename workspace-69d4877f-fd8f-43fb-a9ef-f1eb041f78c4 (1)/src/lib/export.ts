/**
 * 多格式导出工具
 */

export type ExportFormat = 'markdown' | 'html' | 'text' | 'json' | 'docx'

export interface ExportOptions {
  filename?: string
  includeTimestamp?: boolean
  includeMeta?: boolean
}

/**
 * 导出为不同格式
 */
export function exportReport(
  content: string,
  format: ExportFormat,
  options: ExportOptions = {}
): void {
  const {
    filename = `weekly-report-${formatDate(new Date())}`,
    includeTimestamp = true,
    includeMeta = true
  } = options

  let exportedContent: string
  let mimeType: string
  let extension: string

  switch (format) {
    case 'markdown':
      exportedContent = toMarkdown(content, includeMeta)
      mimeType = 'text/markdown'
      extension = 'md'
      break

    case 'html':
      exportedContent = toHTML(content, includeMeta)
      mimeType = 'text/html'
      extension = 'html'
      break

    case 'text':
      exportedContent = toText(content)
      mimeType = 'text/plain'
      extension = 'txt'
      break

    case 'json':
      exportedContent = toJSON(content, includeMeta)
      mimeType = 'application/json'
      extension = 'json'
      break

    case 'docx':
      // DOCX 导出需要特殊处理，这里返回 HTML 格式
      exportedContent = toHTML(content, includeMeta)
      mimeType = 'text/html'
      extension = 'html' // 临时使用 HTML，可以用 html-docx-js 转换
      break

    default:
      throw new Error(`不支持的导出格式: ${format}`)
  }

  downloadFile(exportedContent, `${filename}.${extension}`, mimeType)
}

/**
 * Markdown 格式
 */
function toMarkdown(content: string, includeMeta: boolean): string {
  let result = content

  if (includeMeta) {
    const meta = getMetadata()
    result = `${meta}\n\n---\n\n${result}`
  }

  return result
}

/**
 * HTML 格式
 */
function toHTML(content: string, includeMeta: boolean): string {
  const body = markdownToHTML(content)

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>周报 - ${formatDate(new Date())}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 800px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    h1 {
      font-size: 2em;
      margin-bottom: 0.5em;
      color: #000;
    }
    h2 {
      font-size: 1.5em;
      margin-top: 1.5em;
      margin-bottom: 0.5em;
      padding-bottom: 0.3em;
      border-bottom: 2px solid #e5e5e5;
      color: #000;
    }
    h3 {
      font-size: 1.25em;
      margin-top: 1em;
      margin-bottom: 0.5em;
      color: #333;
    }
    ul, ol {
      padding-left: 2em;
      margin-bottom: 1em;
    }
    li {
      margin-bottom: 0.3em;
    }
    blockquote {
      border-left: 4px solid #0070f3;
      padding-left: 1em;
      margin: 1em 0;
      color: #666;
      background: #f5f5f5;
      padding: 1em;
      border-radius: 4px;
    }
    code {
      background: #f5f5f5;
      padding: 0.2em 0.4em;
      border-radius: 3px;
      font-family: 'Consolas', 'Monaco', monospace;
      font-size: 0.9em;
    }
    pre {
      background: #f5f5f5;
      padding: 1em;
      border-radius: 4px;
      overflow-x: auto;
      margin: 1em 0;
    }
    .meta {
      background: #f5f5f5;
      padding: 1em;
      border-radius: 4px;
      margin-bottom: 2em;
      font-size: 0.9em;
      color: #666;
    }
  </style>
</head>
<body>
${includeMeta ? getMetaHTML() : ''}
${body}
</body>
</html>`

  return html
}

/**
 * 纯文本格式
 */
function toText(content: string): string {
  return content
    .replace(/#{1,6}\s+/g, '') // 移除标题标记
    .replace(/\*\*([^*]+)\*\*/g, '$1') // 移除粗体
    .replace(/\*([^*]+)\*/g, '$1') // 移除斜体
    .replace(/`([^`]+)`/g, '$1') // 移除行内代码
    .replace(/```[\s\S]*?```/g, '[代码块]') // 移除代码块
    .replace(/^> /gm, '') // 移除引用标记
    .replace(/^- /gm, '• ') // 统一列表符号
    .replace(/\n{3,}/g, '\n\n') // 合并多余空行
    .trim()
}

/**
 * JSON 格式
 */
function toJSON(content: string, includeMeta: boolean): string {
  const data = {
    content,
    ...(includeMeta && {
      metadata: {
        generatedAt: new Date().toISOString(),
        format: 'weekly-report',
        version: '2.0'
      }
    })
  }

  return JSON.stringify(data, null, 2)
}

/**
 * Markdown 转 HTML（简化版）
 */
function markdownToHTML(markdown: string): string {
  let html = markdown

  // 标题
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>')

  // 粗体
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

  // 斜体
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>')

  // 代码
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')

  // 引用
  html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')

  // 列表
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>')
  html = html.replace(/(<li>.*<\/li>)/g, '<ul>$1</ul>')
  html = html.replace(/<\/ul>\n<ul>/g, '\n')

  // 段落
  html = html.split('\n\n').map(para => {
    if (para.includes('<h') || para.includes('<ul') || para.includes('<blockquote')) {
      return para
    }
    return `<p>${para}</p>`
  }).join('\n')

  return html
}

/**
 * 获取元数据
 */
function getMetadata(): string {
  const now = new Date()
  return `---
生成时间: ${formatDateTime(now)}
周次: ${getWeekNumber(now)}
---`
}

/**
 * 获取元数据 HTML
 */
function getMetaHTML(): string {
  const now = new Date()
  return `<div class="meta">
  <strong>生成时间:</strong> ${formatDateTime(now)}<br>
  <strong>周次:</strong> ${getWeekNumber(now)}
</div>`
}

/**
 * 下载文件
 */
function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * 格式化日期
 */
function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * 格式化日期时间
 */
function formatDateTime(date: Date): string {
  const dateStr = formatDate(date)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${dateStr} ${hours}:${minutes}`
}

/**
 * 获取周数
 */
function getWeekNumber(date: Date): string {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
  return `${date.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`
}

/**
 * 复制到剪贴板
 */
export async function copyToClipboard(content: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(content)
    return true
  } catch (error) {
    console.error('复制失败:', error)
    return false
  }
}

/**
 * 获取导出格式的显示名称
 */
export function getFormatDisplayName(format: ExportFormat): string {
  const names: Record<ExportFormat, string> = {
    markdown: 'Markdown',
    html: 'HTML',
    text: '纯文本',
    json: 'JSON',
    docx: 'Word 文档'
  }
  return names[format]
}
