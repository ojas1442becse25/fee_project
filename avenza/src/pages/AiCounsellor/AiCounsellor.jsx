import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Bot, Loader2, MessageSquarePlus, Trash2, Send, RefreshCw, Sparkles,
  LogIn, AlertCircle, Compass, Eraser, ArrowRight,
} from 'lucide-react';
import { aiApi } from '../../services/api';
import { fetchCareers } from '../../services/careerService';
import {
  loadAiStatus,
  selectAiStatus,
  selectIsAuthenticated,
  selectLatestResults,
  selectProfile,
  selectSavedCount,
} from '../../store/appSlice';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import Footer from '../../components/home/Footer';
import './AiCounsellor.css';

const SUGGESTED_QUESTIONS = [
  'Which careers align best with my current assessment scores and strengths?',
  'What academic stream and skills should I prioritize for AI Engineer vs Data Scientist?',
  'How can I plan a career switch from Software Engineering into Product Design?',
  'Which Indian entrance exams map to top engineering and management pathways?',
  'How should I structure an 8-month learning roadmap and education budget?',
  'What backup career alternatives share my analytical skills?',
];

function FormattedMessage({ content }) {
  const blocks = String(content ?? '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="ai-msg-formatted">
      {blocks.map((block, blockIdx) => {
        const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
        const bulletLines = lines.filter((line) => /^[-*•]\s+/.test(line));
        if (bulletLines.length === lines.length && bulletLines.length > 0) {
          return (
            <ul key={`list-${blockIdx}`}>
              {bulletLines.map((line, liIdx) => (
                <li key={`li-${liIdx}`}>{line.replace(/^[-*•]\s+/, '')}</li>
              ))}
            </ul>
          );
        }
        return <p key={`p-${blockIdx}`}>{block}</p>;
      })}
    </div>
  );
}

