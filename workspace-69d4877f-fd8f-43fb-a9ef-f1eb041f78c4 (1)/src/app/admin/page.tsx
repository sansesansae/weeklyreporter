'use client'

import { useState, useEffect } from 'react'
import {
  Activity,
  BarChart3,
  Clock,
  FileText,
  TrendingUp,
  Trash2,
  Download,
  AlertCircle,
  Zap,
  CheckCircle2,
  Calendar,
  HardDrive,
  Database,
  Upload
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from 'sonner'
import {
  getPerformanceStats,
  getStorageStats,
  getAllUploads,
  clearAllRecords,
  cleanupOldRecords,
  getHealthCheck,
} from '@/lib/monitor'

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'logs' | 'files'>('overview')
  const [performanceStats, setPerformanceStats] = useState<any>(null)
  const [storageStats, setStorageStats] = useState<any>(null)
  const [uploadFiles, setUploadFiles] = useState<any[]>([])
  const [healthStatus, setHealthStatus] = useState<any>(null)
  const [isCleaning, setIsCleaning] = useState(false)

  // 加载数据
  useEffect(() => {
    loadDashboardData()
    const interval = setInterval(loadDashboardData, 30000) // 30秒自动刷新
    return () => clearInterval(interval)
  }, [])

  const loadDashboardData = async () => {
    try {
      // 并行加载所有数据
      const [perfData, storageData] = await Promise.all([
        fetch('/api/monitor').then(r => r.json()),
        fetch('/api/monitor/uploads').then(r => r.json()),
      ])

      if (perfData.success) {
        setPerformanceStats(perfData.performance)
        setHealthStatus(perfData.health)
      }

      if (storageData.success) {
        setStorageStats(storageData.storage)
        setUploadFiles(storageData.uploads.files)
      }
    } catch (error) {
      console.error('加载数据失败:', error)
      toast.error('加载数据失败')
    }
  }

  const handleCleanup = async (cleanupOnly: boolean = true) => {
    setIsCleaning(true)

    try {
      const response = await fetch('/api/monitor', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cleanupOnly }),
      })

      const result = await response.json()

      toast.success(result.message)

      // 刷新数据
      await loadDashboardData()
    } catch (error) {
      console.error('清理失败:', error)
      toast.error('清理失败')
    } finally {
      setIsCleaning(false)
    }
  }

  const formatDuration = (ms: number): string => {
    if (!ms) return '0ms'
    if (ms < 1000) return `${ms}ms`
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
    return `${(ms / 1000).toFixed(1)}m`
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  const getStatusColor = (status: string): string => {
    if (status === 'healthy') return 'text-green-600'
    if (status === 'warning') return 'text-yellow-600'
    if (status === 'critical') return 'text-red-600'
    return 'text-gray-600'
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
              <Database className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-semibold">管理后台</h1>
          </div>
          <div className="text-sm text-muted-foreground">
            <Database className="inline w-4 h-4 mr-1" />
            {performanceStats?.uptime || 0}s 运行时间
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-6">
        <Tabs defaultValue="overview" onValueChange={setActiveTab} className="w-full">
          <TabsList>
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <Activity className="w-4 h-4" />
              概览
            </TabsTrigger>
            <TabsTrigger value="logs" className="files">
              <FileText className="w-4 h-4 mr-2" />
              日志
            </TabsTrigger>
            <TabsTrigger value="files" className="files">
              <HardDrive className="w-4 h-4 mr-2" />
              文件管理
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* 健康状态 */}
            {healthStatus && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>系统状态</AlertTitle>
                <AlertDescription className="mt-2">
                  <div className="flex flex-wrap gap-2 text-sm">
                    <Badge variant={healthStatus.health as 'health' ? 'default' : 'destructive'}>
                      {healthStatus.health.toUpperCase()}
                    </Badge>
                    <span className={getStatusColor(healthStatus.health)}>
                      {healthStatus.health === 'healthy' ? '系统运行正常' : '需要关注'}
                    </span>
                    <span>运行时间: {healthStatus.uptime}s</span>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* 性能指标卡片 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">
                    <TrendingUp className="w-4 h-4 text-green-600" />
                    请求量
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="text-2xl font-bold">
                    {performanceStats?.totalRequests || 0}
                  </div>
                  <p className="text-sm text-muted-foreground text-xs mt-1">
                    {performanceStats?.successLogs || 0} 成功
                  </p>
                  {performanceStats?.slowRequests > 0 && (
                    <p className="text-xs text-red-500 text-xs mt-1">
                      {performanceStats?.slowRequests} 个慢速请求
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">
                    <Clock className="w-4 h-4 text-blue-600" />
                    平均响应时间
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="text-2xl font-bold">
                    {performanceStats?.averageResponseTime ? formatDuration(performanceStats.averageResponseTime) : '0ms'}
                  </div>
                  <p className="text-sm text-muted-foreground text-xs mt-1">
                    {performanceStats?.averageResponseTime > 2000 ? '需要优化' : '性能良好'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">
                    <Zap className="w-4 h-4 text-yellow-600" />
                    错误率
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="text-2xl font-bold">
                    {performanceStats?.totalErrors && performanceStats.totalRequests > 0
                      ? `${(performanceStats.totalErrors / performanceStats.totalRequests * 100).toFixed(1)}%`
                      : '0%'}
                  </div>
                  <p className="text-sm text-muted-foreground text-xs mt-1">
                    {performanceStats?.totalErrors || 0} 个错误
                  </p>
                </CardContent>
              </Card>

              <Card className="md:col-span-1">
                <CardHeader>
                  <CardTitle className="text-sm font-medium">
                    <FileText className="w-4 h-4 text-purple-600" />
                    存储使用
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-2xl font-bold">
                        {storageStats?.totalFiles || 0}
                      </div>
                      <p className="text-sm text-muted-foreground text-xs">
                        总文件数
                      </p>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">
                        {storageStats?.uniqueFiles || 0}
                      </div>
                      <p className="text-sm text-muted-foreground text-xs">
                        去重文件
                      </p>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">
                        {storageStats?.totalSizeFormatted || '0 B'}
                      </div>
                      <p className="text-sm text-muted-foreground text-xs">
                        已用存储
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              </div>

              {/* 端点图表 */}
              {performanceStats?.endpointStats && Object.keys(performanceStats.endpointStats).length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">
                      <Activity className="w-4 h-4 text-blue-600" />
                      API 端点分析
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">API 路径</TableHead>
                          <TableHead className="text-xs text-right">请求次数</TableHead>
                          <TableHead className="text-xs text-right">平均耗时</TableHead>
                          <TableHead className="text-xs text-right">错误次数</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Object.entries(performanceStats.endpointStats).map(([key, stats]) => (
                          <TableRow key={key}>
                            <TableCell className="text-xs">{key}</TableCell>
                            <TableCell className="text-xs text-right font-medium">
                              {stats.total}
                            </TableCell>
                            <TableCell className="text-xs text-right">
                              {stats.avgTime > 0 ? formatDuration(stats.avgTime) : '-'}
                            </TableCell>
                            <TableCell className="text-xs text-right text-red-500">
                              {stats.errorCount > 0 ? stats.errorCount : '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Logs Tab */}
            <TabsContent value="logs" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 快速统计 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">
                      <FileText className="w-4 h-4 text-blue-600" />
                      日志统计
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">总请求数：</span>
                        <Badge>{performanceStats?.totalRequests || 0}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">错误请求：</span>
                        <Badge variant={performanceStats?.totalErrors > 0 ? 'destructive' : 'default'}>
                          {performanceStats?.totalErrors || 0}
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">慢速请求（&gt;3s）：</span>
                        <Badge variant={performanceStats?.slowRequests > 0 ? 'destructive' : 'default'}>
                          {performanceStats?.slowRequests || 0}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* 最近日志 */}
                <Card className="md:col-span-1">
                  <CardHeader>
                    <CardTitle className="text-sm font-medium">
                      <Clock className="w-4 h-4 text-blue-600" />
                      最近日志（最近20条）
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <ScrollArea className="h-[400px]">
                      {performanceStats?.recentLogs && performanceStats.recentLogs.length > 0 ? (
                        <div className="space-y-2">
                          {performanceStats.recentLogs.map((log: any, index: number) => (
                            <div key={index} className="text-xs font-mono p-2 bg-muted/50 rounded font-mono">
                              <div className="flex justify-between mb-1">
                                <span className="text-muted-foreground">
                                  {log.timestamp.slice(11, 19)}
                                </span>
                                <Badge variant={log.status >= 400 ? 'destructive' : 'default'}>
                                  {log.status}
                                </Badge>
                              </div>
                              <div className="text-xs">
                                <span className="text-muted-foreground mr-2">{log.method} {log.path}</span>
                                <span className={log.status >= 400 ? 'text-red-500' : 'text-green-600'}>
                                  {log.duration}ms
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-muted-foreground text-center py-8">
                          暂无日志记录
                        </div>
                      )}
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Files Tab */}
            <TabsContent value="files" className="space-y-6">
              {/* 存储统计 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">
                    <HardDrive className="w-4 h-4 text-blue-600" />
                    存储统计
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">总文件数：</span>
                      <Badge>{storageStats?.totalFiles || 0}</Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">重复文件：</span>
                      <Badge variant={storageStats && storageStats.uniqueFiles < storageStats.totalFiles ? 'default' : 'warning'}>
                        {storageStats?.uniqueFiles || 0}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">已用存储：</span>
                      <span className="font-medium">{storageStats?.totalSizeFormatted || '0 B'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 文件列表 */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium">
                    <Upload className="w-4 h-4 text-blue-600" />
                    上传文件列表
                    <span className="text-xs text-muted-foreground ml-2">
                      共 {uploadFiles.length} 个文件
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  {uploadFiles.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Upload className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>暂无文件记录</p>
                    </div>
                  ) : (
                    <ScrollArea className="max-h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-xs">文件名</TableHead>
                            <TableHead className="text-xs text-right">大小</TableHead>
                            <TableHead className="text-xs text-right">格式</TableHead>
                            <TableHead className="text-xs">周次</TableHead>
                            <TableHead className="text-xs">上传时间</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {uploadFiles.map((file: any, index) => (
                            <TableRow key={index}>
                              <TableCell className="text-xs font-medium">
                                {file.filename}
                              </TableCell>
                              <TableCell className="text-xs text-right">
                                {file.fileSizeFormatted}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {file.filename.includes('.xlsx') ? 'Excel' :
                                 file.filename.includes('.csv') ? 'CSV' :
                                 file.filename.includes('.txt') ? 'TXT' : 'MD'}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {file.weekNumber || '-'}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {formatDate(file.uploadedAt)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>

              {/* 一键清理按钮 */}
              <Card className="border-l-4 border-yellow-400 bg-yellow-50/50">
                  <CardContent className="p-4">
                    <div className="space-y-4">
                      <div className="text-sm text-muted-foreground mb-2">
                        ⚠️ 文件管理功能说明
                      </div>
                      <div className="space-y-2 text-sm">
                        <p>• 文件仅记录元数据（文件名、大小、格式、时间）</p>
                        <p>• 不涉及隐私数据（文件内容不保存）</p>
                        <p>• 清理操作仅删除元数据记录</p>
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground mb-2">
                          <strong>清理选项：</strong>
                        </p>
                        <div className="flex gap-2">
                          <Button
                            variant="outline" size="sm"
                            onClick={() => handleCleanup(true)}
                            disabled={isCleaning}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            清理过期文件（30天）
                          </Button>
                          <Button
                            variant="destructive" size="sm"
                            onClick={() => handleCleanup(false)}
                            disabled={isCleaning}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            清理所有文件
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}