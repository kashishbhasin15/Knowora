import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react'

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom'

import {
  Menu,
  Plus,
  Search,
  Pencil,
  Trash2,
  Paperclip,
  Send,
  LogOut,
  User as UserIcon,
  X,
  FileText,
  RotateCw,
  Check,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { chatService } from '../services/api/chatService'
import { documentService } from '../services/api/documentService'
import { questionService } from '../services/api/questionService'
import { ApiError } from '../services/api/apiClient'

import AnswerCard from '../components/AnswerCard'
import GlassBackdrop from '../components/GlassBackdrop'

import type {
  Conversation,
  Message,
  Document,
} from '../types'

import './Chat.css'

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const ALLOWED_FILE_TYPES = ['.pdf', '.docx', '.txt']

const MAX_FILE_SIZE = 20 * 1024 * 1024

const QA_STATUS_MESSAGES: Record<string, string> = {
  qa_model_not_configured:
    'The question answering service is not configured.',

  qa_service_unavailable:
    'The AI service is temporarily unavailable.',

  qa_service_timeout:
    'The AI service took too long to respond.',

  qa_service_error:
    'The AI service returned an error.',

  qa_prediction_failed:
    'Unable to process your question.',

  unsupported_model_answer:
    'The answer could not be supported by your document.',

  document_not_found:
    'The selected document is unavailable or not processed.',

  no_documents_available:
    'Please upload a readable document or paste text.',

  invalid_question_or_context:
    'Question or context is missing.',

  question_processing_failed:
    'Unable to process your question.',
}

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function getErrorMessage(
  error: unknown,
  fallback: string
) {
  return error instanceof Error
    ? error.message
    : fallback
}

function groupConversations(
  conversations: Conversation[]
) {
  const now = new Date()

  now.setHours(0, 0, 0, 0)

  const groups: Record<string, Conversation[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Older: [],
  }

  conversations.forEach(conversation => {
    const date = new Date(conversation.updatedAt)

    if (Number.isNaN(date.getTime())) {
      groups.Older.push(conversation)
      return
    }

    date.setHours(0, 0, 0, 0)

    const days = Math.floor(
      (now.getTime() - date.getTime()) / 86400000
    )

    const category =
      days <= 0
        ? 'Today'
        : days === 1
          ? 'Yesterday'
          : days <= 7
            ? 'Previous 7 days'
            : 'Older'

    groups[category].push(conversation)
  })

  return Object.entries(groups).filter(
    ([, items]) => items.length > 0
  )
}

function isAllowedFile(file: File) {
  const extension = file.name
    .slice(file.name.lastIndexOf('.'))
    .toLowerCase()

  return ALLOWED_FILE_TYPES.includes(extension)
}

// --------------------------------------------------
// CHAT PAGE
// --------------------------------------------------

export default function Chat() {
  const { conversationId } = useParams()

  const navigate = useNavigate()

  const { user, logout } = useAuth()

  // ------------------------------------------------
  // STATE
  // ------------------------------------------------

  const [convs, setConvs] =
    useState<Conversation[]>([])

  const [searchQuery, setSearchQuery] =
    useState('')

  const [open, setOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.innerWidth > 800
  )

  const [histErr, setHistErr] = useState('')

  const [msgs, setMsgs] =
    useState<Message[]>([])

  const [loadingMsgs, setLoadingMsgs] =
    useState(false)

  const [text, setText] = useState('')

  const [ctx, setCtx] = useState('')

  const [docs, setDocs] =
    useState<Document[]>([])

  const [sel, setSel] =
    useState<string | null>(null)

  const [ctxOpen, setCtxOpen] =
    useState(false)

  const [pct, setPct] =
    useState<number | null>(null)

  const [busy, setBusy] =
    useState(false)

  const [err, setErr] =
    useState<ApiError | null>(null)

  const [online, setOnline] = useState(
    () =>
      typeof navigator !== 'undefined' &&
      navigator.onLine
  )

  // ------------------------------------------------
  // REFS
  // ------------------------------------------------

  const abort =
    useRef<AbortController | null>(null)

  const end =
    useRef<HTMLDivElement>(null)

  const lastQ = useRef('')

  const mounted = useRef(false)

  const activeConversation =
    useRef<string | null>(conversationId || null)

  // ------------------------------------------------
  // COMPONENT LIFECYCLE
  // ------------------------------------------------

  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false

      abort.current?.abort()

      abort.current = null
    }
  }, [])

  // ------------------------------------------------
  // LOAD CONVERSATION HISTORY
  // ------------------------------------------------

  const refresh = useCallback(
    async (query = '') => {
      try {
        const conversations =
          await chatService.list(query)

        if (!mounted.current) return

        setConvs(conversations)

        setHistErr('')
      } catch (error) {
        if (!mounted.current) return

        setHistErr(
          getErrorMessage(
            error,
            'Unable to load conversation history.'
          )
        )
      }
    },
    []
  )

  useEffect(() => {
    let active = true

    const controller = new AbortController()

    const timer = window.setTimeout(async () => {
      try {
        const conversations =
          await chatService.list(
            searchQuery,
            controller.signal
          )

        if (!active || !mounted.current) return

        setConvs(conversations)

        setHistErr('')
      } catch (error) {
        if (
          !active ||
          !mounted.current ||
          controller.signal.aborted
        ) {
          return
        }

        setHistErr(
          getErrorMessage(
            error,
            'Unable to load history.'
          )
        )
      }
    }, 250)

    return () => {
      active = false

      controller.abort()

      window.clearTimeout(timer)
    }
  }, [searchQuery])

  // ------------------------------------------------
  // LOAD DOCUMENTS
  // ------------------------------------------------

  useEffect(() => {
    let active = true

    const loadDocuments = async () => {
      try {
        const documents =
          await documentService.list()

        if (active && mounted.current) {
          setDocs(documents)
        }
      } catch (error) {
        if (active && mounted.current) {
          console.error(
            'Document loading failed:',
            error
          )
        }
      }
    }

    void loadDocuments()

    return () => {
      active = false
    }
  }, [])

  // ------------------------------------------------
  // ONLINE / OFFLINE STATUS
  // ------------------------------------------------

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true)
    }

    const handleOffline = () => {
      setOnline(false)
    }

    window.addEventListener(
      'online',
      handleOnline
    )

    window.addEventListener(
      'offline',
      handleOffline
    )

    return () => {
      window.removeEventListener(
        'online',
        handleOnline
      )

      window.removeEventListener(
        'offline',
        handleOffline
      )
    }
  }, [])

  // ------------------------------------------------
  // LOAD SELECTED CONVERSATION
  // ------------------------------------------------

  useEffect(() => {
    let active = true

    abort.current?.abort()

    abort.current = null

    activeConversation.current =
      conversationId || null

    setBusy(false)

    setErr(null)

    lastQ.current = ''

    if (!conversationId) {
      setMsgs([])

      setLoadingMsgs(false)

      return () => {
        active = false
      }
    }

    setMsgs([])

    setLoadingMsgs(true)

    const loadMessages = async () => {
      try {
        const messages =
          await chatService.messages(
            conversationId
          )

        if (!active || !mounted.current) return

        setMsgs(
          [...messages].sort(
            (a, b) =>
              new Date(a.createdAt).getTime() -
              new Date(b.createdAt).getTime()
          )
        )
      } catch (error) {
        if (!active || !mounted.current) return

        setErr(
          error instanceof ApiError
            ? error
            : new ApiError(
                getErrorMessage(
                  error,
                  'Unable to load messages.'
                )
              )
        )
      } finally {
        if (active && mounted.current) {
          setLoadingMsgs(false)
        }
      }
    }

    void loadMessages()

    return () => {
      active = false

      abort.current?.abort()
    }
  }, [conversationId])

  // ------------------------------------------------
  // AUTO SCROLL
  // ------------------------------------------------

  useEffect(() => {
    end.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    })
  }, [msgs, busy])

  // ------------------------------------------------
  // ASK QUESTION
  // ------------------------------------------------

  const ask = async (
    question: string,
    retry = false
  ) => {
    question = question.trim()

    // Validate question.

    if (!question) {
      setErr(
        new ApiError(
          'Type a question first.'
        )
      )

      return
    }

    if (question.length > 2000) {
      setErr(
        new ApiError(
          'Question must not exceed 2,000 characters.'
        )
      )

      return
    }

    // Prevent simultaneous requests.

    if (
      busy ||
      abort.current ||
      loadingMsgs
    ) {
      return
    }

    // Validate context.

    if (!ctx.trim() && !sel) {
      setCtxOpen(true)

      setErr(
        new ApiError(
          'Add context first: upload a document or paste your text.'
        )
      )

      return
    }

    // Check internet connection.

    if (!online) {
      setErr(
        new ApiError(
          'You are offline. Reconnect to continue.'
        )
      )

      return
    }

    // Close knowledge sources immediately.

    setCtxOpen(false)

    setErr(null)

    setBusy(true)

    lastQ.current = question

    const controller =
      new AbortController()

    abort.current = controller

    let newConversationId: string | null = null

    try {
      let id =
        conversationId ||
        activeConversation.current

      // Create conversation when necessary.

      if (!id) {
        const conversation =
          await chatService.create(
            question.slice(0, 60)
          )

        if (
          !mounted.current ||
          controller.signal.aborted
        ) {
          return
        }

        id = conversation.id

        newConversationId =
          conversation.id

        activeConversation.current =
          conversation.id
      } else if (!conversationId) {
        newConversationId = id
      }

      if (
        !mounted.current ||
        controller.signal.aborted
      ) {
        return
      }

      // Avoid duplicating the user message
      // when retrying a failed request.

      const previousMessage =
        msgs[msgs.length - 1]

      const alreadySaved =
        retry &&
        previousMessage?.role === 'user' &&
        previousMessage.content === question &&
        previousMessage.conversationId === id

      if (!alreadySaved) {
        const userMessage =
          await chatService.saveMessage(id, {
            role: 'user',
            content: question,
          })

        if (
          !mounted.current ||
          controller.signal.aborted
        ) {
          return
        }

        setMsgs(current => [
          ...current,
          userMessage,
        ])
      }

      setText('')

      // --------------------------------------------
      // AUTOMATIC HYBRID QA REQUEST
      // --------------------------------------------
      //
      // The Express backend handles:
      //
      // 1. Primary trained NeMo BERT model.
      // 2. Automatic answer enhancement.
      // 3. Automatic fallback when required.
      // 4. Document-grounded answer validation.
      //
      // No user selection or additional checkbox.
      // No Gemini API key in the frontend.
      // --------------------------------------------

      const result =
        await questionService.ask(
          {
            question,

            context:
              sel ? undefined : ctx,

            documentId:
              sel || undefined,

            conversationId: id,
          },
          controller.signal
        )

      if (
        !mounted.current ||
        controller.signal.aborted
      ) {
        return
      }

      // --------------------------------------------
      // VALIDATE RESPONSE
      // --------------------------------------------

      const hasAnswer =
        result.answered === true &&
        typeof result.answer === 'string' &&
        result.answer.trim().length > 0

      const isNoAnswer =
        result.status === 'no_answer_found'

      // Genuine service errors should display
      // an error message instead of an answer.

      if (!hasAnswer && !isNoAnswer) {
        throw new ApiError(
          QA_STATUS_MESSAGES[
            String(result.status)
          ] ||
            'Unable to answer your question. Please try again.'
        )
      }

      // --------------------------------------------
      // PREPARE ASSISTANT RESPONSE
      // --------------------------------------------

      const assistantContent =
        hasAnswer && result.answer
          ? result.answer.trim()
          : 'No answer found in the supplied context.'

      // --------------------------------------------
      // SAVE ASSISTANT MESSAGE
      // --------------------------------------------

      const assistantMessage =
        await chatService.saveMessage(id, {
          role: 'assistant',

          content: assistantContent,

          result,
        })

      if (
        !mounted.current ||
        controller.signal.aborted
      ) {
        return
      }

      // Display final response.

      setMsgs(current => [
        ...current,
        {
          ...assistantMessage,

          result:
            assistantMessage.result ??
            result,
        },
      ])

      // Clear retry reference after success.

      lastQ.current = ''

      // Refresh conversation history.

      void refresh(searchQuery)

      // Navigate only after the first question
      // and assistant answer have been saved.

      if (newConversationId) {
        navigate(
          `/chat/${newConversationId}`,
          {
            replace: true,
          }
        )
      }
    } catch (error) {
      if (!mounted.current) return

      if (controller.signal.aborted) {
        return
      }

      if (
        error instanceof ApiError &&
        error.kind === 'cancelled'
      ) {
        return
      }

      setErr(
        error instanceof ApiError
          ? error
          : new ApiError(
              getErrorMessage(
                error,
                'Unable to process your question.'
              )
            )
      )

      void refresh(searchQuery)
    } finally {
      if (
        mounted.current &&
        abort.current === controller
      ) {
        abort.current = null

        setBusy(false)
      }
    }
  }

  // ------------------------------------------------
  // DOCUMENT UPLOAD
  // ------------------------------------------------

  const upload = async (file: File) => {
    if (busy || pct !== null) return

    setErr(null)

    if (!isAllowedFile(file)) {
      setErr(
        new ApiError(
          'Only PDF, DOCX and TXT files are supported.'
        )
      )

      return
    }

    if (file.size === 0) {
      setErr(
        new ApiError(
          'The selected file is empty.'
        )
      )

      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setErr(
        new ApiError(
          'File size must not exceed 20 MB.'
        )
      )

      return
    }

    setPct(0)

    try {
      const document =
        await documentService.upload(
          file,
          progress => {
            if (mounted.current) {
              setPct(progress)
            }
          }
        )

      if (!mounted.current) return

      setDocs(current => [
        document,
        ...current.filter(
          item => item.id !== document.id
        ),
      ])

      setSel(document.id)

      setCtx('')

      setCtxOpen(true)
    } catch (error) {
      if (mounted.current) {
        setErr(
          error instanceof ApiError
            ? error
            : new ApiError(
                getErrorMessage(
                  error,
                  'Document upload failed.'
                )
              )
        )
      }
    } finally {
      if (mounted.current) {
        setPct(null)
      }
    }
  }

  // ------------------------------------------------
  // DRAG AND DROP
  // ------------------------------------------------

  const drop = (
    event: DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault()

    if (busy || pct !== null) return

    const file =
      event.dataTransfer.files[0]

    if (file) {
      void upload(file)
    }
  }

  // ------------------------------------------------
  // REMOVE DOCUMENT
  // ------------------------------------------------

  const removeDoc = async (
    document: Document
  ) => {
    if (busy) return

    try {
      await documentService.remove(
        document.id
      )

      if (!mounted.current) return

      setDocs(current =>
        current.filter(
          item => item.id !== document.id
        )
      )

      setSel(current =>
        current === document.id
          ? null
          : current
      )
    } catch (error) {
      if (!mounted.current) return

      setErr(
        error instanceof ApiError
          ? error
          : new ApiError(
              getErrorMessage(
                error,
                'Unable to remove document.'
              )
            )
      )
    }
  }

  // ------------------------------------------------
  // RENAME CONVERSATION
  // ------------------------------------------------

  const rename = async (
    conversation: Conversation
  ) => {
    const title = window
      .prompt(
        'Rename conversation',
        conversation.title
      )
      ?.trim()

    if (
      !title ||
      title === conversation.title
    ) {
      return
    }

    try {
      await chatService.rename(
        conversation.id,
        title
      )

      await refresh(searchQuery)
    } catch (error) {
      if (!mounted.current) return

      setHistErr(
        getErrorMessage(
          error,
          'Unable to rename conversation.'
        )
      )
    }
  }

  // ------------------------------------------------
  // DELETE CONVERSATION
  // ------------------------------------------------

  const del = async (
    conversation: Conversation
  ) => {
    if (
      !window.confirm(
        `Delete "${conversation.title}"?`
      )
    ) {
      return
    }

    try {
      await chatService.remove(
        conversation.id
      )

      if (!mounted.current) return

      if (
        conversation.id === conversationId ||
        conversation.id === activeConversation.current
      ) {
        abort.current?.abort()

        abort.current = null

        activeConversation.current = null

        lastQ.current = ''

        setBusy(false)

        setMsgs([])

        setText('')

        setErr(null)

        navigate('/chat')
      }

      await refresh(searchQuery)
    } catch (error) {
      if (!mounted.current) return

      setHistErr(
        getErrorMessage(
          error,
          'Unable to delete conversation.'
        )
      )
    }
  }

  // ------------------------------------------------
  // NEW CONVERSATION
  // ------------------------------------------------

  const newConversation = () => {
    abort.current?.abort()

    abort.current = null

    activeConversation.current = null

    lastQ.current = ''

    setBusy(false)

    setLoadingMsgs(false)

    setMsgs([])

    setText('')

    setCtx('')

    setSel(null)

    setCtxOpen(false)

    setErr(null)

    setPct(null)

    navigate('/chat')

    if (window.innerWidth < 800) {
      setOpen(false)
    }
  }

  // ------------------------------------------------
  // LOGOUT
  // ------------------------------------------------

  const handleLogout = async () => {
    abort.current?.abort()

    abort.current = null

    setBusy(false)

    try {
      await logout()

      navigate('/login')
    } catch (error) {
      console.error(
        'Logout failed:',
        error
      )

      if (!mounted.current) return

      setErr(
        new ApiError(
          'Unable to log out. Please try again.'
        )
      )
    }
  }

  // ------------------------------------------------
  // GROUP HISTORY
  // ------------------------------------------------

  const groups = useMemo(
    () => groupConversations(convs),
    [convs]
  )

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="chat chat-redesign">

      <GlassBackdrop />

      {/* SIDEBAR */}

      <aside
        className={`glass side ${
          open ? 'open' : ''
        }`}
      >

        <div className="side-in">

          <div className="row between chat-brand">

            <Link
              to="/"
              className="brand"
            >
              KNOWORA
            </Link>

            <button
              className="icon"
              onClick={() => setOpen(false)}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>

          </div>

          <button
            className="btn primary row center"
            onClick={newConversation}
          >
            <Plus size={18} />

            New conversation
          </button>

          {/* SEARCH */}

          <label className="search">

            <Search size={16} />

            <input
              className="field"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={event =>
                setSearchQuery(
                  event.target.value
                )
              }
            />

          </label>

          {/* HISTORY */}

          <nav className="hist">

            {histErr && (
              <p className="err small">

                {histErr}

                <button
                  className="link"
                  onClick={() =>
                    void refresh(searchQuery)
                  }
                >
                  Retry
                </button>

              </p>
            )}

            {!histErr && !convs.length && (
              <p className="mute small">

                {searchQuery
                  ? 'No conversations found.'
                  : 'Your conversations will appear here.'}

              </p>
            )}

            {groups.map(([label, list]) => (

              <div
                key={label}
                className="history-group"
              >

                <small className="mute">
                  {label}
                </small>

                {list.map(conversation => (

                  <div
                    key={conversation.id}
                    className={`hist-row ${
                      conversation.id === conversationId
                        ? 'on'
                        : ''
                    }`}
                  >

                    <Link
                      to={`/chat/${conversation.id}`}
                      onClick={() => {
                        if (
                          window.innerWidth < 800
                        ) {
                          setOpen(false)
                        }
                      }}
                    >
                      {conversation.title}
                    </Link>

                    <button
                      className="icon"
                      onClick={() =>
                        void rename(conversation)
                      }
                      aria-label="Rename conversation"
                    >
                      <Pencil size={13} />
                    </button>

                    <button
                      className="icon"
                      onClick={() =>
                        void del(conversation)
                      }
                      aria-label="Delete conversation"
                    >
                      <Trash2 size={13} />
                    </button>

                  </div>

                ))}

              </div>

            ))}

          </nav>

          {/* USER PROFILE */}

          <div className="side-foot">

            <div className="avatar">
              {user?.fullName?.[0]?.toUpperCase() ||
                'U'}
            </div>

            <span className="grow trunc">
              {user?.fullName || 'User'}
            </span>

            <Link
              className="icon"
              to="/profile"
              aria-label="Profile"
            >
              <UserIcon size={18} />
            </Link>

            <button
              className="icon"
              onClick={() =>
                void handleLogout()
              }
              aria-label="Log out"
            >
              <LogOut size={18} />
            </button>

          </div>

        </div>

      </aside>

      {/* MAIN WORKSPACE */}

      <main className="chat-main redesign-main">

        {/* TOPBAR */}

        <header className="redesign-topbar">

          {!open && (
            <button
              className="icon glass sq"
              onClick={() => setOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
          )}

          <div className="workspace-brand">

            <span className="brand-mark">
              <FileText size={17} />
            </span>

            <span>

              KNOWORA

              <small>
                INTELLIGENT RESEARCH SPACE
              </small>

            </span>

          </div>

          <div className="connection-status">

            <span
              className={
                online
                  ? 'status-dot'
                  : 'status-dot offline'
              }
            />

            {online
              ? 'Connected'
              : 'Offline'}

          </div>

        </header>

        {/* CONVERSATION CONTENT */}

        <div className="redesign-content">

          {!msgs.length &&
          !loadingMsgs &&
          !busy ? (

            <section className="welcome-redesign">

              <div className="welcome-eyebrow">

                <span className="eyebrow-line" />

                YOUR PERSONAL KNOWLEDGE SPACE

                <span className="eyebrow-line" />

              </div>

              {/* ANIMATED ICON */}

              <div className="welcome-icon">

                <div className="welcome-icon-ring">

                  <FileText
                    size={36}
                    strokeWidth={1.3}
                  />

                </div>

                <span className="orbit orbit-one" />

                <span className="orbit orbit-two" />

              </div>

              {/* HEADING */}

              <h1>

                Every document.

                <br />

                <span>
                  One intelligent conversation.
                </span>

              </h1>

              <p className="welcome-description">

                Explore your knowledge without
                searching endlessly.

                Upload your documents, ask naturally
                and discover answers grounded in
                your own material.

              </p>

              {/* ACTIONS */}

              <div className="welcome-actions">

                <button
                  className="upload-primary"
                  onClick={() =>
                    setCtxOpen(true)
                  }
                >

                  <Paperclip size={19} />

                  Add your documents

                  <span>+</span>

                </button>

                <button
                  className="paste-secondary"
                  onClick={() => {
                    setCtxOpen(true)

                    setSel(null)
                  }}
                >

                  Paste your text

                </button>

              </div>

              {/* SUGGESTIONS */}

              <div className="suggestion-heading">

                <span>
                  EXPLORE WHAT YOU CAN ASK
                </span>

                <span className="suggestion-line" />

              </div>

              <div className="suggestion-grid">

                {[
                  {
                    icon: <Search size={19} />,

                    title:
                      'Find key information',

                    description:
                      'Locate important details across your documents.',

                    question:
                      'What are the most important points in my document?',
                  },

                  {
                    icon: <FileText size={19} />,

                    title:
                      'Understand documents',

                    description:
                      'Get clear explanations of complex material.',

                    question:
                      'Explain the main concepts in my document.',
                  },

                  {
                    icon: <Check size={19} />,

                    title:
                      'Verify information',

                    description:
                      'Find supporting passages and evidence.',

                    question:
                      'Show me the evidence supporting the main conclusion.',
                  },
                ].map(item => (

                  <button
                    className="suggestion-card"
                    key={item.title}
                    onClick={() => {
                      setText(item.question)

                      setCtxOpen(true)
                    }}
                  >

                    <span className="suggestion-icon">
                      {item.icon}
                    </span>

                    <strong>
                      {item.title}
                    </strong>

                    <span>
                      {item.description}
                    </span>

                    <span className="suggestion-arrow">
                      ↗
                    </span>

                  </button>

                ))}

              </div>

              {/* FORMATS */}

              <div className="supported-formats">

                <span>
                  BUILT FOR YOUR KNOWLEDGE
                </span>

                <div>

                  <span>PDF</span>

                  <span>DOCX</span>

                  <span>TXT</span>

                  <span>Research papers</span>

                  <span>Notes</span>

                </div>

              </div>

            </section>

          ) : (

            /* EXISTING CONVERSATION */

            <section className="conversation-redesign">

              {loadingMsgs && (
                <p className="mute center">

                  Loading conversation...

                </p>
              )}

              {msgs.map(message => (

                <div
                  key={message.id}
                  className={`redesign-message ${
                    message.role === 'user'
                      ? 'message-user'
                      : 'message-ai'
                  }`}
                >

                  {message.role === 'user' ? (

                    <>

                      <div className="message-avatar user-avatar">

                        {user?.fullName?.[0]?.toUpperCase() ||
                          'U'}

                      </div>

                      <div className="message-body">

                        <small>
                          You
                        </small>

                        <div className="message-bubble">

                          {message.content}

                        </div>

                      </div>

                    </>

                  ) : (

                    <>

                      <div className="message-avatar ai-avatar">

                        <FileText size={19} />

                      </div>

                      <div className="message-body">

                        <small>
                          KNOWORA
                        </small>

                        {message.result ? (

                          <AnswerCard
                            r={message.result}
                          />

                        ) : (

                          <div className="message-bubble">

                            {message.content}

                          </div>

                        )}

                      </div>

                    </>

                  )}

                </div>

              ))}

              {/* PROCESSING ANIMATION */}

              {busy && (

                <div className="ai-thinking">

                  <span />

                  <span />

                  <span />

                  <small>

                    Exploring your knowledge...

                  </small>

                </div>

              )}

              <div ref={end} />

            </section>

          )}

        </div>

        {/* CONTEXT PANEL */}

        {ctxOpen && (

          <div
            className="redesign-context glass"
            onDrop={drop}
            onDragOver={event =>
              event.preventDefault()
            }
          >

            <div className="row between">

              <div>

                <strong>
                  Knowledge sources
                </strong>

                <p className="mute small">

                  Choose a document or paste
                  your content.

                </p>

              </div>

              <button
                className="icon"
                onClick={() =>
                  setCtxOpen(false)
                }
                aria-label="Close context panel"
              >

                <X size={18} />

              </button>

            </div>

            {/* DOCUMENT LIST */}

            <div className="docs">

              {!docs.length &&
                pct === null && (

                <p className="mute small">

                  No documents yet. Upload a PDF,
                  DOCX or TXT file, or drag one
                  into this panel.

                </p>

              )}

              {docs.map(document => (

                <div
                  key={document.id}
                  className={`doc ${
                    sel === document.id
                      ? 'on'
                      : ''
                  }`}
                >

                  <button
                    className="doc-pick"
                    disabled={busy}
                    onClick={() => {
                      setSel(
                        sel === document.id
                          ? null
                          : document.id
                      )

                      setCtx('')
                    }}
                  >

                    <FileText size={17} />

                    <span className="trunc">

                      {document.name}

                    </span>

                    {sel === document.id && (

                      <Check size={15} />

                    )}

                  </button>

                  <button
                    className="icon"
                    disabled={busy}
                    onClick={() =>
                      void removeDoc(document)
                    }
                    aria-label={`Remove ${document.name}`}
                  >

                    <X size={14} />

                  </button>

                </div>

              ))}

            </div>

            {/* UPLOAD */}

            <label className="upload-drop">

              <Paperclip size={19} />

              <span>

                Upload PDF, DOCX or TXT

              </span>

              <input
                type="file"
                hidden
                disabled={
                  busy ||
                  pct !== null
                }
                accept=".pdf,.docx,.txt"
                onChange={event => {
                  const file =
                    event.target.files?.[0]

                  if (file) {
                    void upload(file)
                  }

                  event.target.value = ''
                }}
              />

            </label>

            {pct !== null && (

              <p className="small">

                Uploading: {pct}%

              </p>

            )}

            {/* PASTED TEXT */}

            <textarea
              className="field context-input"
              placeholder="Or paste your document text here..."
              value={ctx}
              disabled={
                !!sel ||
                busy
              }
              onChange={event =>
                setCtx(event.target.value)
              }
            />

            {ctx && (

              <button
                className="link small"
                disabled={busy}
                onClick={() =>
                  setCtx('')
                }
              >

                Clear pasted text

              </button>

            )}

          </div>

        )}

        {/* FIXED BOTTOM COMPOSER */}

        <footer className="redesign-composer-area">

          {/* ERROR MESSAGE */}

          {err && (

            <div
              className="glass errbox"
              role="alert"
            >

              <span>
                {err.message}
              </span>

              {lastQ.current &&
                !busy &&
                online && (

                <button
                  className="link"
                  onClick={() =>
                    void ask(
                      lastQ.current,
                      true
                    )
                  }
                >

                  <RotateCw size={14} />

                  Retry

                </button>

              )}

            </div>

          )}

          {/* INPUT FORM */}

          <form
            className="redesign-composer"
            onSubmit={event => {
              event.preventDefault()

              void ask(text)
            }}
          >

            <button
              type="button"
              className="composer-attach"
              onClick={() =>
                setCtxOpen(value => !value)
              }
              disabled={busy}
              title="Add documents"
              aria-label="Add documents"
            >

              <Paperclip size={21} />

            </button>

            <input
              value={text}
              onChange={event =>
                setText(event.target.value)
              }
              placeholder="Ask anything about your documents..."
              disabled={
                busy ||
                loadingMsgs
              }
              maxLength={2000}
            />

            <div className="composer-right">

              <span>

                {sel
                  ? '1 source selected'
                  : ctx.trim()
                    ? 'Text context added'
                    : 'Add a source to begin'}

              </span>

              <button
                className="composer-send"
                type="submit"
                disabled={
                  busy ||
                  loadingMsgs ||
                  pct !== null ||
                  !online ||
                  !text.trim() ||
                  (!ctx.trim() && !sel)
                }
                aria-label="Send question"
              >

                <Send size={19} />

              </button>

            </div>

          </form>

          <p className="composer-disclaimer">

            KNOWORA answers using your provided
            context. Questions and relevant document
            content may be processed by third-party
            AI services, including Google Gemini.
            Avoid sharing sensitive information.
            Always verify important information
            against its source.

          </p>

        </footer>

      </main>

    </div>
  )
}