export default function AiCounsellor() {
  useDocumentTitle('AI Career Counsellor | Avenza');
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const profile = useSelector(selectProfile);
  const latestResults = useSelector(selectLatestResults);
  const savedCount = useSelector(selectSavedCount);
  const aiStatus = useSelector(selectAiStatus);

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [careerOptions, setCareerOptions] = useState([]);
  const [selectedCareerSlug, setSelectedCareerSlug] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [lastFailedMessage, setLastFailedMessage] = useState('');
  const [turnNotice, setTurnNotice] = useState('');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const openConversation = useCallback(async (id) => {
    setActiveConvId(id);
    setLoadingThread(true);
    setError('');
    setTurnNotice('');
    try {
      const data = await aiApi.conversation(id);
      setMessages(data?.messages ?? []);
      setSelectedCareerSlug(data?.conversation?.career_slug ?? '');
    } catch (loadError) {
      setError(loadError.message || 'Conversation history could not be loaded.');
    } finally {
      setLoadingThread(false);
    }
  }, []);

  useEffect(() => {
    if (!aiStatus) dispatch(loadAiStatus());
    fetchCareers({ page: 1, limit: 60, sort: 'title' })
      .then((res) => setCareerOptions(res?.items ?? []))
      .catch(() => {});
  }, [aiStatus, dispatch]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;
    aiApi.conversations()
      .then((data) => {
        if (!active) return;
        const items = data?.items ?? [];
        setConversations(items);
        if (items.length > 0) {
          openConversation(items[0].id);
        }
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'AI conversations could not be loaded.');
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => { active = false; };
  }, [isAuthenticated, openConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const contextSummary = useMemo(() => {
    const items = [];
    if (profile?.stream) items.push(`Stream: ${profile.stream}`);
    if (profile?.marks !== undefined && profile?.marks !== null) items.push(`Marks: ${profile.marks}%`);
    if (latestResults?.results?.[0]) {
      const top = latestResults.results[0];
      items.push(`Top Match: ${top.title} (${top.matchScore}%)`);
    }
    if (savedCount > 0) items.push(`${savedCount} saved career${savedCount === 1 ? '' : 's'}`);
    return items;
  }, [profile, latestResults, savedCount]);

  const handleNewConversation = useCallback(async () => {
    if (!isAuthenticated) return;
    setError('');
    setTurnNotice('');
    try {
      const res = await aiApi.createConversation({
        title: 'New Career Consultation',
        careerSlug: selectedCareerSlug || null,
      });
      const conv = res?.conversation;
      if (conv) {
        setConversations((prev) => [{ ...conv, message_count: 0 }, ...prev]);
        setActiveConvId(conv.id);
        setMessages([]);
        inputRef.current?.focus();
      }
    } catch (createError) {
      setError(createError.message || 'Could not start a new conversation.');
    }
  }, [isAuthenticated, selectedCareerSlug]);

  const handleDeleteConversation = useCallback(async (convId) => {
    try {
      await aiApi.deleteConversation(convId);
      setConversations((prev) => {
        const remaining = prev.filter((item) => item.id !== convId);
        if (activeConvId === convId) {
          setMessages([]);
          setActiveConvId(remaining[0]?.id ?? null);
          if (remaining[0]) openConversation(remaining[0].id);
        }
        return remaining;
      });
    } catch (delError) {
      setError(delError.message || 'Could not delete this conversation.');
    }
  }, [activeConvId, openConversation]);

  const submitPrompt = useCallback(async (promptText) => {
    const clean = String(promptText ?? '').trim();
    if (!clean || !isAuthenticated || sending) return;

    setSending(true);
    setError('');
    setLastFailedMessage('');
    setTurnNotice('');

    let targetId = activeConvId;
    try {
      if (!targetId) {
        const created = await aiApi.createConversation({
          title: 'New Career Consultation',
          careerSlug: selectedCareerSlug || null,
        });
        targetId = created?.conversation?.id;
        if (created?.conversation) {
          setConversations((prev) => [{ ...created.conversation, message_count: 0 }, ...prev]);
          setActiveConvId(targetId);
        }
      }
      if (!targetId) throw new Error('Could not initialize conversation thread.');

      const result = await aiApi.sendMessage(targetId, {
        message: clean,
        careerSlug: selectedCareerSlug || null,
      });

      setDraftMessage('');
      setMessages((prev) => [
        ...prev,
        result.userMessage,
        result.assistantMessage,
      ]);
      if (result.notice) setTurnNotice(result.notice);

      const refreshed = await aiApi.conversations().catch(() => null);
      if (refreshed?.items) setConversations(refreshed.items);
      inputRef.current?.focus();
    } catch (sendError) {
      setLastFailedMessage(clean);
      setError(sendError.message || 'Failed to get a response. Please retry.');
    } finally {
      setSending(false);
    }
  }, [activeConvId, isAuthenticated, selectedCareerSlug, sending]);

  const handleSubmit = (event) => {
    event.preventDefault();
    submitPrompt(draftMessage);
  };

  const handleClearActiveView = () => {
    setDraftMessage('');
    setError('');
    setTurnNotice('');
    setLastFailedMessage('');
    handleNewConversation();
  };

  return (
    <div className="ai-page page-backdrop">
      <div className="page-grid-overlay" aria-hidden="true" />

      <div className="container ai-shell">
        <header className="ai-header surface-card">
          <div>
            <span className="section-kicker">AI Career Counsellor</span>
            <h1 className="catalog-title">Ask AVENZA AI</h1>
            <p className="catalog-subtitle">
              Discuss career selection, stream alignment, skill gaps, entrance exams, roadmaps, alternatives, and budgets.
              Responses use your academic profile context while keeping private credentials protected.
            </p>
          </div>
          <div className="ai-status-col">
            <span className={`ai-mode-badge ${aiStatus?.configured ? 'live' : 'fallback'}`}>
              <Sparkles size={12} />
              <span>
                {aiStatus?.configured
                  ? `Gemini Live · ${aiStatus.model}`
                  : `Offline Guidance Mode`}
              </span>
            </span>
            <span className="detail-muted">
              {aiStatus?.configured
                ? 'Live AI guidance ready'
                : 'AI assistant is currently running in offline guidance mode'}
            </span>
          </div>
        </header>

        {!isAuthenticated ? (
          <motion.section
            className="ai-auth-gate surface-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Bot size={32} />
            <h2>Sign in to start persistent AI counselling</h2>
            <p>
              Conversations and personalized profile context are saved privately to your account. You can still use
              Explain My Match, Comparison Summary, and Career Switch guidance without signing in.
            </p>
            <div className="ai-auth-gate-actions">
              <Link to="/login" className="btn btn-primary">
                <LogIn size={16} />
                <span>Sign in or Register</span>
              </Link>
              <Link to="/career-discovery" className="btn btn-secondary">
                <span>Take Assessment First</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </motion.section>
        ) : (
          <div className="ai-workspace">
            <aside className="ai-sidebar surface-card" aria-label="Conversation history">
              <div className="ai-sidebar-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={handleNewConversation}>
                  <MessageSquarePlus size={15} />
                  <span>New conversation</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleClearActiveView}
                  title="Start a fresh thread"
                >
                  <Eraser size={14} />
                  <span>Clear</span>
                </button>
              </div>

              <label className="catalog-field">
                <span>Focus career (optional)</span>
                <select
                  value={selectedCareerSlug}
                  onChange={(event) => setSelectedCareerSlug(event.target.value)}
                >
                  <option value="">General guidance (using my profile)</option>
                  {careerOptions.map((career) => (
                    <option key={career.slug} value={career.slug}>
                      {career.title}
                    </option>
                  ))}
                </select>
              </label>

              {contextSummary.length > 0 && (
                <div className="ai-context-box">
                  <span className="section-subheading">Grounded Profile Context</span>
                  <div className="ai-context-pills">
                    {contextSummary.map((item) => (
                      <span key={item} className="catalog-meta-pill">{item}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="ai-history-head">
                <span>Saved conversations ({conversations.length})</span>
              </div>

              <div className="ai-history-list">
                {loadingList ? (
                  <p className="detail-muted"><Loader2 size={14} className="spinning" /> Loading chats…</p>
                ) : conversations.length === 0 ? (
                  <p className="detail-muted">No conversations yet. Ask a question or pick a suggested topic.</p>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`ai-history-item ${activeConvId === conv.id ? 'active' : ''}`}
                    >
                      <button
                        type="button"
                        className="ai-history-select"
                        onClick={() => openConversation(conv.id)}
                      >
                        <strong>{conv.title}</strong>
                        <span>{conv.message_count ?? 0} messages</span>
                      </button>
                      <button
                        type="button"
                        className="catalog-icon-btn"
                        onClick={() => handleDeleteConversation(conv.id)}
                        aria-label={`Delete ${conv.title}`}
                        title="Delete conversation"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </aside>

            <main className="ai-chat-pane surface-card">
              <div className="ai-chat-prompts" role="group" aria-label="Suggested counselling questions">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="ai-prompt-chip"
                    onClick={() => submitPrompt(q)}
                    disabled={sending}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="ai-messages-scroll" role="log" aria-live="polite">
                {loadingThread ? (
                  <div className="catalog-loading" role="status">
                    <Loader2 size={18} className="spinning" />
                    <span>Loading messages…</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="ai-chat-empty">
                    <Compass size={26} />
                    <strong>Ready to help plan your career pathway</strong>
                    <p>
                      Ask anything about streams, entrance exams, transferable skills, roadmaps, or budgets—or select a
                      suggested question above.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <article
                      key={msg.id}
                      className={`ai-message-bubble ${msg.role === 'user' ? 'user' : 'assistant'}`}
                    >
                      <div className="ai-message-meta">
                        <span>{msg.role === 'user' ? 'You' : 'AVENZA AI'}</span>
                        {msg.role === 'assistant' && (
                          <span className={`ai-mode-badge ${msg.is_fallback ? 'fallback' : 'live'}`}>
                            {msg.is_fallback ? 'Fallback' : (msg.model_used || 'Gemini')}
                          </span>
                        )}
                      </div>
                      <FormattedMessage content={msg.content} />
                    </article>
                  ))
                )}

                {sending && (
                  <div className="ai-message-bubble assistant" role="status">
                    <div className="ai-message-meta">
                      <span>AVENZA AI</span>
                    </div>
                    <p className="ai-typing-line">
                      <Loader2 size={14} className="spinning" />
                      <span>Preparing grounded response…</span>
                    </p>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {turnNotice && (
                <p className="ai-guidance-notice" style={{ margin: '0 1rem' }}>{turnNotice}</p>
              )}

              {error && (
                <div className="ai-chat-error" role="alert">
                  <span><AlertCircle size={14} /> {error}</span>
                  {lastFailedMessage && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => submitPrompt(lastFailedMessage)}
                      disabled={sending}
                    >
                      <RefreshCw size={13} />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}

              <form className="ai-composer" onSubmit={handleSubmit}>
                <textarea
                  ref={inputRef}
                  rows={2}
                  maxLength={2000}
                  value={draftMessage}
                  onChange={(event) => setDraftMessage(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      submitPrompt(draftMessage);
                    }
                  }}
                  placeholder="Ask about streams, exams, roadmaps, career switching, or budgeting… (Enter to send)"
                  aria-label="Ask AI Career Counsellor"
                  disabled={sending}
                />
                <div className="ai-composer-foot">
                  <span className="detail-muted">
                    Advisory guidance only · Does not guarantee salaries or admissions · {draftMessage.length}/2000
                  </span>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={sending || draftMessage.trim().length < 2}
                  >
                    {sending ? <Loader2 size={14} className="spinning" /> : <Send size={14} />}
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </main>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
