/**
 * 上传文件监控
 */

import { NextRequest, NextResponse } from 'next/server'

// 存储上传文件的元数据
const uploadStore: Map<string, UploadRecord> = new Map()

interface UploadRecord {
  id: string
  filename: string
  size: number
  contentType: string
  uploadedAt: string
  fileSizeFormatted: string
  weekNumber?: string
}

// 生成唯一 ID
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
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

/**
 * 记录上传文件
 */
export function recordUploadFile(filename: string, size: number, contentType: string) {
  const id = generateId()
  const now = new Date()

  const record: UploadRecord = {
    id,
    filename,
    size,
    contentType,
    uploadedAt: now.toISOString(),
    fileSizeFormatted: formatFileSize(size),
    weekNumber: getWeekNumber(now),
  }

  uploadStore.set(id, record)
  return id
}

/**
 * 获取所有上传记录
 */
export function getAllUploads(): UploadRecord[] {
  return Array.from(uploadStore.values()).sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploaded).getTime()
  )
}

/**
 * 获取总存储空间
 */
export function getTotalStorageSize(): number {
  let total = 0
  for (const record of uploadStore.values()) {
    total += record.size
  }
  return total
}

/**
 * 清理所有文件记录（仅元数据，不涉及隐私）
 */
export function clearAllRecords(): void {
  uploadStore.clear()
}

/**
 * 清理过期的文件记录
 */
export function cleanupOldRecords(maxAgeDays: number = 30): number {
  const now = new Date()
  const maxAge = maxAgeDays * 24 * 60 * 60 * 1000
  let cleanedCount = 0

  for (const [id, record] of uploadStore.entries()) {
    const fileAge = now.getTime() - new Date(record.uploadedAt).getTime()
    if (fileAge > maxAge) {
      uploadStore.delete(id)
      cleanedCount++
    }
  }

  return cleanedCount
}

/**
 * 获取存储空间使用统计
 */
export function getStorageStats() {
  const records = getAllUploads()
  const totalSize = getTotalStorageSize()
  const fileCount = records.length
  const uniqueFiles = new Set(records.map(r => r.filename)).size

  return {
    totalSize,
    totalSizeFormatted: formatFileSize(totalSize),
    fileCount,
    uniqueFileCount: uniqueFiles,
    records,
  }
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