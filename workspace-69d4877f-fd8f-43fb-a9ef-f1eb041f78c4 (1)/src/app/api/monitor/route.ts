import { NextRequest, NextResponse } from 'next/server'
import { getPerformanceStats, getHealthCheck, getPerformanceReport } from '@/lib/monitor'
import { recordUploadFile, getAllUploads, getTotalStorageSize, clearAllRecords, cleanupOldRecords } from '@/lib/monitor'

export async function GET(request: NextRequest) {
  try {
    const { endpoint, action } = request.nextUrl.searchParams

    // 统一的监控入口
    if (endpoint === 'health') {
      const health = getHealthCheck()
      return NextResponse.json({
        success: true,
        ...health,
      })
    }

    // 性能指标
    if (endpoint === 'performance') {
      const report = getPerformanceReport()
      return NextResponse.json({
        success: true,
        ...report,
      })
    }

    // 获取日志
    if (endpoint === 'logs') {
      const stats = getPerformanceStats()
      return NextResponse.json({
        success: true,
        logs: stats.recentLogs,
        stats: {
          totalRequests: stats.totalRequests,
          totalErrors: stats.totalErrors,
          averageResponseTime: stats.averageResponseTime,
          slowRequests: stats.slowRequests,
          errorLogs: stats.errorLogs,
        },
      })
    }

    // 获取存储统计
    if (endpoint === 'storage') {
      const files = getAllUploads()
      const stats = getStorageStats()

      return NextResponse.json({
        success: true,
        uploads: {
          totalFiles: files.length,
          totalFilesFormatted: stats.uniqueFileCount,
          totalSize: stats.totalSize,
          totalSizeFormatted: stats.totalSizeFormatted,
          records: files,
        },
        stats: {
          fileCount: stats.fileCount,
          uniqueFiles: stats.uniqueFileCount,
        },
      })
    }

    // 默认返回完整的监控报告
    const performanceReport = getPerformanceReport()
    return NextResponse.json({
      success: true,
      performance: performanceReport.performance,
      storage: {
        files: getAllUploads(),
        stats: getStorageStats(),
      },
      health: getHealthCheck(),
    })
  } catch (error) {
    console.error('Monitor fetch error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取监控数据失败',
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { cleanupOnly } = request.nextUrl.searchParams

    let cleanedCount = 0
    let deletedCount = 0

    if (cleanupOnly) {
      // 清理过期文件（30天）
      cleanedCount = cleanupOldRecords(30)
    } else {
      // 清理所有文件记录
      deletedCount = getAllUploads().length
      clearAllRecords()
    }

    return NextResponse.json({
      success: true,
      cleaned: cleanedCount,
      deleted: deletedCount,
      message: cleanupOnly
        ? `已清理 ${cleanedCount} 个过期文件记录`
        : `已删除 ${deletedCount} 个文件记录`,
    })
  } catch (error) {
    console.error('Monitor cleanup error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '清理失败',
      },
      { status: 500 }
    )
  }
}