import { api } from "../api";
import React, { useState, useEffect, useRef } from "react";
import {
  Send,
  Bot,
  User,
  Plus,
  Trash2,
  AlertTriangle,
  Stethoscope,
  FileText,
} from "lucide-react";

export default function ChatbotTab({
  sessionId,
  setSessionId,
  onHospitals,
  apiKey,
  contextItem,
  contextType,
  onClearContext,
}) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionsList, setSessionsList] = useState([]);
  const [reading, setReading] = useState(true);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    const list = messagesEndRef.current?.parentElement;
    if (list) list.scrollTop = list.scrollHeight;
  };

  // Load chat history
  const loadChatHistory = async (sId, signal) => {
    setReading(true);
    setMessages([]);
    try {
      const res = await api(`/api/chat/history/${encodeURIComponent(sId)}`, {
        signal,
      });
      if (res.ok) {
        const data = await res.json();
        if (signal?.aborted) return;
        if (data.length === 0) {
          // Add welcoming greeting
          setMessages([
            {
              id: 0,
              sender: "assistant",
              content:
                "What would you like to understand about your symptoms or a report?",
              created_at: new Date().toISOString(),
              suggested_questions: [
                "What causes sudden sharp headaches?",
                "Explain fasting blood glucose ranges",
                "When is a fever considered a medical emergency?",
              ],
            },
          ]);
        } else {
          setMessages(data);
        }
      }
    } catch (e) {
      if (!signal?.aborted) setError(e.message);
    } finally {
      if (!signal?.aborted) setReading(false);
    }
  };

  // Load session list
  const loadSessions = async () => {
    try {
      const res = await api("/api/chat/sessions");
      if (res.ok) {
        const data = await res.json();
        setSessionsList(data);
      }
    } catch (e) {
      console.error("Error loading sessions:", e);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    loadChatHistory(sessionId, controller.signal);
    loadSessions();
    return () => controller.abort();
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (textToSend) => {
    const msg = textToSend || inputMessage;
    if (!msg.trim() || loading || reading) return;

    const userMsgObj = {
      id: Date.now(),
      session_id: sessionId,
      sender: "user",
      content: msg.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsgObj]);
    if (!textToSend) setInputMessage("");
    setError("");
    setLoading(true);

    const payload = {
      session_id: sessionId,
      message: msg.trim(),
      context_assessment_id:
        contextType === "assessment" ? contextItem?.id : null,
      context_report_id: contextType === "report" ? contextItem?.id : null,
    };

    try {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers["X-Gemini-Api-Key"] = apiKey;

      const res = await api("/api/chat/message", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const aiMsg = await res.json();
      setMessages((prev) => [...prev, aiMsg]);
      loadSessions();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m !== userMsgObj));
      setInputMessage((draft) => draft || msg);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createNewSession = () => {
    const newId = crypto.randomUUID();
    onClearContext();
    setInputMessage("");
    setSessionId(newId);
  };

  const handleClearHistory = async () => {
    if (!confirm("Are you sure you want to clear this conversation?")) return;
    setReading(true);
    setError("");
    try {
      await api(`/api/chat/history/${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
      createNewSession();
    } catch (e) {
      setReading(false);
      setError(e.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-[calc(100dvh-8rem)] min-h-[510px] xl:h-dvh flex flex-col">
      <div className="flex items-center justify-between mb-4 gap-2">
        <h1>Chat</h1>
        <div className="flex items-center gap-2">
          <button
            disabled={reading || loading}
            onClick={createNewSession}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 hover:text-brand-600 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          <button
            disabled={reading || loading}
            onClick={handleClearHistory}
            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            title="Clear Chat History"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-rose-600 p-2">
          {error}
        </p>
      )}
      {sessionsList.length > 0 && (
        <select
          aria-label="Conversation"
          className="mb-2 rounded-lg p-2 dark:bg-slate-800 text-sm w-full"
          value={sessionId}
          disabled={reading || loading}
          onChange={(e) => {
            setSessionId(e.target.value);
            setInputMessage("");
            onClearContext();
          }}
        >
          {!sessionsList.some((s) => s.session_id === sessionId) && (
            <option value={sessionId}>New conversation</option>
          )}
          {sessionsList.map((s) => (
            <option key={s.session_id} value={s.session_id}>
              {s.last_message} ({s.message_count})
            </option>
          ))}
        </select>
      )}

      {/* Active Context Notification if linked */}
      {contextItem && (
        <div className="mb-3 px-4 py-2 bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 rounded-xl flex items-center justify-between text-xs text-brand-800 dark:text-brand-300 flex-shrink-0">
          <div className="flex items-center gap-2">
            {contextType === "report" ? (
              <FileText className="w-4 h-4" />
            ) : (
              <Stethoscope className="w-4 h-4" />
            )}
            <span>
              <strong>Attached record:</strong>{" "}
              {contextItem.title ||
                `Assessment for ${contextItem.patient_name || "Patient"}`}
            </span>
          </div>
          <button
            onClick={onClearContext}
            className="text-[11px] underline text-brand-600 hover:text-brand-800 dark:text-brand-400"
          >
            Detach Context
          </button>
        </div>
      )}

      {/* Main Chat Body */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col overflow-hidden">
        {/* Messages Scroll Area */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
          {messages.map((msg, idx) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={idx}
                className={`flex gap-3 max-w-3xl ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-sm ${
                    isUser ? "bg-brand-600" : "bg-brand-700"
                  }`}
                >
                  {isUser ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>

                {/* Message Bubble */}
                <div
                  className={`space-y-2 min-w-0 max-w-xl ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm ${
                      isUser
                        ? "bg-brand-600 text-white rounded-tr-none"
                        : msg.is_emergency
                          ? "bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 rounded-tl-none"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none border border-slate-200/60 dark:border-slate-700/60"
                    }`}
                  >
                    {msg.is_emergency && (
                      <div className="flex items-center gap-1.5 font-bold text-rose-600 dark:text-rose-400 mb-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Possible emergency</span>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap font-sans">
                      {msg.content}
                      {msg.is_emergency && (
                        <button
                          className="action block mt-3"
                          onClick={onHospitals}
                        >
                          Find nearby hospitals
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Suggested follow-up questions */}
                  {!isUser && msg.suggested_questions?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.suggested_questions.map((q, qIdx) => (
                        <button
                          key={qIdx}
                          disabled={loading || reading}
                          onClick={() => handleSendMessage(q)}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-brand-50 hover:text-brand-700 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors text-left"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <p role="status" className="caption">
              Preparing a reply…
            </p>
          )}
          <div ref={messagesEndRef} />
        </div>
        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              aria-label="Chat message"
              maxLength={8000}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask a health question"
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 outline-none shadow-xs"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={reading || loading || !inputMessage.trim()}
              className="px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md  flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center mt-2">
            Messages and attached context go to Gemini. For emergencies, contact
            local emergency services.
          </p>
        </div>
      </div>
    </div>
  );
}
