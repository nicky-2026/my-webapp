import {
  ApiError,
  type CreateResourceNoteInput,
  type ResourceNote,
  type ResourceNoteStatus,
  type ResourceNotesApi,
  type UpdateResourceNoteInput,
} from './resourceNotes'

const TITLE_MAX = 100
const CONTENT_MAX = 2000

function nowIso(): string {
  return new Date().toISOString()
}

function seedNotes(): ResourceNote[] {
  const t0 = '2026-07-17T08:00:00.000Z'
  const t1 = '2026-07-17T09:30:00.000Z'
  return [
    {
      id: 1,
      title: '示例笔记（ACTIVE）',
      content: '这是一条用于本地 Mock 的演示内容。',
      status: 'ACTIVE',
      createdAt: t0,
      updatedAt: t0,
    },
    {
      id: 2,
      title: '归档笔记（ARCHIVED）',
      content: '已归档的示例。',
      status: 'ARCHIVED',
      createdAt: t0,
      updatedAt: t1,
    },
  ]
}

function validateTitle(title: unknown): string {
  if (typeof title !== 'string' || !title.trim()) {
    throw new ApiError(400, 'title must not be blank')
  }
  const trimmed = title.trim()
  if (trimmed.length > TITLE_MAX) {
    throw new ApiError(400, `title must be at most ${TITLE_MAX} characters`)
  }
  return trimmed
}

function normalizeContent(content: unknown): string {
  if (content === undefined || content === null) {
    return ''
  }
  if (typeof content !== 'string') {
    throw new ApiError(400, 'content must be a string')
  }
  if (content.length > CONTENT_MAX) {
    throw new ApiError(400, `content must be at most ${CONTENT_MAX} characters`)
  }
  return content
}

function normalizeStatus(status: unknown, defaultActive: boolean): ResourceNoteStatus {
  if (status === undefined || status === null) {
    return defaultActive ? 'ACTIVE' : 'ACTIVE'
  }
  if (status === 'ACTIVE' || status === 'ARCHIVED') {
    return status
  }
  throw new ApiError(400, 'status must be ACTIVE or ARCHIVED')
}

/**
 * 内存 mock：契约对齐的 CRUD（仅由 factory 在 DEV + flag 下注入）。
 * 不拦截 /api/health。
 */
export function createMockResourceNotesApi(
  initial: ResourceNote[] = seedNotes(),
): ResourceNotesApi {
  let notes = initial.map((n) => ({ ...n }))
  let nextId = notes.reduce((max, n) => Math.max(max, n.id), 0) + 1

  return {
    async list(status) {
      if (status === undefined) {
        return notes.map((n) => ({ ...n }))
      }
      if (status !== 'ACTIVE' && status !== 'ARCHIVED') {
        throw new ApiError(400, 'status must be ACTIVE or ARCHIVED')
      }
      return notes.filter((n) => n.status === status).map((n) => ({ ...n }))
    },

    async getById(id) {
      const found = notes.find((n) => n.id === id)
      if (!found) {
        throw new ApiError(404, `Resource note ${id} not found`)
      }
      return { ...found }
    },

    async create(input: CreateResourceNoteInput) {
      const title = validateTitle(input.title)
      const content = normalizeContent(input.content)
      const status = normalizeStatus(input.status, true)
      const ts = nowIso()
      const created: ResourceNote = {
        id: nextId++,
        title,
        content,
        status,
        createdAt: ts,
        updatedAt: ts,
      }
      notes = [created, ...notes]
      return { ...created }
    },

    async update(id: number, input: UpdateResourceNoteInput) {
      const index = notes.findIndex((n) => n.id === id)
      if (index < 0) {
        throw new ApiError(404, `Resource note ${id} not found`)
      }
      const title = validateTitle(input.title)
      const content = normalizeContent(input.content)
      // 镜像后端：省略 status → ACTIVE；本 adapter 的 Update 类型要求必填，仍防御性归一化
      const status = normalizeStatus(input.status, true)
      const existing = notes[index]
      const updated: ResourceNote = {
        ...existing,
        title,
        content,
        status,
        updatedAt: nowIso(),
      }
      notes = notes.map((n, i) => (i === index ? updated : n))
      return { ...updated }
    },

    async remove(id: number) {
      const index = notes.findIndex((n) => n.id === id)
      if (index < 0) {
        throw new ApiError(404, `Resource note ${id} not found`)
      }
      notes = notes.filter((n) => n.id !== id)
    },
  }
}

export const mockResourceNotesApi: ResourceNotesApi = createMockResourceNotesApi()
