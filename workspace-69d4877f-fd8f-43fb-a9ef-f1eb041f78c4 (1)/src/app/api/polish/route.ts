import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'
import { logPerformance } from '@/lib/monitor'

export async function POST(request: NextRequest) {
  try {
    const { content, action, targetTone, referenceContent } = await request.json()

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: '内容不能为空',
        },
        { status: 400 }
      )
    }

    const zai = await ZAI.create()

    let systemPrompt = ''
    let userPrompt = ''

    // 根据不同的润色动作构建 prompt
    switch (action) {
      case 'switch_tone':
        systemPrompt = buildToneSwitchPrompt(targetTone)
        userPrompt = `请将以下周报调整为${getToneName(targetTone)}风格：\n\n${content}`
        break

      case 'expand':
        systemPrompt = buildExpandPrompt()
        userPrompt = `请扩展以下周报内容，补充更多细节和分析：\n\n${content}`
        break

      case 'simplify':
        systemPrompt = buildSimplifyPrompt()
        userPrompt = `请精简以下周报内容，只保留核心信息：\n\n${content}`
        break

      case 'optimize':
        systemPrompt = buildOptimizePrompt()
        userPrompt = `请优化以下周报的表达，使其更加流畅专业：\n\n${content}`
        break

      case 'learn_from_reference':
        if (!referenceContent) {
          return NextResponse.json(
            {
              success: false,
              error: '参考内容不能为空',
            },
            { status: 400 }
          )
        }
        systemPrompt = buildLearnFromReferencePrompt()
        userPrompt = `参考以下优秀周报的写作风格和结构，重新改写我的周报：\n\n【参考周报】\n${referenceContent}\n\n【我的周报】\n${content}`
        break

      default:
        return NextResponse.json(
          {
            success: false,
            error: '不支持的操作',
          },
          { status: 400 }
        )
    }

    // 调用 LLM
    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'assistant',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
      thinking: { type: 'disabled' },
    })

    const polishedContent = completion.choices[0]?.message?.content

    if (!polishedContent || polishedContent.trim().length === 0) {
      throw new Error('AI返回的内容为空')
    }

    return NextResponse.json({
      success: true,
      content: polishedContent.trim(),
    })
  } catch (error) {
    console.error('Polish error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '润色失败',
      },
      { status: 500 }
    )
  }
}

function buildToneSwitchPrompt(targetTone: string): string {
  let toneDesc = ''

  switch (targetTone) {
    case 'professional':
      toneDesc = '严谨专业\n- 使用正式的职场语言\n- 数据驱动，强调量化成果\n- 适合正式场合汇报\n'
      break
    case 'internet':
      toneDesc = '互联网黑话\n- 适当使用行业术语和流行词汇\n- 生动有趣，但保持专业性\n- 适合团队内部同步\n'
      break
    case 'minimal':
      toneDesc = '极简主义\n- 简洁明了，直击要点\n- 避免冗余描述\n- 快速传达关键信息\n'
      break
    default:
      toneDesc = '专业规范\n'
  }

  return `你是一位专业的周报编辑，擅长调整周报的语气风格。

**目标风格：** ${getToneName(targetTone)}

**风格要求：**
${toneDesc}

**处理原则：**
1. 保持原有的核心内容和结构
2. 调整语气和表达方式
3. 保持 Markdown 格式
4. 确保信息完整准确`
}

function buildExpandPrompt(): string {
  return `你是一位资深的产品经理，擅长撰写详细周报。

**任务目标：** 扩展周报内容，使其更加充实和有价值

**扩展方向：**
1. 补充背景信息和上下文
2. 增加数据分析和洞察
3. 详细说明工作过程和方法
4. 补充经验和教训
5. 提出更具体的建议和计划

**注意事项：**
- 保持原有结构（本周进展、下周计划、风险预警、思考建议）
- 保持 Markdown 格式
- 确保扩展内容真实可信，不编造具体数据
- 扩展后的内容应该更加详实和有价值`
}

function buildSimplifyPrompt(): string {
  return `你是一位专业的内容编辑，擅长提炼核心信息。

**任务目标：** 精简周报内容，只保留核心信息

**精简原则：**
1. 保留所有关键数据和成果
2. 删除冗余描述和客套话
3. 合并重复的内容
4. 每条信息用最简洁的语言表达
5. 确保逻辑清晰，层次分明

**注意事项：**
- 保持原有结构
- 保持 Markdown 格式
- 确保精简后仍然信息完整
- 不要丢失任何重要的数据或结论`
}

function buildOptimizePrompt(): string {
  return `你是一位专业的内容编辑，擅长优化文档表达。

**任务目标：** 优化周报的表达，使其更加流畅和专业

**优化方向：**
1. 改善语句流畅度
2. 使用更准确的词汇
3. 增强逻辑性和条理性
4. 提升专业度
5. 使表达更加简洁有力

**注意事项：**
- 保持原有内容和结构
- 保持 Markdown 格式
- 确保优化后更加易读和专业
- 不改变核心含义`
}

function buildLearnFromReferencePrompt(): string {
  return `你是一位学习能力强、擅长模仿写作风格的周报编辑。

**任务目标：** 学习参考周报的写作风格，按照相同风格改写目标周报

**学习要点：**
1. 分析参考周报的结构安排
2. 学习参考周报的语言风格
3. 模仿参考周报的表达习惯
4. 借鉴参考周报的优秀之处
5. 保持目标周报的核心内容

**处理原则：**
- 深入理解参考周报的风格特点
- 将目标周报改写成类似的风格
- 保持 Markdown 格式
- 确保改写后内容真实准确
- 不要过度改写导致信息失真`
}

function getToneName(tone: string): string {
  const names: Record<string, string> = {
    professional: '严谨专业',
    internet: '互联网黑话',
    minimal: '极简主义',
  }
  return names[tone] || tone
}
