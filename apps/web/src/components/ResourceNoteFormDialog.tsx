import { useEffect, useId, useState, type FormEvent } from 'react'
import type {
  CreateResourceNoteInput,
  ResourceNote,
  ResourceNoteStatus,
  UpdateResourceNoteInput,
} from '../api/resourceNotes'

export type ResourceNoteFormMode = 'create' | 'edit'

type Props = {
  open: boolean
  mode: ResourceNoteFormMode
  initial?: ResourceNote | null
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmitCreate: (input: CreateResourceNoteInput) => void | Promise<void>
  onSubmitEdit: (id: number, input: UpdateResourceNoteInput) => void | Promise<void>
}

const TITLE_MAX = 100
const CONTENT_MAX = 2000

export function ResourceNoteFormDialog({
  open,
  mode,
  initial,
  submitting,
  error,
  onClose,
  onSubmitCreate,
  onSubmitEdit,
}: Props) {
  const titleId = useId()
  const contentId = useId()
  const statusId = useId()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [status, setStatus] = useState<ResourceNoteStatus>('ACTIVE')
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    setLocalError(null)
    if (mode === 'edit' && initial) {
      setTitle(initial.title)
      setContent(initial.content ?? '')
      setStatus(initial.status)
    } else {
      setTitle('')
      setContent('')
      setStatus('ACTIVE')
    }
  }, [open, mode, initial])

  if (!open) {
    return null
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setLocalError('标题不能为空')
      return
    }
    if (trimmed.length > TITLE_MAX) {
      setLocalError(`标题最多 ${TITLE_MAX} 个字符`)
      return
    }
    if (content.length > CONTENT_MAX) {
      setLocalError(`内容最多 ${CONTENT_MAX} 个字符`)
      return
    }
    setLocalError(null)

    if (mode === 'create') {
      await onSubmitCreate({ title: trimmed, content, status })
      return
    }
    if (!initial) {
      setLocalError('缺少编辑目标')
      return
    }
    // PUT 全量：始终提交 title / content / status
    await onSubmitEdit(initial.id, {
      title: trimmed,
      content,
      status,
    })
  }

  const heading = mode === 'create' ? '新建资源笔记' : '编辑资源笔记'
  const displayError = localError ?? error

  return (
    <div className="rn-dialog-backdrop" role="presentation">
      <div
        className="rn-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rn-dialog-title"
      >
        <h3 id="rn-dialog-title">{heading}</h3>
        <form className="rn-form" onSubmit={(e) => void handleSubmit(e)}>
          <label htmlFor={titleId}>标题</label>
          <input
            id={titleId}
            type="text"
            value={title}
            maxLength={TITLE_MAX}
            disabled={submitting}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />

          <label htmlFor={contentId}>内容</label>
          <textarea
            id={contentId}
            value={content}
            maxLength={CONTENT_MAX}
            rows={5}
            disabled={submitting}
            onChange={(e) => setContent(e.target.value)}
          />

          <label htmlFor={statusId}>状态</label>
          <select
            id={statusId}
            value={status}
            disabled={submitting}
            onChange={(e) => setStatus(e.target.value as ResourceNoteStatus)}
          >
            <option value="ACTIVE">ACTIVE</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>

          {displayError && <p className="rn-error">{displayError}</p>}

          <div className="rn-form-actions">
            <button type="button" onClick={onClose} disabled={submitting}>
              取消
            </button>
            <button type="submit" className="rn-btn-primary" disabled={submitting}>
              {submitting ? '提交中…' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
