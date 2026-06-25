'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  Loader2, Paperclip, Send, ArrowLeft, X, Check, CheckCheck,
  Pencil, Trash2, Copy, Download, SmilePlus, MoreVertical,
  FileText, FileSpreadsheet, Image as ImageIcon, File, ChevronDown
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

type Reaction = { emoji: string; user: any };

type Message = {
  _id: string;
  sender: any;
  recipient: any;
  content: string;
  fileUrls?: string[];
  isEdited?: boolean;
  isDeleted?: boolean;
  reactions?: Reaction[];
  createdAt: string;
};

type Employee = {
  _id: string;
  firstName: string;
  lastName: string;
  role: string;
  profileImage?: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const PREDEFINED_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '👏'];
const MAX_CHARS = 2000;
const EDIT_DELETE_WINDOW = 15 * 60 * 1000; // 15 minutes

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

function getFileIcon(url: string) {
  if (/\.(jpeg|jpg|gif|png|webp)$/i.test(url)) return <ImageIcon className="w-4 h-4" />;
  if (/\.pdf$/i.test(url)) return <FileText className="w-4 h-4 text-red-400" />;
  if (/\.(xls|xlsx|csv)$/i.test(url)) return <FileSpreadsheet className="w-4 h-4 text-green-400" />;
  return <File className="w-4 h-4 text-zinc-400" />;
}

function isImage(url: string) {
  return /\.(jpeg|jpg|gif|png|webp)$/i.test(url);
}

function getFileName(url: string) {
  try { return decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'file'); }
  catch { return 'file'; }
}

function canModify(createdAt: string) {
  return Date.now() - new Date(createdAt).getTime() < EDIT_DELETE_WINDOW;
}

// ─── Sub-Components ───────────────────────────────────────────────────────────

function FilePreview({ files, onRemove }: { files: File[]; onRemove: (i: number) => void }) {
  if (!files.length) return null;
  return (
    <div className="flex flex-wrap gap-2 px-3 pb-2">
      {files.map((f, i) => (
        <div key={i} className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs max-w-[180px]">
          {isImage(f.name)
            ? <img src={URL.createObjectURL(f)} className="w-8 h-8 rounded object-cover flex-shrink-0" alt="" />
            : getFileIcon(f.name)
          }
          <span className="truncate text-zinc-300">{f.name}</span>
          <button onClick={() => onRemove(i)} className="ml-1 text-zinc-500 hover:text-red-400 flex-shrink-0"><X className="w-3 h-3" /></button>
        </div>
      ))}
    </div>
  );
}

