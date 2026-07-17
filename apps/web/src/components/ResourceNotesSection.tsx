import { useCallback, useEffect, useState } from 'react'
import {
  ApiError,
  type CreateResourceNoteInput,
  type ResourceNote,
  type ResourceNoteStatus,
  type ResourceNotesApi,
  type UpdateResourceNoteInput,
} from '../api/resourceNotes'
import { isResourceNotesMockActive } from '../api/createResourceNotesApi'
import {
  ResourceNoteFormDialog,
  type ResourceNoteFormMode,
} from './ResourceNoteFormDialog'

type FilterValue = 'ALL' | ResourceNoteStatus

type Props = {
  api: ResourceNotesApi
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString()
}

function toErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message
  }
  if (err instanceof Error) {
    return err.message
  }
  return '未知错误'
}

export function ResourceNotesSection({ api }: Props) {
  const [notes, setNotes] = useState<ResourceNote[]>([])
  const [filter, setFilter] = useState<FilterValue>('ALL')
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [opError, setOpError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<ResourceNoteFormMode>('create')
  const [editing, setEditing] = useState<ResourceNote | null>(null)

  const loadNotes = useCallback(
    async (activeFilter: FilterValue, signal?: { cancelled: boolean }) => {
      setListLoading(true)
      setListError(null)
      try {
        const status = activeFilter === 'ALL' ? undefined : activeFilter
        const data = await api.list(status)
        if (!signal?.cancelled) {
          setNotes(data)
        }
      } catch (err) {
        if (!signal?.cancelled) {
          setNotes([])
          setListError(toErrorMessage(err))
        }
      } finally {
        if (!signal?.cancelled) {
          setListLoading(false)
        }
      }
    },
    [api],
  )

  useEffect(() => {
    const signal = { cancelled: false }
    void loadNotes(filter, signal)
    return () => {
      signal.cancelled = true
    }
  }, [filter, loadNotes])

  function openCreate() {
    setFormMode('create')
    setEditing(null)
    setOpError(null)
    setFormOpen(true)
  }

  function openEdit(note: ResourceNote) {
    setFormMode('edit')
    setEditing(note)
    setOpError(null)
    setFormOpen(true)
  }

  function closeForm() {
    if (submitting) {
      return
    }
    setFormOpen(false)
    setOpError(null)
  }

  async function handleCreate(input: CreateResourceNoteInput) {
    setSubmitting(true)
    setOpError(null)
    try {
      await api.create(input)
      setFormOpen(false)
      await loadNotes(filter)
    } catch (err) {
      setOpError(toErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleEdit(id: number, input: UpdateResourceNoteInput) {
    setSubmitting(true)
    setOpError(null)
    try {
      await api.update(id, input)
      setFormOpen(false)
      await loadNotes(filter)
    } catch (err) {
      setOpError(toErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(note: ResourceNote) {
    const ok = window.confirm(`确定删除「${note.title}」？此操作不可撤销。`)
    if (!ok) {
      return
    }
    setSubmitting(true)
    setListError(null)
    try {
      await api.remove(note.id)
      await loadNotes(filter)
    } catch (err) {
      setListError(toErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const mockActive = isResourceNotesMockActive()

  return (
    <section className="rn-section">
      <div className="rn-header">
        <h2>资源笔记</h2>
        <div className="rn-header-actions">
          {mockActive && (
            <span className="rn-badge" title="仅 DEV + VITE_RESOURCE_NOTES_MOCK=true">
              Mock
            </span>
          )}
          <button
            type="button"
            className="rn-btn-primary"
            onClick={openCreate}
            disabled={submitting}
          >
            新建
          </button>
        </div>
      </div>

      <div className="rn-toolbar">
        <label htmlFor="rn-filter">状态筛选</label>
        <select
          id="rn-filter"
          value={filter}
          disabled={listLoading || submitting}
          onChange={(e) => setFilter(e.target.value as FilterValue)}
        >
          <option value="ALL">全部</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
        <button
          type="button"
          onClick={() => void loadNotes(filter)}
          disabled={listLoading || submitting}
        >
          刷新
        </button>
      </div>

      {listLoading && <p className="rn-muted">加载中…</p>}
      {!listLoading && listError && <p className="rn-error">加载失败：{listError}</p>}
      {!listLoading && !listError && notes.length === 0 && (
        <p className="rn-muted">暂无笔记。可新建或切换筛选。</p>
      )}

      {!listLoading && !listError && notes.length > 0 && (
        <div className="rn-table-wrap">
          <table className="rn-table">
            <thead>
              <tr>
                <th scope="col">标题</th>
                <th scope="col">状态</th>
                <th scope="col">更新时间</th>
                <th scope="col">操作</th>
              </tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note.id}>
                  <td>
                    <div className="rn-title">{note.title}</div>
                    {note.content ? (
                      <div className="rn-content-preview">{note.content}</div>
                    ) : null}
                  </td>
                  <td>
                    <span className={`rn-status rn-status-${note.status.toLowerCase()}`}>
                      {note.status}
                    </span>
                  </td>
                  <td>{formatUpdatedAt(note.updatedAt)}</td>
                  <td className="rn-row-actions">
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      disabled={submitting}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className="rn-btn-danger"
                      onClick={() => void handleDelete(note)}
                      disabled={submitting}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ResourceNoteFormDialog
        open={formOpen}
        mode={formMode}
        initial={editing}
        submitting={submitting}
        error={opError}
        onClose={closeForm}
        onSubmitCreate={handleCreate}
        onSubmitEdit={handleEdit}
      />
    </section>
  )
}
