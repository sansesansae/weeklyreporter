/**
 * 周报历史管理
 */

export interface WeeklyReport {
  id: string
  content: string
  tone: string
  audience: string
  createdAt: string
  weekNumber: string
  metrics?: {
    taskCount?: number
    completionRate?: number
    riskCount?: number
  }
}

const STORAGE_KEY = 'weeklyai_reports'

/**
 * 保存周报
 */
export function saveReport(report: Omit<WeeklyReport, 'id' | 'createdAt' | 'weekNumber'>): WeeklyReport {
  const reports = getReports()

  const newReport: WeeklyReport = {
    ...report,
    id: generateId(),
    createdAt: new Date().toISOString(),
    weekNumber: getWeekNumber(new Date()),
  }

  reports.push(newReport)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))

  return newReport
}

/**
 * 获取所有周报
 */
export function getReports(): WeeklyReport[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch (error) {
    console.error('读取周报历史失败:', error)
    return []
  }
}

/**
 * 获取单个周报
 */
export function getReport(id: string): WeeklyReport | null {
  const reports = getReports()
  return reports.find(r => r.id === id) || null
}

/**
 * 删除周报
 */
export function deleteReport(id: string): void {
  const reports = getReports()
  const filtered = reports.filter(r => r.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
}

/**
 * 对比两个周报
 */
export function compareReports(report1: WeeklyReport, report2: WeeklyReport) {
  return {
    week1: report1.weekNumber,
    week2: report2.weekNumber,
    metrics: {
      taskCountDelta: (report1.metrics?.taskCount || 0) - (report2.metrics?.taskCount || 0),
      completionRateDelta: (report1.metrics?.completionRate || 0) - (report2.metrics?.completionRate || 0),
      riskCountDelta: (report1.metrics?.riskCount || 0) - (report2.metrics?.riskCount || 0),
    },
    improved: [],
    worsened: [],
    unchanged: [],
  }
}

/**
 * 获取上一周的周报
 */
export function getLastWeekReport(): WeeklyReport | null {
  const reports = getReports()
  const now = new Date()
  const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  const lastWeekNumber = getWeekNumber(lastWeek)

  return reports.find(r => r.weekNumber === lastWeekNumber) || null
}

/**
 * 按周数获取周报
 */
export function getReportsByWeek(weekNumber: string): WeeklyReport[] {
  const reports = getReports()
  return reports.filter(r => r.weekNumber === weekNumber)
}

/**
 * 按日期范围获取周报
 */
export function getReportsByDateRange(startDate: Date, endDate: Date): WeeklyReport[] {
  const reports = getReports()
  return reports.filter(r => {
    const reportDate = new Date(r.createdAt)
    return reportDate >= startDate && reportDate <= endDate
  })
}

/**
 * 清空所有周报
 */
export function clearAllReports(): void {
  localStorage.removeItem(STORAGE_KEY)
}

/**
 * 生成唯一ID
 */
function generateId(): string {
  return `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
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
 * 从周报内容提取指标
 */
export function extractMetricsFromContent(content: string): WeeklyReport['metrics'] {
  const metrics: WeeklyReport['metrics'] = {}

  // 统计任务数量
  const taskMatches = content.match(/^- /g)
  if (taskMatches) {
    metrics.taskCount = taskMatches.length
  }

  // 尝试提取完成率
  const rateMatch = content.match(/完成率[：:]\s*(\d+)%/)
  if (rateMatch) {
    metrics.completionRate = parseInt(rateMatch[1], 10)
  }

  // 统计风险数量
  const riskSectionMatch = content.match(/## 风险预警[\s\S]*?(?=##|$)/)
  if (riskSectionMatch) {
    const riskMatches = riskSectionMatch[0].match(/^- /g)
    if (riskMatches) {
      metrics.riskCount = riskMatches.length
    }
  }

  return metrics
}