function MessageAttachments({ urls }: { urls: string[] }) {
  if (!urls || urls.length === 0) return null;
  const images = urls.filter(u => isImage(u));
  const docs = urls.filter(u => !isImage(u));
  return (
    <div className="mt-2 space-y-1.5">
      {images.length > 0 && (
        <div className={`grid gap-1 ${images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {images.map((url, i) => (
            <img
              key={i}
              src={url}
              alt="attachment"
              className="rounded-lg cursor-pointer object-cover max-h-48 w-full border border-black/10 hover:opacity-90 transition-opacity"
              onClick={() => window.open(url, '_blank')}
            />
          ))}
        </div>
      )}
      {docs.map((url, i) => (
        <a
          key={i}
          href={url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 bg-black/15 px-3 py-2 rounded-lg text-xs font-medium hover:bg-black/25 transition-colors"
        >
          {getFileIcon(url)}
          <span className="truncate flex-1">{getFileName(url)}</span>
          <Download className="w-3 h-3 flex-shrink-0 opacity-60" />
        </a>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminChatView({ token, backendUrl, user }: { token: string; backendUrl: string; user: any }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const [socket, setSocket] = useState<Socket | null>(null);
  const [activeChatEmployee, setActiveChatEmployee] = useState<Employee | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatFiles, setChatFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [myEmployeeId, setMyEmployeeId] = useState<string>(''); // tracker employee _id for this admin

  // Edit state
  const [editingMsg, setEditingMsg] = useState<Message | null>(null);
  const [editContent, setEditContent] = useState('');

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<Message | null>(null);

  // Multi-select state
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Reaction popup
  const [reactionTarget, setReactionTarget] = useState<string | null>(null);

  // Message context menu
  const [contextMenu, setContextMenu] = useState<{ msgId: string; x: number; y: number } | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
  }, []);

  // ── Socket Setup ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchEmployees();

    // Resolve the admin's tracker employee _id first, then set up socket
    const initSocket = async () => {
      let empId = '';
      try {
        const res = await fetch(`${backendUrl}/api/employee-auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success && data.data?._id) {
          empId = data.data._id;
          setMyEmployeeId(empId);
        }
      } catch (e) { console.warn('Could not resolve admin employee id', e); }

      const newSocket = io(backendUrl);
      setSocket(newSocket);

      if (empId) {
        newSocket.on('connect', () => newSocket.emit('employee:join', empId));
      }

      newSocket.on('newMessage', (msg: Message) => {
        setMessages(prev => {
          if (prev.find(m => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
        scrollToBottom();
      });

      newSocket.on('messageEdited', (updated: Message) => {
        setMessages(prev => prev.map(m => m._id === updated._id ? updated : m));
      });

      newSocket.on('messageDeleted', ({ id, isDeleted }: { id: string; isDeleted: boolean }) => {
        setMessages(prev => prev.map(m => m._id === id ? { ...m, isDeleted, content: '', fileUrls: [] } : m));
      });

      newSocket.on('messageReacted', (updated: Message) => {
        setMessages(prev => prev.map(m => m._id === updated._id ? updated : m));
      });

      return newSocket;
    };

    let socketRef: Socket | null = null;
    initSocket().then(s => { socketRef = s || null; });

    return () => { socketRef?.close(); };
  }, [token, backendUrl, scrollToBottom]);


  // Menus are closed by the outer container's onClick — no document listener needed

  // ── Data Fetching ─────────────────────────────────────────────────────────

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/employees`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setEmployees(data.data.filter((e: Employee) => e._id !== user?._id));
    } catch (err) { console.error('Failed to fetch employees', err); }
    finally { setLoading(false); }
  };

  const loadChat = async (emp: Employee) => {
    setActiveChatEmployee(emp);
    setSelectMode(false);
    setSelectedIds(new Set());
    try {
      const res = await fetch(`${backendUrl}/api/messages/${emp._id}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) { setMessages(data.data); scrollToBottom(); }
    } catch (err) { console.error('Failed to fetch messages', err); }
  };

  // ── Send Message ──────────────────────────────────────────────────────────

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatEmployee || (!newMessage.trim() && chatFiles.length === 0)) return;
    setSending(true);
    const formData = new FormData();
    formData.append('recipientId', activeChatEmployee._id);
    if (newMessage.trim()) formData.append('content', newMessage.trim());
    chatFiles.forEach(f => formData.append('files', f));

    try {
      const res = await fetch(`${backendUrl}/api/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        // Add directly: admin socket room ≠ tracker emit room, so socket won't deliver it back to us
        setMessages(prev => {
          if (prev.find(m => m._id === data.data._id)) return prev; // dedup guard
          return [...prev, data.data];
        });
        setNewMessage('');
        setChatFiles([]);
        scrollToBottom();
      }
    } catch (err) { console.error('Failed to send message', err); }
    finally { setSending(false); }

  };

  // ── Edit Message ──────────────────────────────────────────────────────────

  const handleEditSubmit = async () => {
    if (!editingMsg || !editContent.trim()) return;
    try {
      const res = await fetch(`${backendUrl}/api/messages/${editingMsg._id}/edit`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setMessages(prev => prev.map(m => m._id === data.data._id ? data.data : m));
        setEditingMsg(null);
        setEditContent('');
      } else {
        alert(data.error || 'Edit failed');
      }
    } catch (err) { console.error('Edit failed', err); }
  };

  // ── Delete Message ────────────────────────────────────────────────────────

  const handleDelete = async (msg: Message, forEveryone: boolean) => {
    try {
      const res = await fetch(`${backendUrl}/api/messages/${msg._id}/delete`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ deleteForEveryone: forEveryone }),
      });
      const data = await res.json();
      if (data.success) {
        if (forEveryone) {
          setMessages(prev => prev.map(m => m._id === msg._id ? { ...m, isDeleted: true, content: '', fileUrls: [] } : m));
        } else {
          setMessages(prev => prev.filter(m => m._id !== msg._id));
        }
      } else {
        alert(data.error || 'Delete failed');
      }
    } catch (err) { console.error('Delete failed', err); }
    finally { setDeleteTarget(null); }
  };

  const handleBulkDeleteForMe = async () => {
    for (const id of selectedIds) {
      const msg = messages.find(m => m._id === id);
      if (msg) await handleDelete(msg, false);
    }
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  // ── React to Message ──────────────────────────────────────────────────────

  const handleReact = async (msgId: string, emoji: string) => {
    setReactionTarget(null);
    try {
      const res = await fetch(`${backendUrl}/api/messages/${msgId}/react`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji }),
      });
      const data = await res.json();
      if (data.success) {
        setMessages(prev => prev.map(m => m._id === data.data._id ? data.data : m));
      }
    } catch (err) { console.error('React failed', err); }
  };

  // ── Selection helpers ─────────────────────────────────────────────────────

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const copySelectedText = () => {
    const text = messages.filter(m => selectedIds.has(m._id)).map(m => m.content).filter(Boolean).join('\n');
    navigator.clipboard.writeText(text);
    setSelectMode(false);
    setSelectedIds(new Set());
  };

  // ── Copy single message ───────────────────────────────────────────────────

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    setContextMenu(null);
  };

  // ─── Loading State ─────────────────────────────────────────────────────────

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-yellow-500" /></div>;
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-0 flex h-[650px] overflow-hidden relative" onClick={() => { setContextMenu(null); setReactionTarget(null); }}>

      {/* ── Sidebar ────────────────────────────────────────────────────────── */}
      <div className={`w-full md:w-[280px] flex-shrink-0 border-r border-zinc-800 bg-zinc-900/60 flex flex-col ${activeChatEmployee ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-zinc-800">
          <h2 className="text-lg font-bold text-yellow-500">Direct Messaging</h2>
          <p className="text-xs text-zinc-400 mt-0.5">Select an employee to chat</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {employees.map(emp => (
            <button
              key={emp._id}
              onClick={() => loadChat(emp)}
              className={`w-full text-left p-3 rounded-xl border transition-all flex items-center gap-3 ${activeChatEmployee?._id === emp._id ? 'bg-zinc-800 border-yellow-500/50' : 'bg-transparent border-transparent hover:bg-zinc-800/50'}`}
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-black text-sm font-bold flex-shrink-0">
                {emp.firstName?.[0]}{emp.lastName?.[0]}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="text-sm font-semibold text-white truncate">{emp.firstName} {emp.lastName}</div>
                <div className="text-xs text-zinc-500 capitalize">{emp.role}</div>
              </div>
            </button>
          ))}
          {employees.length === 0 && <p className="text-center text-zinc-500 text-sm mt-6">No employees found.</p>}
        </div>
      </div>

      {/* ── Main Chat Area ────────────────────────────────────────────────── */}
      <div className={`flex-1 flex flex-col min-w-0 ${!activeChatEmployee ? 'hidden md:flex items-center justify-center bg-zinc-950/50' : 'flex'}`}>

        {!activeChatEmployee ? (
          <div className="text-center text-zinc-500">
            <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p>Select a conversation to start messaging</p>
          </div>
        ) : (
          <>
            {/* ── Chat Header ─────────────────────────────────────────────── */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-900/90 flex-shrink-0">
              <button onClick={() => setActiveChatEmployee(null)} className="md:hidden text-zinc-400 hover:text-white">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-black text-sm font-bold flex-shrink-0">
                {activeChatEmployee.firstName?.[0]}{activeChatEmployee.lastName?.[0]}
              </div>
              <div className="flex-1">
                <div className="font-bold text-white text-sm">{activeChatEmployee.firstName} {activeChatEmployee.lastName}</div>
                <div className="text-xs text-green-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block animate-pulse" />Online
                </div>
              </div>
              {selectMode ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-400">{selectedIds.size} selected</span>
                  <button onClick={copySelectedText} disabled={selectedIds.size === 0} className="px-3 py-1.5 text-xs bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg disabled:opacity-40 flex items-center gap-1">
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                  <button onClick={handleBulkDeleteForMe} disabled={selectedIds.size === 0} className="px-3 py-1.5 text-xs bg-red-900/40 hover:bg-red-900/60 text-red-400 rounded-lg disabled:opacity-40 flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Delete for Me
                  </button>
                  <button onClick={() => { setSelectMode(false); setSelectedIds(new Set()); }} className="p-1.5 text-zinc-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button onClick={() => setSelectMode(true)} className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors">
                  Select
                </button>
              )}
            </div>

            {/* ── Messages List ────────────────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1 bg-zinc-950/30" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.02) 1px, transparent 0)", backgroundSize: "24px 24px" }}>
              {messages.length === 0 && (
                <p className="text-center text-zinc-500 text-sm mt-8">Say hi to {activeChatEmployee.firstName}! 👋</p>
              )}

              {messages.map((msg, idx) => {
                // isMe: sender is the admin (not the employee we're chatting with)
                // Use myEmployeeId if resolved, otherwise fall back to sender != recipient check
                const isMe = myEmployeeId
                  ? msg.sender?._id === myEmployeeId
                  : msg.sender?._id !== activeChatEmployee?._id;

                const prevMsg = idx > 0 ? messages[idx - 1] : null;
                const showSpace = prevMsg && prevMsg.sender?._id !== msg.sender?._id;
                const isSelected = selectedIds.has(msg._id);
                const canEdit = isMe && canModify(msg.createdAt) && !msg.isDeleted;
                const canDelEveryone = isMe && canModify(msg.createdAt);

                // Group reactions by emoji
                const groupedReactions: Record<string, number> = {};
                (msg.reactions || []).forEach(r => { groupedReactions[r.emoji] = (groupedReactions[r.emoji] || 0) + 1; });

                return (
                  <div
                    key={msg._id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} ${showSpace ? 'mt-5' : 'mt-1'} group relative`}
                  >
                    {/* ── Reaction emoji picker (above bubble) ── */}
                    {reactionTarget === msg._id && (
                      <div
                        className={`flex items-center gap-1 bg-zinc-800 border border-zinc-700 rounded-2xl px-3 py-2 shadow-xl mb-1.5 z-20 ${isMe ? 'self-end' : 'self-start'}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {PREDEFINED_EMOJIS.map(emoji => (
                          <button
                            key={emoji}
                            onClick={(e) => { e.stopPropagation(); handleReact(msg._id, emoji); }}
                            className="text-lg hover:scale-125 transition-transform p-1 rounded-full hover:bg-zinc-700"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* ── Reactions display (above bubble) ── */}
                    {Object.keys(groupedReactions).length > 0 && (
                      <div className={`flex gap-1 mb-1 flex-wrap ${isMe ? 'justify-end' : 'justify-start'}`}>
                        {Object.entries(groupedReactions).map(([emoji, count]) => (
                          <button
                            key={emoji}
                            onClick={(e) => { e.stopPropagation(); handleReact(msg._id, emoji); }}
                            className="flex items-center gap-0.5 bg-zinc-800 border border-zinc-700 rounded-full px-2 py-0.5 text-xs hover:bg-zinc-700 transition-colors"
                          >
                            <span>{emoji}</span>
                            {count > 1 && <span className="text-zinc-400 text-[10px]">{count}</span>}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* ── Bubble + hover buttons ── */}
                    <div className="flex items-end gap-2 max-w-[85%] md:max-w-[72%]">
                      {/* Checkbox for multi-select */}
                      {selectMode && (
                        <div className={`flex-shrink-0 ${isMe ? 'order-last ml-1' : 'mr-1'}`}>
                          <button
                            onClick={() => toggleSelect(msg._id)}
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-yellow-500 border-yellow-500' : 'border-zinc-600 bg-transparent hover:border-yellow-500'}`}
                          >
                            {isSelected && <Check className="w-3 h-3 text-black" />}
                          </button>
                        </div>
                      )}

                      {/* Bubble */}
                      <div
                        className={`relative rounded-2xl px-4 py-2.5 text-sm shadow-md transition-all
                          ${isMe ? 'bg-yellow-500 text-black rounded-tr-sm' : 'bg-zinc-800 text-white rounded-tl-sm border border-zinc-700'}
                          ${isSelected ? 'ring-2 ring-yellow-400/60' : ''}
                          ${selectMode ? 'cursor-pointer' : ''}
                        `}
                        onClick={selectMode ? () => toggleSelect(msg._id) : undefined}
                        onContextMenu={(e) => {
                          if (selectMode) return;
                          e.preventDefault();
                          e.stopPropagation();
                          setContextMenu({ msgId: msg._id, x: e.clientX, y: e.clientY });
                          setReactionTarget(null);
                        }}
                      >
                        {msg.isDeleted ? (
                          <span className={`italic text-xs ${isMe ? 'text-black/50' : 'text-zinc-500'}`}>This message was deleted</span>
                        ) : (
                          <>
                            {msg.content && <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>}
                            <MessageAttachments urls={msg.fileUrls || []} />
                            {msg.isEdited && <span className={`text-[9px] italic mt-0.5 block ${isMe ? 'text-black/50' : 'text-zinc-500'}`}>edited</span>}
                          </>
                        )}
                      </div>

                      {/* Hover action buttons */}
                      {!selectMode && !msg.isDeleted && (
                        <div className={`flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ${isMe ? 'order-first' : 'order-last'}`}>
                          <button
                            onClick={(e) => { e.stopPropagation(); setReactionTarget(reactionTarget === msg._id ? null : msg._id); setContextMenu(null); }}
                            className="p-1.5 rounded-full text-zinc-400 hover:text-yellow-400 hover:bg-zinc-700 transition-colors"
                            title="React"
                          >
                            <SmilePlus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setContextMenu({ msgId: msg._id, x: e.clientX, y: e.clientY }); setReactionTarget(null); }}
                            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
                            title="More options"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* ── Timestamp ── */}
                    <span className="text-[9px] text-zinc-600 mt-0.5 px-1 select-none">
                      {formatTime(msg.createdAt)}
                      {isMe && !msg.isDeleted && <CheckCheck className="w-2.5 h-2.5 inline ml-1 text-zinc-600" />}
                    </span>
                  </div>
                );

              })}
              <div ref={chatEndRef} />
            </div>

            {/* ── Message Input ────────────────────────────────────────────── */}
            {!selectMode && (
              <div className="flex-shrink-0 bg-zinc-900 border-t border-zinc-800">
                <FilePreview files={chatFiles} onRemove={(i) => setChatFiles(prev => prev.filter((_, idx) => idx !== i))} />

                {/* Edit banner */}
                {editingMsg && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border-b border-yellow-500/20">
                    <Pencil className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                    <span className="text-xs text-yellow-400 flex-1 truncate">Editing: {editingMsg.content}</span>
                    <button onClick={() => { setEditingMsg(null); setEditContent(''); setNewMessage(''); }} className="text-zinc-400 hover:text-white flex-shrink-0">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <form
                  onSubmit={editingMsg ? (e) => { e.preventDefault(); handleEditSubmit(); } : handleSendMessage}
                  className="flex gap-2 items-end p-3"
                >
                  {/* File Upload */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="chatFiles"
                    className="hidden"
                    multiple
                    accept="image/*,.pdf,.xls,.xlsx,.csv,.doc,.docx,.txt,.zip"
                    onChange={(e) => {
                      if (e.target.files) setChatFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                      e.target.value = '';
                    }}
                  />
                  <label
                    htmlFor="chatFiles"
                    className={`cursor-pointer w-10 h-10 flex items-center justify-center rounded-full transition-colors flex-shrink-0 ${chatFiles.length > 0 ? 'text-yellow-500 bg-yellow-500/10' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
                    title="Attach files (images, PDF, Excel, etc.)"
                  >
                    <Paperclip className="w-5 h-5" />
                  </label>

                  {/* Text input area */}
                  <div className="flex-1 bg-zinc-950 rounded-2xl border border-zinc-800 focus-within:border-yellow-500/50 transition-colors overflow-hidden">
                    <textarea
                      ref={textareaRef}
                      value={editingMsg ? editContent : newMessage}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.length > MAX_CHARS) return;
                        editingMsg ? setEditContent(val) : setNewMessage(val);
                        // Auto-resize
                        e.target.style.height = 'auto';
                        e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          editingMsg ? handleEditSubmit() : handleSendMessage(e as any);
                        }
                      }}
                      placeholder={editingMsg ? 'Edit your message...' : 'Type a message... (Shift+Enter for new line)'}
                      className="w-full bg-transparent px-4 py-3 text-sm text-white focus:outline-none resize-none leading-relaxed min-h-[44px] max-h-[120px]"
                      disabled={sending}
                      spellCheck={true}
                      rows={1}
                    />
                    {/* Character count */}
                    {(editingMsg ? editContent : newMessage).length > 0 && (
                      <div className="flex justify-end px-3 pb-1.5">
                        <span className={`text-[9px] tabular-nums ${(editingMsg ? editContent : newMessage).length > MAX_CHARS * 0.9 ? 'text-red-400' : 'text-zinc-600'}`}>
                          {(editingMsg ? editContent : newMessage).length}/{MAX_CHARS}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Send / Save button */}
                  <button
                    type="submit"
                    disabled={(!((editingMsg ? editContent : newMessage).trim()) && chatFiles.length === 0) || sending}
                    className="bg-yellow-500 text-black w-10 h-10 rounded-full flex items-center justify-center font-bold hover:bg-yellow-400 disabled:opacity-40 transition-colors flex-shrink-0"
                    title={editingMsg ? 'Save edit' : 'Send'}
                  >
                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : editingMsg ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4 ml-0.5" />}
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Context Menu ──────────────────────────────────────────────────── */}
      {contextMenu && (() => {
        const msg = messages.find(m => m._id === contextMenu.msgId);
        if (!msg) return null;
        const isMe = msg.sender?._id === user?._id;
        const canEdit = isMe && canModify(msg.createdAt) && !msg.isDeleted && !!msg.content;
        const canDelEveryone = isMe && canModify(msg.createdAt) && !msg.isDeleted;

        return (
          <div
            className="fixed z-50 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden min-w-[180px] py-1 animate-in fade-in zoom-in-95 duration-100"
            style={{ left: Math.min(contextMenu.x, window.innerWidth - 200), top: Math.min(contextMenu.y, window.innerHeight - 280) }}
            onClick={(e) => e.stopPropagation()}
          >
            {!msg.isDeleted && (
              <div className="flex items-center justify-around px-2 py-1.5 border-b border-zinc-800">
                {PREDEFINED_EMOJIS.map(emoji => (
                  <button
                    key={emoji}
                    onClick={(e) => { e.stopPropagation(); handleReact(msg._id, emoji); setContextMenu(null); }}
                    className="text-lg hover:scale-125 transition-transform p-1 rounded-full hover:bg-zinc-800"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            {msg.content && !msg.isDeleted && (
              <button onClick={() => copyMessage(msg.content)} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors">
                <Copy className="w-4 h-4 text-zinc-500" /> Copy Text
              </button>
            )}
            {canEdit && (
              <button
                onClick={() => { setEditingMsg(msg); setEditContent(msg.content); setContextMenu(null); textareaRef.current?.focus(); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                <Pencil className="w-4 h-4 text-yellow-500" /> Edit
              </button>
            )}
            {(msg.fileUrls || []).map((url, i) => (
              <a key={i} href={url} download target="_blank" rel="noreferrer" className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors">
                <Download className="w-4 h-4 text-blue-400" /> Save File {(msg.fileUrls || []).length > 1 ? `${i + 1}` : ''}
              </a>
            ))}
            <div className="h-px bg-zinc-800 my-1" />
            <button
              onClick={() => { handleDelete(msg, false); setContextMenu(null); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-zinc-500" /> Delete for Me
            </button>
            {canDelEveryone && (
              <button
                onClick={() => { setDeleteTarget(msg); setContextMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-950/40 transition-colors"
              >
                <Trash2 className="w-4 h-4" /> Delete for Everyone
              </button>
            )}
          </div>
        );
      })()}

      {/* ── Delete for Everyone Confirmation Modal ─────────────────────────── */}
      {deleteTarget && (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setDeleteTarget(null)}>
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-white mb-2">Delete for Everyone?</h3>
            <p className="text-sm text-zinc-400 mb-6">This message will be permanently deleted for all participants. This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition-colors font-medium">Cancel</button>
              <button onClick={() => handleDelete(deleteTarget, true)} className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-red-600 text-white hover:bg-red-500 transition-colors font-bold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
