import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, CornerDownLeft, Sparkles, X } from 'lucide-react';
import { clearStoredAuth, getStoredAuth } from '../../services/api';
import './AssistantBubble.css';

function statusMessage(status, detail) {
  const messages = {
    401: 'Your session expired or is invalid. Please sign in again.',
    403: 'You do not have access to this action with the selected role.',
    409: 'This action conflicts with the current state. Refresh and try again.',
    410: 'This confirmation expired. Please ask again.',
    422: 'The request is missing or has invalid information. Please clarify and try again.',
    503: 'The assistant model is not configured. Ask an administrator to set LLM_API_KEY and LLM_MODEL.',
  };
  return messages[status] || detail || 'The assistant could not complete the request.';
}

function normalizeResult(data) {
  if (!data || typeof data !== 'object') {
    return { text: 'Unexpected assistant response.', cards: [] };
  }
  if (data.type === 'confirm') {
    return { text: data.text || 'Please confirm this action.', cards: Array.isArray(data.cards) ? data.cards : [] };
  }
  if (data.type === 'done') {
    const text = data.result?.message || data.result?.text || 'Action completed.';
    return { text, cards: [] };
  }
  if (data.type === 'cancelled') {
    return { text: 'Action cancelled.', cards: [] };
  }
  if (data.type === 'error') {
    return { text: data.text || statusMessage(undefined, data.detail), cards: [] };
  }
  return { text: data.text || data.message || 'No response text.', cards: [] };
}

async function postAssistant(path, body) {
  const { token } = getStoredAuth();
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail = typeof data?.detail === 'string' ? data.detail : data?.text;
    const error = new Error(statusMessage(response.status, detail));
    error.status = response.status;
    error.detail = detail;
    throw error;
  }
  return data;
}

function AssistantBubble() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  const auth = useMemo(() => getStoredAuth(), [open, messages.length]);

  function pushMessage(message) {
    setMessages((current) => [...current, message]);
  }

  async function sendMessage(event) {
    event.preventDefault();
    const message = question.trim();
    if (!message || pending) return;

    const { token, role } = getStoredAuth();
    if (!token) {
      pushMessage({ type: 'assistant', tone: 'error', text: statusMessage(401) });
      return;
    }
    if (!role) {
      pushMessage({ type: 'assistant', tone: 'error', text: 'No active role found. Please sign in again.' });
      return;
    }

    pushMessage({ type: 'user', text: message });
    setQuestion('');
    setPending(true);
    try {
      const data = await postAssistant('/assistant/chat', { message, role });
      const result = normalizeResult(data);
      pushMessage({ type: 'assistant', text: result.text, cards: result.cards });
    } catch (error) {
      if (error.status === 401) clearStoredAuth();
      pushMessage({ type: 'assistant', tone: 'error', text: error.message || statusMessage(error.status) });
    } finally {
      setPending(false);
    }
  }

  async function handleCardAction(action, pendingId) {
    if (pending) return;
    const { token } = getStoredAuth();
    if (!token) {
      pushMessage({ type: 'assistant', tone: 'error', text: statusMessage(401) });
      return;
    }
    setPending(true);
    try {
      const data = await postAssistant(`/assistant/${action}`, { pending_id: pendingId });
      const result = normalizeResult(data);
      pushMessage({ type: 'assistant', text: result.text, cards: [] });
      setMessages((current) => current.map((m) => ({
        ...m,
        cards: (m.cards || []).filter((c) => c.pending_id !== pendingId),
      })));
    } catch (error) {
      if (error.status === 401) clearStoredAuth();
      pushMessage({ type: 'assistant', tone: 'error', text: error.message || statusMessage(error.status) });
    } finally {
      setPending(false);
    }
  }

  return <div className="assistant-widget">
    <AnimatePresence>
      {open && <motion.section className="assistant-panel" initial={{ opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: .98 }} transition={{ duration: .18 }} aria-label="Doxa assistant">
        <header className="assistant-header"><span className="assistant-avatar"><Sparkles size={16} /></span><span><b>Doxa assistant</b><small><i /> {auth.role ? `Role: ${auth.role}` : 'Ready to help'}</small></span><button onClick={() => setOpen(false)} aria-label="Close assistant"><X size={16} /></button></header>
        <div className="assistant-messages">
          <div className="assistant-greeting"><span><Bot size={17} /></span><p>Hello! How can I help you with your workspace today?</p></div>
          {messages.map((message, index) => <div key={`${index}-${message.type}`} className={`assistant-message ${message.type} ${message.tone || ''}`}>
            <div>{message.text}</div>
            {(message.cards || []).map((card) => <div className="assistant-card" key={card.pending_id}>
              <div className="assistant-card-summary">{card.summary}</div>
              {card.risk && <div className="assistant-card-risk">Risk: {card.risk}</div>}
              {card.details && <pre className="assistant-card-details">{typeof card.details === 'string' ? card.details : JSON.stringify(card.details, null, 2)}</pre>}
              <div className="assistant-card-actions">
                <button type="button" className="assistant-card-btn confirm" disabled={pending} onClick={() => handleCardAction('confirm', card.pending_id)}>Confirm</button>
                <button type="button" className="assistant-card-btn cancel" disabled={pending} onClick={() => handleCardAction('cancel', card.pending_id)}>Cancel</button>
              </div>
            </div>)}
          </div>)}
        </div>
        <form className="assistant-compose" onSubmit={sendMessage}>
          <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={pending ? 'Waiting for response...' : 'Write a message...'} aria-label="Your message" disabled={pending} />
          <button type="submit" disabled={pending || !question.trim()} aria-label="Send"><CornerDownLeft size={16} /></button>
        </form>
        <div className="assistant-footnote">The assistant never makes decisions for you.</div>
      </motion.section>}
    </AnimatePresence>
    <button className={`assistant-launcher ${open ? 'is-open' : ''}`} onClick={() => setOpen((current) => !current)} aria-label={open ? 'Close assistant' : 'Open assistant'} aria-expanded={open}><span className="assistant-launcher-glow" />{open ? <X size={21} /> : <Bot size={22} />}<i /></button>
  </div>;
}

export default AssistantBubble;
