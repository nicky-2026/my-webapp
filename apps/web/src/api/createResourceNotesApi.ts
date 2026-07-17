import { mockResourceNotesApi } from './resourceNotesMock'
import { realResourceNotesApi, type ResourceNotesApi } from './resourceNotes'

/**
 * 默认真实 API（相对 /api/resource-notes*，经 Vite proxy）。
 * Mock 仅在 DEV 且 VITE_RESOURCE_NOTES_MOCK==='true' 时启用；生产强制 real。
 */
export function createResourceNotesApi(): ResourceNotesApi {
  const mockFlag = import.meta.env.VITE_RESOURCE_NOTES_MOCK === 'true'
  const useMock = import.meta.env.DEV === true && mockFlag

  if (useMock) {
    return mockResourceNotesApi
  }
  return realResourceNotesApi
}

export function isResourceNotesMockActive(): boolean {
  return import.meta.env.DEV === true && import.meta.env.VITE_RESOURCE_NOTES_MOCK === 'true'
}
