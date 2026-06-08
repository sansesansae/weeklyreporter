import { NextRequest, NextResponse } from 'next/server'
import { getAllUploads, getTotalStorageSize, clearAllRecords, getStorageStats, cleanupOldRecords } from '@/lib/monitor'

export async function GET(request: NextRequest) {
  try {
    const { week } = request.nextUrl.searchParams

    let files = getAllUploads()

    // 按周筛选
    if (week) {
      files = files.filter(f => f.weekNumber === week)
    }

    // 获取存储统计
    const stats = getStorageStats()

    return NextResponse.json({
      success: true,
      files,
      stats: {
        ...stats,
        totalSizeFormatted: stats.totalSizeFormatted,
      },
    })
  } catch (error) {
    console.error('Uploads fetch error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '获取上传记录失败',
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
      // 仅清理过期文件（默认30天）
      cleanedCount = cleanupOldRecords(30)
    } else {
      // 清理所有文件（仅元数据，不涉及隐私）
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
    console.error('Cleanup error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '清理失败',
      },
      { status: 500 }
    )
  }
}