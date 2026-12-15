import { useState, type FormEvent, type ReactNode } from 'react'
import { useToday } from '../calendar/useCalendar'
import { SendForm } from '../claude/SendForm'
import { addChat, addProject, addToInbox, dayText, deleteClaudeItem, deleteProject, readSnippet, setInboxDone, updateChat, withoutTitle } from '../claude/repo'
import type { ClaudeChat, ClaudeProject, InboxItem } from '../claude/types'
import { useChats, useInbox, useProjects } from '../claude/useClaude'
import { SketchCard } from '../ui/SketchCard'

/**
 * The Claude hub, kept by hand: claude.ai offers no official way to list someone's projects and chats, so nothing here
 * is fetched (INTEGRATIONS.md). Everything stays in this browser.
 */
export function ClaudeTab() {
  return (
    <>
      <h1 className="mb-2 text-4xl sm:text-5xl">Claude</h1>
      <p className="mb-6 text-pencil">
        Not connected to claude.ai: there's no official way to read your projects and chats yet, so add the ones you want here.
        Everything stays in this browser.
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Inbox />
        <Projects />
      </div>
    </>
  )
}

// ---------- Inbox ----------

function Inbox() {
  const today = useToday()
  const items = useInbox()
  const [pasted, setPasted] = useState('')
  const [failed, setFailed] = useState(false)
  const open = items?.filter((i) => !i.doneAt) ?? []
  const done = items?.filter((i) => i.doneAt) ?? []

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!pasted.trim()) return
    const { title, text, url } = readSnippet(pasted)
    try {
      await addToInbox({ title, text, url })
      setPasted('')
      setFailed(false)
    } catch (error) {
      console.error('Could not add to the inbox', error)
      setFailed(true)
    }
  }

  return (
    <SketchCard title="Inbox">
      <form onSubmit={add} className="mb-4 grid gap-2">
        <label className="field">
          <span>Paste anything to deal with later: a job posting, an idea from a chat, a link</span>
          <textarea rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="The first line becomes its title." />
        </label>
        <button className="btn btn-main justify-self-start">Add to inbox</button>
        {failed && <p role="alert">Couldn't save it. This browser may be blocking storage.</p>}
      </form>
      {items && open.length === 0 && <p className="text-pencil">Nothing waiting.</p>}
      <ul className="grid gap-3">
        {open.map((item) => (
          <InboxRow key={item.id} item={item} today={today} />
        ))}
      </ul>
      <p className="mt-3 text-base text-pencil">Items can also be dragged onto the Calendar or onto today's tasks on the Dashboard.</p>
      {done.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer content-center">Done ({done.length})</summary>
          <ul className="mt-2 grid gap-2">
            {done.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2 is-done">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.title}</span>
                <button className="btn" onClick={() => void setInboxDone(item.id, false)}>
                  Not done
                </button>
                <DeleteButton name={item.title} onDelete={() => deleteClaudeItem(item.id)} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </SketchCard>
  )
}

function InboxRow({ item, today }: { item: InboxItem; today: string }) {
  const [sending, setSending] = useState(false)
  const body = withoutTitle(item.text, item.title)
  return (
    <li className="bg-sticky px-3 py-2">
      <p className="text-lg [overflow-wrap:anywhere]">{item.title}</p>
      {body && <Clamp text={body} />}
      <Link url={item.url} />
      {item.sentTo && (
        <p className="text-sm text-pencil">On the calendar for {dayText(item.sentTo.date, today)}.</p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="btn" onClick={() => setSending((s) => !s)} aria-expanded={sending}>
          Add to calendar
        </button>
        <button className="btn" onClick={() => void setInboxDone(item.id, true)}>
          Done
        </button>
        <DeleteButton name={item.title} onDelete={() => deleteClaudeItem(item.id)} />
      </div>
      {sending && <SendForm id={item.id} onDone={() => setSending(false)} />}
    </li>
  )
}

// ---------- Projects and chats ----------

function Projects() {
  const projects = useProjects()
  const chats = useChats()
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    await addProject(name, url)
    setName('')
    setUrl('')
  }

  const loose = chats?.filter((c) => !c.projectId || !projects?.some((p) => p.id === c.projectId)) ?? []
  return (
    <SketchCard title="Projects and chats">
      <form onSubmit={add} className="mb-4 flex flex-wrap items-end gap-2">
        <label className="field min-w-40 flex-1">
          <span>New project</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Thesis" autoComplete="off" />
        </label>
        <label className="field min-w-40 flex-1">
          <span>Its link (optional)</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://claude.ai/project/…" inputMode="url" />
        </label>
        <button className="btn btn-main">Add project</button>
      </form>
      <div className="grid gap-3">
        {projects?.map((project) => (
          <ProjectBox key={project.id} project={project} projects={projects} chats={chats?.filter((c) => c.projectId === project.id) ?? []} />
        ))}
        <ProjectBox project={null} projects={projects ?? []} chats={loose} />
      </div>
    </SketchCard>
  )
}

function ProjectBox({ project, projects, chats }: { project: ClaudeProject | null; projects: ClaudeProject[]; chats: ClaudeChat[] }) {
  const [adding, setAdding] = useState(false)
  const title = project?.name ?? 'Chats outside a project'
  return (
    <details className="border-t border-ink/20 pt-2" open={!project || undefined}>
      <summary className="min-h-11 cursor-pointer content-center text-xl">
        {title} <span className="text-base text-pencil">({chats.length})</span>
      </summary>
      <div className="mt-2 grid gap-2 pl-2">
        {project && <Link url={project.url} label="Open the project on claude.ai" />}
        {chats.length === 0 && <p className="text-base text-pencil">No chats saved yet.</p>}
        <ul className="grid gap-2">
          {chats.map((chat) => (
            <ChatRow key={chat.id} chat={chat} projects={projects} />
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
            Save a chat
          </button>
          {project && (
            <DeleteButton
              name={project.name}
              label="Delete project"
              warning={chats.length > 0 ? `This also deletes its ${chats.length === 1 ? 'chat' : `${chats.length} chats`}.` : ''}
              onDelete={() => deleteProject(project.id)}
            />
          )}
        </div>
        {adding && <ChatForm projectId={project?.id ?? null} onDone={() => setAdding(false)} />}
      </div>
    </details>
  )
}

function ChatForm({ projectId, onDone }: { projectId: string | null; onDone: () => void }) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [snippet, setSnippet] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!title.trim() && !snippet.trim()) return
    await addChat(projectId, { title, url, snippet })
    onDone()
  }

  return (
    <form onSubmit={save} className="grid gap-2 bg-paper p-2">
      <label className="field">
        <span>Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Leave empty to use the first line below" autoComplete="off" />
      </label>
      <label className="field">
        <span>Link to the chat</span>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://claude.ai/chat/…" inputMode="url" />
      </label>
      <label className="field">
        <span>The part worth keeping (optional)</span>
        <textarea rows={3} value={snippet} onChange={(e) => setSnippet(e.target.value)} />
      </label>
      <div className="flex gap-2">
        <button className="btn btn-main">Save chat</button>
        <button type="button" className="btn" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function ChatRow({ chat, projects }: { chat: ClaudeChat; projects: ClaudeProject[] }) {
  const [sending, setSending] = useState(false)
  return (
    <li className="bg-paper px-3 py-2">
      <p className="text-lg [overflow-wrap:anywhere]">{chat.title}</p>
      {withoutTitle(chat.snippet, chat.title) && <Clamp text={withoutTitle(chat.snippet, chat.title)} />}
      <Link url={chat.url} label="Open the chat" />
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <button className="btn" onClick={() => setSending((s) => !s)} aria-expanded={sending}>
          Add to calendar
        </button>
        <button
          className="btn"
          onClick={() => void addToInbox({ title: chat.title, text: chat.snippet, url: chat.url })}
          title="Copy it to the inbox, to drag onto the calendar"
        >
          Copy to inbox
        </button>
        <label className="field">
          <span className="sr-only">Project</span>
          <select value={chat.projectId ?? ''} onChange={(e) => void updateChat(chat.id, { projectId: e.target.value || null })}>
            <option value="">No project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <DeleteButton name={chat.title} onDelete={() => deleteClaudeItem(chat.id)} />
      </div>
      {sending && <SendForm id={chat.id} onDone={() => setSending(false)} />}
    </li>
  )
}

// ---------- Small parts ----------

/** Long text, folded to a few lines until opened. */
function Clamp({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const long = text.length > 220 || text.split('\n').length > 4
  return (
    <div className="text-base">
      <p className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${long && !open ? 'line-clamp-4' : ''}`}>{text}</p>
      {long && (
        <button className="text-pencil underline" onClick={() => setOpen((o) => !o)}>
          {open ? 'Show less' : 'Show all'}
        </button>
      )}
    </div>
  )
}

/** Only links that passed safeUrl() when saved are stored, so these are always http(s). */
function Link({ url, label = 'Open the link' }: { url: string; label?: string }): ReactNode {
  if (!url) return null
  return (
    <a className="inline-flex min-h-11 items-center gap-1 text-base underline" href={url} target="_blank" rel="noopener noreferrer">
      {label} <span className="text-pencil">({new URL(url).hostname})</span>
    </a>
  )
}

/** Deleting is for good, so it asks once, in place. */
function DeleteButton({ name, onDelete, label = 'Delete', warning = '' }: { name: string; onDelete: () => Promise<unknown>; label?: string; warning?: string }) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return (
      <button className="btn" onClick={() => setAsking(true)} aria-label={`${label} “${name}”`}>
        {label}
      </button>
    )
  return (
    <span className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm delete">
      <span className="text-base">Delete for good? {warning}</span>
      <button className="btn btn-main" onClick={() => void onDelete().catch((error: unknown) => console.error('Could not delete', error))}>
        Yes, delete
      </button>
      <button className="btn" onClick={() => setAsking(false)}>
        Keep
      </button>
    </span>
  )
}
