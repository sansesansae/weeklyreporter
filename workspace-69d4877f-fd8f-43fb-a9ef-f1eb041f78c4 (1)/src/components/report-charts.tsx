'use client'

import { WeeklyReport } from '@/lib/report-history'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'

interface ReportChartsProps {
  reports: WeeklyReport[]
}

export function ReportCharts({ reports }: ReportChartsProps) {
  if (reports.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          暂无数据用于图表展示
        </CardContent>
      </Card>
    )
  }

  // 准备图表数据
  const chartData = reports.slice(-12).map((report, index) => ({
    name: `第${index + 1}周`,
    week: report.weekNumber,
    taskCount: report.metrics?.taskCount || 0,
    completionRate: report.metrics?.completionRate || 0,
    riskCount: report.metrics?.riskCount || 0,
  }))

  const hasData = chartData.some(d => d.taskCount > 0 || d.completionRate > 0 || d.riskCount > 0)

  if (!hasData) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          暂无指标数据，生成周报后将自动提取和展示
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI 概览卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard
          title="任务总数"
          value={reports[reports.length - 1]?.metrics?.taskCount || 0}
          delta={calculateDelta(reports, 'taskCount')}
          unit="个"
        />
        <KPICard
          title="完成率"
          value={reports[reports.length - 1]?.metrics?.completionRate || 0}
          delta={calculateDelta(reports, 'completionRate')}
          unit="%"
          isPercentage
        />
        <KPICard
          title="风险数量"
          value={reports[reports.length - 1]?.metrics?.riskCount || 0}
          delta={calculateDelta(reports, 'riskCount')}
          unit="个"
          reverseDelta
        />
      </div>

      {/* 任务数量趋势 */}
      {chartData.some(d => d.taskCount > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>任务数量趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="taskCount" fill="#0070f3" name="任务数量" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 完成率趋势 */}
      {chartData.some(d => d.completionRate > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>完成率趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="completionRate"
                  stroke="#22c55e"
                  strokeWidth={2}
                  name="完成率(%)"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 风险趋势 */}
      {chartData.some(d => d.riskCount > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>风险数量趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="riskCount" fill="#ef4444" name="风险数量" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

interface KPICardProps {
  title: string
  value: number
  delta: number
  unit: string
  isPercentage?: boolean
  reverseDelta?: boolean
}

function KPICard({ title, value, delta, unit, isPercentage, reverseDelta }: KPICardProps) {
  const isPositive = reverseDelta ? delta < 0 : delta > 0

  return (
    <Card>
      <CardContent className="p-6">
        <div className="text-sm text-muted-foreground mb-2">{title}</div>
        <div className="flex items-baseline gap-2">
          <div className="text-2xl font-bold">
            {isPercentage ? `${value}%` : value}
            <span className="text-sm font-normal text-muted-foreground ml-1">{unit}</span>
          </div>
        </div>
        {delta !== 0 && (
          <div className={`mt-2 text-sm font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
            {isPositive ? '↑' : '↓'}
            {Math.abs(delta)}
            <span className="text-muted-foreground ml-1">较上周</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function calculateDelta(reports: WeeklyReport[], metric: keyof NonNullable<WeeklyReport['metrics']>): number {
  if (reports.length < 2) return 0

  const current = reports[reports.length - 1]?.metrics?.[metric] || 0
  const previous = reports[reports.length - 2]?.metrics?.[metric] || 0

  return current - previous
}
