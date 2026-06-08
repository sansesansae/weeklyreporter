import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'
import { logPerformance } from '@/lib/monitor'

interface GenerateRequestBody {
  content: string
  tone: string
  audience: string
}

interface GenerateResponse {
  success: boolean
  report?: string
  error?: string
  duration?: string
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()

  try {
    const body: GenerateRequestBody = await request.json()

    if (!body.content || body.content.trim().length === 0) {
      const duration = Date.now() - startTime
      logPerformance('POST', '/api/generate', duration, 400, request.headers.get('user-agent'))
      return NextResponse.json({
        success: false,
        error: '内容不能为空',
      }, { status: 400 })
    }

    logPerformance('POST', '/api/generate', 0, 200, request.headers.get('user-agent'))

    const zai = await ZAI.create()

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'assistant',
          content: buildSystemPrompt(body.tone, body.audience),
        },
        {
          role: 'user',
          content: buildUserPrompt(body.content),
        },
      ],
      thinking: { type: 'disabled' },
    })

    const report = completion.choices[0]?.message?.content

    if (!report || report.trim().length === 0) {
      const duration = Date.now() - startTime
      logPerformance('POST', '/api/generate', duration, 500, request.headers.get('user-agent'))
      throw new Error('AI返回的内容为空')
    }

    const duration = Date.now() - startTime
    logPerformance('POST', '/api/generate', duration, 200, request.headers.get('user-agent'))

    return NextResponse.json({
      success: true,
      report: report.trim(),
      duration: `${duration}ms`,
    } as GenerateResponse)
  } catch (error) {
    console.error('Generate error:', error)
    const duration = Date.now() - startTime
    logPerformance('POST', '/api/generate', duration, 500, request.headers.get('user-agent'))
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '生成失败',
      } as GenerateResponse,
      { status: 500 }
    )
  }
}

function buildSystemPrompt(tone: string, audience: string): string {
  let prompt = '你是一位资深的产品经理，擅长将各种格式的工作记录整理成专业、结构化的周报。\n\n'

  // Excel/JSON 数据理解能力
  prompt += `**核心能力：理解多格式数据**
1. **语义识别：** 自动识别 JSON 中的列名，无论列名是"任务"、"事项"、"Task"、"描述"还是其他变体，都能准确提取任务内容。
2. **智能映射：** 识别进度相关的字段，如"进度"、"状态"、"Status"、"完成度"、"%"等。
3. **时间感知：** 从"截止日期"、"Deadline"、"完成时间"等字段中提取时间信息。
4. **责任方识别：** 从"负责人"、"Owner"、"执行人"、"Assignee"等字段中识别责任方。

**任务归类规则：**
- [本周成果]：已完成（completed/done/✓）、进度100%、状态为"完成"的任务
- [进行中项目]：进行中（in progress）、进度<100%、状态为"进行中"的任务
- [风险与障碍]：有风险、阻塞、延迟、进度偏低的任务

**数据处理策略：**
1. **去冗余：** 剔除琐碎的行政事务（如会议记录、日常打卡），合并同类项
2. **价值提取：** 重点突出业务价值、关键成果和可交付物
3. **信息补全：** 根据上下文合理推断缺失信息，标注不确定的内容

`

  // 语气风格
  prompt += `\n**语气风格：**`
  switch (tone) {
    case 'professional':
      prompt += '严谨专业\n- 使用正式的职场语言\n- 数据驱动，强调量化成果\n- 适合正式场合汇报\n'
      break
    case 'internet':
      prompt += '互联网黑话\n- 适当使用行业术语和流行词汇\n- 生动有趣，但保持专业性\n- 适合团队内部同步\n'
      break
    case 'minimal':
      prompt += '极简主义\n- 简洁明了，直击要点\n- 避免冗余描述\n- 快速传达关键信息\n'
      break
    default:
      prompt += '专业规范\n'
  }

  // 目标读者
  prompt += `\n**目标读者：`
  switch (audience) {
    case 'manager':
      prompt += '汇报给老板\n- 强调业务成果和价值\n- 突出 KPI 完成情况、关键成果和资源需求\n- 用数据和结果说话\n'
      break
    case 'team':
      prompt += '同步给同事\n- 详细说明工作进展\n- 分享经验和方法\n- 指出协作要点和依赖\n- 便于团队知识共享\n'
      break
    case 'self':
      prompt += '自我复盘\n- 深度思考工作得失\n- 总结经验教训\n- 提出改进建议\n- 规划个人成长\n'
      break
    default:
      prompt += '职场汇报\n'
  }

  // 周报结构要求
  prompt += `

**输出格式要求：**

## 本周进展
- 列出本周完成的主要工作和关键成果
- 每项工作使用项目符号，单行独立呈现
- 突出量化指标：完成率、用户数、性能提升等
- 优先级：高价值项目在前

## 下周计划
- 列出下周的重点工作安排
- 明确优先级（P0/P1/P2）和时间节点
- 标注依赖关系和关键路径
- 说明预期成果

## 风险预警
- 识别当前的技术风险、资源风险、进度风险
- 说明风险等级（高/中/低）和影响范围
- 提出具体的应对措施
- 注明需要的支持或资源

## 思考与建议
- 总结本周的工作经验和关键洞察
- 提出流程优化或技术改进建议
- 分享行业观察或竞品分析
- 规划长期发展方向

**格式规范：**
1. 使用 Markdown 格式
2. 标题使用 ## 标记
3. 列表项使用 - 标记
4. 引用块使用 > 标记（用于重要提醒）
5. 数据和数字要精确，避免模糊表述
6. 保持结构清晰，层次分明
7. 内容必须基于提供的数据，不要编造事实
8. 如果某些部分信息不足，可以合理推断或简略说明

**注意事项：**
- 如果用户提供的是 Excel 的 JSON 数据，请理解其结构和语义
- 列名可能多种多样，要灵活识别
- 状态字段可能有各种表达方式，要智能理解
- 保持输出的一致性和专业性
`

  return prompt
}

function buildUserPrompt(content: string): string {
  return `以下是我的工作记录和任务信息：

${content}

请基于以上信息，按照要求的结构和风格生成周报。如果信息不够完整，可以根据常见的工作场景合理补充，但不要编造具体数据。`
}