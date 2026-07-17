export type ResourceNoteStatus = 'ACTIVE' | 'ARCHIVED'

export type ResourceNote = {
  id: number
  title: string
  content: string
  status: ResourceNoteStatus
  createdAt: string
  updatedAt: string
}

export type CreateResourceNoteInput = {
  title: string
  content?: string
  status?: ResourceNoteStatus
}

/** PUT 全量 body：三字段始终必填，避免漏 status 被后端置为 ACTIVE */
export type UpdateResourceNoteInput = {
  title: string
  content: string
  status: ResourceNoteStatus
}

export type ResourceNotesApi = {
  list: (status?: ResourceNoteStatus) => Promise<ResourceNote[]>
  getById: (id: number) => Promise<ResourceNote>
  create: (input: CreateResourceNoteInput) => Promise<ResourceNote>
  update: (id: number, input: UpdateResourceNoteInput) => Promise<ResourceNote>
  remove: (id: number) => Promise<void>
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const BASE = '/api/resource-notes'

async function parseError(response: Response): Promise<ApiError> {
  let message = `HTTP ${response.status}`
  try {
    const body: unknown = await response.json()
    if (
      body &&
      typeof body === 'object' &&
      'message' in body &&
      typeof (body as { message: unknown }).message === 'string' &&
      (body as { message: string }).message.trim()
    ) {
      message = (body as { message: string }).message
    }
  } catch {
    // non-JSON body: keep HTTP status fallback
  }
  return new ApiError(response.status, message)
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw await parseError(response)
  }
  return (await response.json()) as T
}

export const realResourceNotesApi: ResourceNotesApi = {
  async list(status) {
    const url =
      status === undefined
        ? BASE
        : `${BASE}?status=${encodeURIComponent(status)}`
    const response = await fetch(url)
    return readJson<ResourceNote[]>(response)
  },

  async getById(id) {
    const response = await fetch(`${BASE}/${id}`)
    return readJson<ResourceNote>(response)
  },

  async create(input) {
    const response = await fetch(BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    return readJson<ResourceNote>(response)
  },

  async update(id, input) {
    const response = await fetch(`${BASE}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: input.title,
        content: input.content,
        status: input.status,
      }),
    })
    return readJson<ResourceNote>(response)
  },

  async remove(id) {
    const response = await fetch(`${BASE}/${id}`, { method: 'DELETE' })
    if (response.status === 204) {
      return
    }
    if (!response.ok) {
      throw await parseError(response)
    }
  },
}
