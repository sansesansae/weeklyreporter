'use client'

import React from 'react'
import { useState, useEffect } from 'react'
import { Upload, FileText, Sparkles, Download, Copy, X, MoreVertical, Sparkles as SparklesIcon, History, BarChart2, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { exportReport, ExportFormat, getFormatDisplayName, copyToClipboard } from '@/lib/export'
import { saveReport, getReports, getLastWeekReport, compareReports, WeeklyReport, extractMetricsFromContent } from '@/lib/report-history'
import { ReportCharts } from '@/components/report-charts'

export default function WeeklyAI() {
  const [files, setFiles] = useState<File[]>([])
  const [textInput, setTextInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedReport, setGeneratedReport] = useState('')
  const [tone, setTone] = useState<'professional' | 'internet' | 'minimal'>('professional')
  const [audience, setAudience] = useState<'manager' | 'team' | 'self'>('manager')

  // V2 功能状态
  const [isPolishing, setIsPolishing] = useState(false)
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [historyReports, setHistoryReports] = useState<WeeklyReport[]>([])
  const [showCompareDialog, setShowCompareDialog] = useState(false)
  const [comparisonResult, setComparisonResult] = useState<any>(null)
  const [showPolishMenu, setShowPolishMenu] = useState(false)
  const [previewTab, setPreviewTab] = useState<'report' | 'charts'>('report')

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const droppedFiles = Array.from(e.dataTransfer.files)
    const validFiles = droppedFiles.filter(file =>
      file.name.endsWith('.xlsx') ||
      file.name.endsWith('.csv') ||
      file.name.endsWith('.txt') ||
      file.name.endsWith('.md')
    )

    if (validFiles.length === 0) {
      toast.error('请上传 .xlsx, .csv, .txt 或 .md 格式的文件')
      return
    }

    setFiles(prev => [...prev, ...validFiles])
    toast.success(`已添加 ${validFiles.length} 个文件`)
  }

  const handleFileRemove = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleGenerate = async () => {
    if (files.length === 0 && !textInput.trim()) {
      toast.error('请先上传文件或输入文本内容')
      return
    }

    setIsGenerating(true)

    try {
      // 准备文件数据
      const formData = new FormData()
      files.forEach(file => {
        formData.append('files', file)
      })
      formData.append('textInput', textInput)
      formData.append('tone', tone)
      formData.append('audience', audience)

      // 上传文件并解析
      const uploadResponse = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (!uploadResponse.ok) {
        throw new Error('文件上传失败')
      }

      const { content } = await uploadResponse.json()

      // 生成周报
      const generateResponse = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          tone,
          audience,
        }),
      })

      if (!generateResponse.ok) {
        throw new Error('生成失败')
      }

      const { report } = await generateResponse.json()
      setGeneratedReport(report)
      toast.success('周报生成成功！')

      // 保存到历史记录
      saveReport({
        content: report,
        tone,
        audience,
        metrics: extractMetricsFromContent(report)
      })

      // 更新历史记录列表
      setHistoryReports(getReports().reverse())
    } catch (error) {
      console.error('Error:', error)
      toast.error('生成失败，请重试')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopy = async () => {
    try {
      const success = await copyToClipboard(generatedReport)
      if (success) {
        toast.success('已复制到剪贴板')
      }
    } catch (error) {
      console.error('复制失败:', error)
      toast.error('复制失败')
    }
  }

  const handleDownload = (format: ExportFormat = 'markdown') => {
    try {
      exportReport(generatedReport, format, {
        filename: `weekly-report-${new Date().toISOString().split('T')[0]}`,
        includeTimestamp: true,
        includeMeta: true
      })
      toast.success(`已导出 ${getFormatDisplayName(format)} 格式`)
    } catch (error) {
      console.error('导出失败:', error)
      toast.error('导出失败')
    }
  }

  const handlePolish = async (action: string, options?: any) => {
    setIsPolishing(true)
    setShowPolishMenu(false)

    try {
      const response = await fetch('/api/polish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: generatedReport,
          action,
          ...options,
        }),
      })

      if (!response.ok) {
        throw new Error('润色失败')
      }

      const { content } = await response.json()
      setGeneratedReport(content)

      // 更新当前周报的指标
      const updatedMetrics = extractMetricsFromContent(content)
      if (historyReports.length > 0) {
        const currentReport = historyReports[0]
        const updatedReport = { ...currentReport, content, metrics: updatedMetrics }
        setHistoryReports(prev => [updatedReport, ...prev.slice(1)])
      }

      toast.success('润色成功！')
    } catch (error) {
      console.error('Polish error:', error)
      toast.error('润色失败，请重试')
    } finally {
      setIsPolishing(false)
    }
  }

  const handleShowHistory = () => {
    const reports = getReports()
    setHistoryReports(reports)
    setShowHistoryDialog(true)
  }

  const handleLoadReport = (report: WeeklyReport) => {
    setGeneratedReport(report.content)
    setTone(report.tone as any)
    setAudience(report.audience as any)
    setShowHistoryDialog(false)
    toast.success('已加载历史周报')
  }

  const handleCompareWithLastWeek = () => {
    const lastWeekReport = getLastWeekReport()

    if (!lastWeekReport) {
      toast.error('没有找到上周的周报')
      return
    }

    const currentReport = {
      id: 'current',
      content: generatedReport,
      tone,
      audience,
      createdAt: new Date().toISOString(),
      weekNumber: getWeekNumber(new Date()),
      metrics: extractMetricsFromContent(generatedReport),
    }

    const comparison = compareReports(currentReport, lastWeekReport)
    setComparisonResult(comparison)
    setShowCompareDialog(true)
  }

  const getWeekNumber = (date: Date): string => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
    const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
    return `${date.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
                <SparklesIcon className="w-4 h-4" />
              </div>
              <h1 className="text-xl font-semibold">WeeklyAI</h1>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={handleCompareWithLastWeek} disabled={!generatedReport}>
                <BarChart2 className="w-4 h-4 mr-2" />
                对比
              </Button>
              <Button variant="ghost" size="sm" onClick={handleShowHistory}>
                <History className="w-4 h-4 mr-2" />
                历史
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-6 pb-24">
        {/* Welcome Message */}
        {!generatedReport && files.length === 0 && !textInput && (
          <Card className="mb-6 bg-primary/5 border-primary/20">
            <CardContent className="p-6">
              <div className="flex gap-4">
                <div className="flex-shrink-0">
                  <SparklesIcon className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold mb-2">欢迎使用 WeeklyAI</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    将本周的工作记录拖拽到左侧,选择生成风格,AI 将自动为您生成结构化的周报。
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2 py-1 bg-background rounded-md">📁 支持 Excel/CSV/TXT</span>
                    <span className="px-2 py-1 bg-background rounded-md">📝 直接粘贴内容</span>
                    <span className="px-2 py-1 bg-background rounded-md">✨ AI 智能生成</span>
                    <span className="px-2 py-1 bg-background rounded-md">📋 多格式导出</span>
                    <span className="px-2 py-1 bg-background rounded-md">📊 KPI 图表分析</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left Panel - Upload & Configure */}
          <div className="space-y-6">
            {/* Upload Area */}
            <Card className="border-dashed border-2">
              <CardContent className="p-6">
                <div
                  className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/50 transition-colors cursor-pointer"
                  onDrop={handleFileDrop}
                  onDragOver={(e) => e.preventDefault()}
                >
                  <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-lg font-medium mb-2">拖拽文件到这里</p>
                  <p className="text-sm text-muted-foreground">
                    支持 .xlsx, .csv, .txt, .md 格式
                  </p>
                </div>

                {/* File List */}
                {files.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-muted rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-medium truncate max-w-xs">
                            {file.name}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleFileRemove(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Text Input */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-3">文本输入</h3>
                <Textarea
                  placeholder="或直接粘贴工作记录、日报内容..."
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  rows={6}
                  className="resize-none"
                />
              </CardContent>
            </Card>

            {/* Configuration */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">生成配置</h3>

                <Tabs defaultValue="tone" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="tone">语气风格</TabsTrigger>
                    <TabsTrigger value="audience">目标读者</TabsTrigger>
                  </TabsList>

                  <TabsContent value="tone" className="mt-4 space-y-3">
                    <button
                      onClick={() => setTone('professional')}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        tone === 'professional'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium mb-1">严谨专业</div>
                      <div className="text-xs text-muted-foreground">
                        适合正式场合汇报给领导
                      </div>
                    </button>

                    <button
                      onClick={() => setTone('internet')}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        tone === 'internet'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium mb-1">互联网黑话</div>
                      <div className="text-xs text-muted-foreground">
                        使用流行词汇，生动有趣
                      </div>
                    </button>

                    <button
                      onClick={() => setTone('minimal')}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        tone === 'minimal'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium mb-1">极简主义</div>
                      <div className="text-xs text-muted-foreground">
                        简洁明了，突出重点
                      </div>
                    </button>
                  </TabsContent>

                  <TabsContent value="audience" className="mt-4 space-y-3">
                    <button
                      onClick={() => setAudience('manager')}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        audience === 'manager'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium mb-1">汇报给老板</div>
                      <div className="text-xs text-muted-foreground">
                        强调成果和价值，便于决策
                      </div>
                    </button>

                    <button
                      onClick={() => setAudience('team')}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        audience === 'team'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium mb-1">同步给同事</div>
                      <div className="text-xs text-muted-foreground">
                        详细说明，便于协作
                      </div>
                    </button>

                    <button
                      onClick={() => setAudience('self')}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        audience === 'self'
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium mb-1">自我复盘</div>
                      <div className="text-xs text-muted-foreground">
                        深度思考，总结经验
                      </div>
                    </button>
                  </TabsContent>
                </Tabs>

                {/* Generate Button */}
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || (files.length === 0 && !textInput.trim())}
                  className="w-full mt-6"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      生成中...
                    </>
                  ) : (
                    <>
                      <SparklesIcon className="w-4 h-4 mr-2" />
                      生成周报
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Preview */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <h2 className="text-lg font-semibold">周报预览</h2>
                {generatedReport && (
                  <Tabs value={previewTab} onValueChange={(v) => setPreviewTab(v as any)}>
                    <TabsList>
                      <TabsTrigger value="report">文本</TabsTrigger>
                      <TabsTrigger value="charts">图表</TabsTrigger>
                    </TabsList>
                  </Tabs>
                )}
              </div>
              {generatedReport && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    <Copy className="w-4 h-4 mr-2" />
                    复制
                  </Button>

                  <DropdownMenu onOpenChange={setShowPolishMenu} open={showPolishMenu}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" disabled={isPolishing}>
                        <MoreVertical className={`w-4 h-4 mr-2 ${isPolishing ? 'animate-spin' : ''}`} />
                        智能润色
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handlePolish('expand')}>
                        <FileText className="w-4 h-4 mr-2" />
                        扩展内容
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handlePolish('simplify')}>
                        <FileText className="w-4 h-4 mr-2" />
                        精简内容
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handlePolish('optimize')}>
                        <SparklesIcon className="w-4 h-4 mr-2" />
                        优化表达
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handlePolish('switch_tone', { targetTone: tone === 'professional' ? 'internet' : 'professional' })}>
                        <SparklesIcon className="w-4 h-4 mr-2" />
                        切换语气
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Download className="w-4 h-4 mr-2" />
                        导出
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleDownload('markdown')}>
                        <FileText className="w-4 h-4 mr-2" />
                        Markdown 格式
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDownload('html')}>
                        <Eye className="w-4 h-4 mr-2" />
                        HTML 网页
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDownload('text')}>
                        <Copy className="w-4 h-4 mr-2" />
                        纯文本
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDownload('json')}>
                        <MoreVertical className="w-4 h-4 mr-2" />
                        JSON 数据
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </div>

            <Card className="h-[calc(100vh-200px)]">
              <CardContent className="p-0 h-full">
                {generatedReport ? (
                  <Tabs value={previewTab} onValueChange={(v) => setPreviewTab(v as any)}>
                    <TabsContent value="report" className="h-full">
                      <ScrollArea className="h-full p-6">
                        <div className="prose prose-slate max-w-none">
                          {generatedReport.split('\n').map((line, index) => {
                            if (line.startsWith('##')) {
                              return (
                                <h2 key={index} className="text-xl font-semibold mt-6 mb-3 text-foreground border-b border-border pb-2">
                                  {line.replace(/^##\s*/, '')}
                                </h2>
                              )
                            }
                            if (line.startsWith('###')) {
                              return (
                                <h3 key={index} className="text-lg font-medium mt-4 mb-2 text-foreground">
                                  {line.replace(/^###\s*/, '')}
                                </h3>
                              )
                            }
                            if (line.startsWith('- ')) {
                              return (
                                <li key={index} className="ml-4 mb-2 text-muted-foreground list-disc">
                                  {line.replace(/^- /, '')}
                                </li>
                              )
                            }
                            if (line.startsWith('> ')) {
                              return (
                                <blockquote
                                  key={index}
                                  className="border-l-4 border-primary pl-4 my-4 bg-muted/50 py-2 pr-4 rounded-r text-muted-foreground"
                                >
                                  {line.replace(/^> /, '')}
                                </blockquote>
                              )
                            }
                            if (line.trim()) {
                              return (
                                <p key={index} className="mb-2 text-foreground leading-relaxed">
                                  {line}
                                </p>
                              )
                            }
                            return <React.Fragment key={index} />
                          })}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                    <TabsContent value="charts" className="h-full">
                      <ScrollArea className="h-full p-6">
                        <ReportCharts reports={historyReports} />
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground min-h-[300px]">
                    <div className="text-center">
                      <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                        <FileText className="w-10 h-10 opacity-50" />
                      </div>
                      <p className="text-lg font-medium mb-2">暂无内容</p>
                      <p className="text-sm max-w-xs mx-auto">上传文件或输入内容后生成周报</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* 历史记录 Dialog */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>历史周报</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-3">
              {historyReports.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>暂无历史周报</p>
                </div>
              ) : (
                historyReports.map((report) => (
                  <Card key={report.id} className="hover:bg-muted/50 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-sm font-semibold">{report.weekNumber}</span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(report.createdAt).toLocaleString('zh-CN')}
                            </span>
                          </div>
                          <div className="flex gap-2 text-xs text-muted-foreground mb-2">
                            <span>语气: {report.tone}</span>
                            <span>目标: {report.audience}</span>
                          </div>
                          <div className="text-sm text-muted-foreground line-clamp-3">
                            {report.content.substring(0, 150)}...
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleLoadReport(report)}
                        >
                          加载
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* 对比结果 Dialog */}
      <Dialog open={showCompareDialog} onOpenChange={setShowCompareDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>周报对比</DialogTitle>
          </DialogHeader>
          {comparisonResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-primary/5">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground mb-1">本周</div>
                    <div className="text-lg font-semibold">{comparisonResult.week2}</div>
                  </CardContent>
                </Card>
                <Card className="bg-secondary/50">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground mb-1">上周</div>
                    <div className="text-lg font-semibold">{comparisonResult.week1}</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardContent className="p-4">
                  <h3 className="font-semibold mb-3">指标对比</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">任务数量</span>
                      <span className={`font-medium ${comparisonResult.metrics.taskCountDelta > 0 ? 'text-green-600' : comparisonResult.metrics.taskCountDelta < 0 ? 'text-red-600' : ''}`}>
                        {comparisonResult.metrics.taskCountDelta > 0 ? '+' : ''}{comparisonResult.metrics.taskCountDelta}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">完成率</span>
                      <span className={`font-medium ${comparisonResult.metrics.completionRateDelta > 0 ? 'text-green-600' : comparisonResult.metrics.completionRateDelta < 0 ? 'text-red-600' : ''}`}>
                        {comparisonResult.metrics.completionRateDelta > 0 ? '+' : ''}{comparisonResult.metrics.completionRateDelta}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">风险数量</span>
                      <span className={`font-medium ${comparisonResult.metrics.riskCountDelta < 0 ? 'text-green-600' : comparisonResult.metrics.riskCountDelta > 0 ? 'text-red-600' : ''}`}>
                        {comparisonResult.metrics.riskCountDelta > 0 ? '+' : ''}{comparisonResult.metrics.riskCountDelta}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
