/**
 * 定时任务管理
 */

export interface ScheduledTask {
  id: string
  type: 'weekly_report'
  dayOfWeek: number // 0-6, 0 = Sunday
  hour: number // 0-23
  minute: number // 0-59
  tone: string
  audience: string
  enabled: boolean
  lastRunAt?: string
}

const STORAGE_KEY = 'weeklyai_scheduled_tasks'

/**
 * 保存定时任务
 */
export function saveScheduledTask(task: Omit<ScheduledTask, 'id'>): ScheduledTask {
  const tasks = getScheduledTasks()

  // 移除同类型的旧任务
  const filtered = tasks.filter(t => t.type !== task.type)

  const newTask: ScheduledTask = {
    ...task,
    id: generateId(),
    lastRunAt: undefined,
  }

  filtered.push(newTask)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))

  return newTask
}

/**
 * 获取所有定时任务
 */
export function getScheduledTasks(): ScheduledTask[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch (error) {
    console.error('读取定时任务失败:', error)
    return []
  }
}

/**
 * 删除定时任务
 */
export function deleteScheduledTask(id: string): void {
  const tasks = getScheduledTasks()
  const filtered = tasks.filter(t => t.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
}

/**
 * 更新定时任务
 */
export function updateScheduledTask(id: string, updates: Partial<ScheduledTask>): ScheduledTask | null {
  const tasks = getScheduledTasks()
  const index = tasks.findIndex(t => t.id === id)

  if (index === -1) return null

  tasks[index] = { ...tasks[index], ...updates }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))

  return tasks[index]
}

/**
 * 检查并执行定时任务
 */
export function checkAndRunScheduledTasks(
  onRun: (task: ScheduledTask) => void
): ScheduledTask[] {
  const now = new Date()
  const currentDay = now.getDay()
  const currentHour = now.getHours()
  const currentMinute = now.getMinutes()

  const tasks = getScheduledTasks()
  const runTasks: ScheduledTask[] = []

  tasks.forEach(task => {
    if (!task.enabled) return

    // 检查是否应该执行
    const shouldRun =
      task.dayOfWeek === currentDay &&
      task.hour === currentHour &&
      task.minute === currentMinute

    if (!shouldRun) return

    // 检查今天是否已经执行过
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const lastRun = task.lastRunAt ? new Date(task.lastRunAt) : null

    if (lastRun && lastRun >= todayStart) return

    // 执行任务
    onRun(task)
    runTasks.push(task)

    // 更新最后执行时间
    updateScheduledTask(task.id, { lastRunAt: now.toISOString() })
  })

  return runTasks
}

/**
 * 获取下次执行时间
 */
export function getNextRunTime(task: ScheduledTask): Date | null {
  if (!task.enabled) return null

  const now = new Date()
  const nextRun = new Date(now)

  // 如果今天已经过了执行时间，安排到下周
  if (
    now.getDay() === task.dayOfWeek &&
    (now.getHours() > task.hour ||
     (now.getHours() === task.hour && now.getMinutes() >= task.minute))
  ) {
    nextRun.setDate(nextRun.getDate() + 7)
  } else {
    // 计算本周或下周的执行时间
    const daysUntilNext = (task.dayOfWeek - now.getDay() + 7) % 7
    nextRun.setDate(nextRun.getDate() + daysUntilNext)
  }

  nextRun.setHours(task.hour)
  nextRun.setMinutes(task.minute)
  nextRun.setSeconds(0)
  nextRun.setMilliseconds(0)

  return nextRun
}

/**
 * 清除所有定时任务
 */
export function clearAllScheduledTasks(): void {
  localStorage.removeItem(STORAGE_KEY)
}

/**
 * 生成唯一ID
 */
function generateId(): string {
  return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * 格式化下次执行时间
 */
export function formatNextRunTime(date: Date | null): string {
  if (!date) return '未启用'

  const now = new Date()
  const diff = date.getTime() - now.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))

  if (days === 0 && hours === 0) return '即将执行'
  if (days === 0) return `今天 ${hours}小时后执行`
  if (days === 1) return '明天执行'

  return `${days}天后执行`
}

/**
 * 获取星期几的中文名称
 */
export function getDayOfWeekName(day: number): string {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return days[day]
}
