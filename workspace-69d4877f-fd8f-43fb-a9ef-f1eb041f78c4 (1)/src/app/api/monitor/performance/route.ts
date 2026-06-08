import { NextRequest, NextResponse } from 'next/server'
import { getStorageStats } from '@/lib/monitor'

// 性能监控数据存储
const performanceLogs: Array<{
  timestamp: string
  method: string
  path: string
  duration: number
  status: number
  userAgent?: string
  ipAddress?: string
}>[] = []

// 性能指标
export interface PerformanceStats {
  totalRequests: number
  totalErrors: number
  averageResponseTime: number
  slowRequests: number // > 3 秒
  apiEndpoints: Record<string, {
    total: number
    avgTime: number
    errorCount: number
  }>
}

/**
 * 记录 API 请求性能
 */
export function logPerformance(
  method: string,
  path: string,
  duration: number,
  status: number,
  userAgent?: string,
  ipAddress?: string
) {
  const log = {
    timestamp: new Date().toISOString(),
    method,
    path,
    duration,
    status,
    userAgent,
    ipAddress,
  }

  performanceLogs.push(log)

  // 限制日志数量，避免内存泄漏
  if (performanceLogs.length > 1000) {
    performanceLogs.splice(0, performanceLogs.length - 1000)
  }
}

/**
 * 获取性能统计
 */
export function getPerformanceStats(): PerformanceStats {
  const totalRequests = performanceLogs.length
  const errorLogs = performanceLogs.filter(log => log.status >= 400)
  const successLogs = performanceLogs.filter(log => log.status < 400)

  const totalDuration = performanceLogs.reduce((sum, log) => sum + log.duration, 0)
  const averageResponseTime = totalRequests > 0 ? totalDuration / totalRequests : 0

  const slowRequests = performanceLogs.filter(log => log.duration > 3000).length

  // 统计各个 API 端点的性能
  const endpointStats: Record<string, {
    total: number
    avgTime: number
    errorCount: number
  }> = {}

  for (const log of performanceLogs) {
    const key = `${log.method} ${log.path}`
    if (!endpointStats[key]) {
      endpointStats[key] = { total: 0, avgTime: 0, errorCount: 0 }
    }
    endpointStats[key].total++
    endpointStats[key].avgTime += log.duration
    if (log.status >= 400) {
      endpointStats[key].errorCount++
    }
  }

  // 计算平均值
  for (const key in endpointStats) {
    endpointStats[key].avgTime = endpointStats[key].avgTime / endpointStats[key].total
  }

  return {
    totalRequests,
    totalErrors,
    successLogs: totalRequests - errorLogs.length,
    averageResponseTime,
    slowRequests,
    errorLogs,
    endpointStats,
    recentLogs: performanceLogs.slice(-20), // 最近 20 条日志
  }
}

/**
 * 清理旧的日志
 */
export function cleanupOldLogs(maxAgeHours: number = 24): number {
  const now = new Date()
  const maxAge = maxAgeHours * 60 * 60 * 1000
  const initialLength = performanceLogs.length

  for (let i = 0; i < performanceLogs.length; i++) {
    const logAge = now.getTime() - new Date(performanceLogs[i].timestamp).getTime()
    if (logAge > maxAge) {
      performanceLogs.splice(i, 1)
      i--
    }
  }

  return initialLength - performanceLogs.length
}

/**
 * 获取健康检查报告
 */
export function getHealthCheck() {
  const stats = getPerformanceStats()
  const errorRate = stats.totalRequests > 0
    ? (stats.totalErrors / stats.totalRequests) * 100
    : 0

  let health = 'healthy'

  if (errorRate > 10) {
    health = 'warning'
  }
  if (errorRate > 20) {
    health = 'critical'
  }
  if (stats.averageResponseTime > 3000) {
    health = 'warning'
  }

  return {
    health,
    uptime: process.uptime ? Math.floor(process.uptime()) : 0,
    timestamp: new Date().toISOString(),
    errorRate: errorRate.toFixed(2),
    ...stats,
  }
}

/**
 * 获取性能报告
 */
export function getPerformanceReport() {
  const stats = getPerformanceStats()
  const uploadStats = getStorageStats()

  return {
    performance: stats,
    storage: uploadStats,
    system: {
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      memory: {
        rss: process.memoryUsage?.rss || 0,
        heapTotal: process.memoryUsage?.heapTotal || 0,
        heapUsed: process.memoryUsage?.heapUsed || 0,
        rssFormatted: formatFileSize(process.memoryUsage?.rss || 0),
        heapTotalFormatted: formatFileSize(process.memoryUsage?.heapTotal || 0),
        heapUsedFormatted: formatFileSize(process.memoryUsage?.heapUsed || 0),
      },
    },
  }
}

/**
 * 格式化文件大小
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const size = bytes / Math.pow(1024, Math.floor(Math.log2(bytes) / Math.log2(1024)))
  const unit = units[Math.min(Math.floor(Math.log2(bytes) / Math.log2(1024)), 2)]
  return `${size.toFixed(2)} ${unit}`
}