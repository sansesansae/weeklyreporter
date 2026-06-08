import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/sonner"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "WeeklyAI - 智能周报生成器 | AI-Powered",
  description: "Notion风格的智能周报生成工具，支持多格式数据导入（Excel/CSV/TXT），AI 自动生成结构化周报，支持多格式导出、历史记录、对比分析、KPI 图表可视化。优化移动端性能，内置后台监控和文件管理。",
  keywords: ["周报生成", "AI", "Notion", "Excel", "CSV", "智能生成", "周报模板", "移动端优化", "后台监控"],
  authors: [{ name: "Z.ai Team" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "WeeklyAI - 智能周报生成器",
    description: "AI-Powered weekly report generator with Notion-style UI. Supports multiple data imports (Excel/CSV/TXT), automatic AI generation, multi-format export, history tracking, and KPI visualization. Optimized for mobile performance with backend monitoring and file management.",
    url: "https://weeklyai.z.ai",
    siteName: "WeeklyAI",
    type: "website",
  },
  metadata: [
    {
      url: "https://weeklyai.z.ai",
      title: "WeeklyAI - 智能周报生成器",
      description: "AI-Powered weekly report generator with Notion-style UI",
    },
    {
      url: "https://weeklyai.z.ai/admin",
      title: "WeeklyAI - 管理后台",
      description: "管理后台监控和文件管理",
    },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  )
}