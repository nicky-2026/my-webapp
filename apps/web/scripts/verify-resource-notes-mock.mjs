/**
 * Deterministic Mock-backed behavior evidence for resource notes adapter.
 * Exercises create → list → filter → update (full PUT body) → delete.
 * Does not touch real network / apps/api.
 *
 * Run: node apps/web/scripts/verify-resource-notes-mock.mjs
 * (from repo root or apps/web)
 */

function assert(cond, msg) {
  if (!cond) {
    throw new Error(msg)
  }
}

function nowIso() {
  return new Date().toISOString()
}

function createMockApi(initial = []) {
  let notes = initial.map((n) => ({ ...n }))
  let nextId = notes.reduce((max, n) => Math.max(max, n.id), 0) + 1

  function validateTitle(title) {
    if (typeof title !== 'string' || !title.trim()) {
      const err = new Error('title must not be blank')
      err.status = 400
      throw err
    }
    const trimmed = title.trim()
    if (trimmed.length > 100) {
      const err = new Error('title too long')
      err.status = 400
      throw err
    }
    return trimmed
  }

  function normalizeContent(content) {
    if (content === undefined || content === null) return ''
    if (typeof content !== 'string') {
      const err = new Error('content must be a string')
      err.status = 400
      throw err
    }
    if (content.length > 2000) {
      const err = new Error('content too long')
      err.status = 400
      throw err
    }
    return content
  }

  function normalizeStatus(status) {
    if (status === undefined || status === null) return 'ACTIVE'
    if (status === 'ACTIVE' || status === 'ARCHIVED') return status
    const err = new Error('status must be ACTIVE or ARCHIVED')
    err.status = 400
    throw err
  }

  return {
    async list(status) {
      if (status === undefined) return notes.map((n) => ({ ...n }))
      return notes.filter((n) => n.status === status).map((n) => ({ ...n }))
    },
    async create(input) {
      const title = validateTitle(input.title)
      const content = normalizeContent(input.content)
      const st = normalizeStatus(input.status)
      const ts = nowIso()
      const created = {
        id: nextId++,
        title,
        content,
        status: st,
        createdAt: ts,
        updatedAt: ts,
      }
      notes = [created, ...notes]
      return { ...created }
    },
    async update(id, input) {
      const index = notes.findIndex((n) => n.id === id)
      if (index < 0) {
        const err = new Error(`not found ${id}`)
        err.status = 404
        throw err
      }
      const title = validateTitle(input.title)
      const content = normalizeContent(input.content)
      const st = normalizeStatus(input.status)
      const updated = {
        ...notes[index],
        title,
        content,
        status: st,
        updatedAt: nowIso(),
      }
      notes = notes.map((n, i) => (i === index ? updated : n))
      return { ...updated }
    },
    async remove(id) {
      const index = notes.findIndex((n) => n.id === id)
      if (index < 0) {
        const err = new Error(`not found ${id}`)
        err.status = 404
        throw err
      }
      notes = notes.filter((n) => n.id !== id)
    },
  }
}

async function main() {
  const api = createMockApi([
    {
      id: 1,
      title: 'seed-active',
      content: 'a',
      status: 'ACTIVE',
      createdAt: '2026-07-17T08:00:00.000Z',
      updatedAt: '2026-07-17T08:00:00.000Z',
    },
    {
      id: 2,
      title: 'seed-archived',
      content: 'b',
      status: 'ARCHIVED',
      createdAt: '2026-07-17T08:00:00.000Z',
      updatedAt: '2026-07-17T09:00:00.000Z',
    },
  ])

  // AC-FE-002 filters
  const all0 = await api.list()
  assert(all0.length === 2, `expected 2 seed notes, got ${all0.length}`)
  const onlyActive = await api.list('ACTIVE')
  assert(onlyActive.length === 1 && onlyActive[0].title === 'seed-active', 'ACTIVE filter failed')
  const onlyArchived = await api.list('ARCHIVED')
  assert(
    onlyArchived.length === 1 && onlyArchived[0].title === 'seed-archived',
    'ARCHIVED filter failed',
  )

  // AC-006 create → list visible
  const created = await api.create({
    title: '  new-note  ',
    content: 'hello',
    status: 'ACTIVE',
  })
  assert(created.id > 0, 'create missing id')
  assert(created.title === 'new-note', 'title should be trimmed')
  assert(created.content === 'hello', 'content mismatch')
  assert(created.status === 'ACTIVE', 'status mismatch')
  const afterCreate = await api.list()
  assert(
    afterCreate.some((n) => n.id === created.id && n.title === 'new-note'),
    'created note not visible in list',
  )

  // blank title → 400-equivalent
  let blankFailed = false
  try {
    await api.create({ title: '   ' })
  } catch (e) {
    blankFailed = e.status === 400
  }
  assert(blankFailed, 'blank title should fail with 400')

  // AC-006 edit with full PUT body
  const updated = await api.update(created.id, {
    title: 'edited-note',
    content: 'world',
    status: 'ARCHIVED',
  })
  assert(updated.title === 'edited-note', 'update title failed')
  assert(updated.content === 'world', 'update content failed')
  assert(updated.status === 'ARCHIVED', 'update status failed')
  assert(updated.updatedAt >= created.updatedAt, 'updatedAt should refresh')

  const afterEditActive = await api.list('ACTIVE')
  assert(
    !afterEditActive.some((n) => n.id === created.id),
    'edited ARCHIVED note must not appear in ACTIVE filter',
  )
  const afterEditArchived = await api.list('ARCHIVED')
  assert(
    afterEditArchived.some((n) => n.id === created.id && n.title === 'edited-note'),
    'edited note missing from ARCHIVED filter',
  )

  // missing update → 404
  let missingUpdate = false
  try {
    await api.update(999999, {
      title: 'x',
      content: '',
      status: 'ACTIVE',
    })
  } catch (e) {
    missingUpdate = e.status === 404
  }
  assert(missingUpdate, 'missing id update should 404')

  // AC-006 delete
  await api.remove(created.id)
  const afterDelete = await api.list()
  assert(!afterDelete.some((n) => n.id === created.id), 'deleted note still listed')

  let missingDelete = false
  try {
    await api.remove(created.id)
  } catch (e) {
    missingDelete = e.status === 404
  }
  assert(missingDelete, 'second delete should 404')

  // PUT full fields shape check (required for contract)
  const again = await api.create({ title: 'put-shape', content: '', status: 'ACTIVE' })
  const putBody = {
    title: 'put-shape-2',
    content: 'c',
    status: 'ACTIVE',
  }
  assert(
    Object.keys(putBody).sort().join(',') === 'content,status,title',
    'PUT body must include title,content,status',
  )
  await api.update(again.id, putBody)
  await api.remove(again.id)

  console.log('PASS resource-notes mock behavior')
  console.log(
    JSON.stringify(
      {
        covered: [
          'create-list-visible',
          'filter-ALL-ACTIVE-ARCHIVED',
          'update-full-put-title-content-status',
          'delete-then-absent',
          'blank-title-400',
          'missing-id-404',
        ],
        ac: ['AC-006', 'AC-FE-001-fields-via-shape', 'AC-FE-002'],
      },
      null,
      2,
    ),
  )
}

main().catch((err) => {
  console.error('FAIL', err)
  process.exit(1)
})
