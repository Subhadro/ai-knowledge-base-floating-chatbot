'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Database, 
  Upload, 
  MessageSquare, 
  Code, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Key, 
  RefreshCw, 
  Send,
  Copy,
  Check
} from 'lucide-react';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'upload' | 'documents' | 'playground' | 'embed'>('upload');
  const [adminSecret, setAdminSecret] = useState('secret-admin-token');
  
  // Ingest state
  const [file, setFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState('');
  const [ingesting, setIngesting] = useState(false);
  const [ingestResult, setIngestResult] = useState<any>(null);
  const [ingestError, setIngestError] = useState('');

  // Documents state
  const [documents, setDocuments] = useState<any[]>([]);
  const [totalDocs, setTotalDocs] = useState(0);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Playground chat state
  const [sessionId, setSessionId] = useState(() => 'admin_play_' + Math.random().toString(36).substring(2));
  const [chatMessages, setChatMessages] = useState<any[]>([
    { role: 'assistant', content: 'Hello Admin! Test your RAG chatbot knowledge base or simulate customer leads here.' }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  // Copy embed snippet state
  const [copied, setCopied] = useState(false);

  // Load documents
  const fetchDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
			console.log("before ingest");
      const res = await fetch('/api/ingest', {
        headers: { 'x-admin-secret': adminSecret },
      });
      const data = await res.json();
      if (data.success) {
        setDocuments(data.documents || []);
        setTotalDocs(data.totalCount || 0);
      } else {
        console.error(data.error);
      }
    } catch (err) {
      console.error('Failed to fetch documents', err);
    } finally {
      setLoadingDocs(false);
    }
  }, [adminSecret]);

  useEffect(() => {
    if (activeTab === 'documents') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchDocuments();
    }
  }, [activeTab, fetchDocuments]);

  // Handle Ingest submit
  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file && !rawText.trim()) {
      setIngestError('Please select a file or enter raw text.');
      return;
    }

    setIngesting(true);
    setIngestError('');
    setIngestResult(null);

    try {
      const formData = new FormData();
      if (file) formData.append('file', file);
      if (rawText) formData.append('text', rawText);

      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'x-admin-secret': adminSecret },
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIngestResult(data);
        setFile(null);
        setRawText('');
      } else {
        setIngestError(data.error || 'Ingestion failed');
      }
    } catch (err: any) {
      setIngestError(err.message || 'Network error during ingestion');
    } finally {
      setIngesting(false);
    }
  };

  // Playground chat send
  const sendPlaygroundMessage = async () => {
    if (!inputMessage.trim() || sendingChat) return;

    const userMsg = inputMessage;
    setInputMessage('');
    setChatMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setSendingChat(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, sessionId }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setChatMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
      } else {
        setChatMessages((prev) => [...prev, { role: 'assistant', content: 'Error: ' + (data.error || 'Failed to get response') }]);
      }
    } catch (err: any) {
      console.error(err);
      setChatMessages((prev) => [...prev, { role: 'assistant', content: 'Network error connecting to chat API.' }]);
    } finally {
      setSendingChat(false);
    }
  };

  const embedScriptTag = `<script src="${typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com'}/widget.js" defer></script>`;

  const copyEmbedCode = () => {
    navigator.clipboard.writeText(embedScriptTag);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Navigation Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2 rounded-xl text-white">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">RAG AI Chatbot Admin</h1>
              <p className="text-xs text-slate-400">Supabase + Gemini 2.5 Flash Lite + n8n</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 text-xs">
              <Key className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-slate-400">Admin Secret:</span>
              <input
                type="password"
                value={adminSecret}
                onChange={(e) => setAdminSecret(e.target.value)}
                className="bg-transparent text-white outline-none w-28 font-mono"
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 py-8 flex-1 w-full flex flex-col gap-6">
        {/* Tabs Bar */}
        <div className="flex border-b border-slate-200 space-x-8">
          <button
            onClick={() => setActiveTab('upload')}
            className={`pb-3 font-medium text-sm flex items-center space-x-2 border-b-2 transition-colors ${
              activeTab === 'upload' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Knowledge Ingestion</span>
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-3 font-medium text-sm flex items-center space-x-2 border-b-2 transition-colors ${
              activeTab === 'documents' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Vector Documents ({totalDocs})</span>
          </button>
          <button
            onClick={() => setActiveTab('playground')}
            className={`pb-3 font-medium text-sm flex items-center space-x-2 border-b-2 transition-colors ${
              activeTab === 'playground' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Chat Playground</span>
          </button>
          <button
            onClick={() => setActiveTab('embed')}
            className={`pb-3 font-medium text-sm flex items-center space-x-2 border-b-2 transition-colors ${
              activeTab === 'embed' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Code className="w-4 h-4" />
            <span>Embed Widget & Instructions</span>
          </button>
        </div>

        {/* Tab 1: Knowledge Ingestion */}
        {activeTab === 'upload' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-1">Upload PDF or Text Knowledge</h2>
              <p className="text-sm text-slate-500 mb-6">
                Documents are split into clean chunks, vectorized with <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">gemini-embedding-001</code>, and stored in Supabase pgvector.
              </p>

              <form onSubmit={handleIngest} className="space-y-6">
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-blue-500 transition-colors bg-slate-50/50">
                  <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                  <label className="block text-sm font-medium text-slate-700 mb-1 cursor-pointer">
                    Click to select PDF or TXT file, or drag and drop
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.txt"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer mt-4 mx-auto max-w-xs"
                  />
                  {file && <p className="text-xs text-blue-600 font-medium mt-2">Selected: {file.name}</p>}
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400 font-semibold">Or paste raw text</span></div>
                </div>

                <div>
                  <textarea
                    rows={5}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Paste company policies, product descriptions, pricing details, or FAQs here..."
                    className="w-full rounded-xl border border-slate-300 p-4 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  ></textarea>
                </div>

                {ingestError && (
                  <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-center space-x-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span>{ingestError}</span>
                  </div>
                )}

                {ingestResult && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-start space-x-3">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 mt-0.5" />
                    <div>
                      <p className="font-semibold">{ingestResult.message}</p>
                      <p className="text-xs text-emerald-700 mt-1">Processed {ingestResult.chunksProcessed} chunks ({ingestResult.chunksInserted} stored successfully).</p>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={ingesting}
                  className="w-full bg-blue-600 text-white font-medium py-3 rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {ingesting ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Ingesting & Embedding...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-5 h-5" />
                      <span>Process & Ingest Knowledge</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-900 mb-3">System Architecture</h3>
                <ul className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start space-x-2">
                    <span className="bg-blue-100 text-blue-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">1</span>
                    <span><strong>PDF / Text Parsing:</strong> Extracts raw text with chunk size ~800 chars & 150 overlap.</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="bg-blue-100 text-blue-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">2</span>
                    <span><strong>Gemini Embedding:</strong> Generates 768-dim vectors using <code className="font-mono text-xs">gemini-embedding-001</code>.</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="bg-blue-100 text-blue-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">3</span>
                    <span><strong>Supabase Vector Store:</strong> Stored securely with pgvector cosine similarity search.</span>
                  </li>
                  <li className="flex items-start space-x-2">
                    <span className="bg-blue-100 text-blue-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">4</span>
                    <span><strong>n8n Automation:</strong> Captures qualified leads and triggers automated emails.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mt-6">
                <p className="text-xs text-blue-800 font-medium">
                  💡 Tip: For best RAG results, upload clean documents with clear headings and pricing tables.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Vector Documents */}
        {activeTab === 'documents' && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Ingested Knowledge Documents</h2>
                <p className="text-sm text-slate-500">Showing recent vector chunks stored in Supabase</p>
              </div>
              <button
                onClick={fetchDocuments}
                className="bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors flex items-center space-x-2"
              >
                <RefreshCw className={`w-4 h-4 ${loadingDocs ? 'animate-spin' : ''}`} />
                <span>Refresh List</span>
              </button>
            </div>

            {loadingDocs ? (
              <div className="py-12 text-center text-slate-400">Loading documents...</div>
            ) : documents.length === 0 ? (
              <div className="py-16 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p>No documents ingested yet. Go to Knowledge Ingestion to upload files or text.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                      <th className="py-3 px-4 font-semibold">Source File</th>
                      <th className="py-3 px-4 font-semibold">Chunk ID</th>
                      <th className="py-3 px-4 font-semibold">Created At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {doc.metadata?.source || 'Unknown'}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">{doc.id}</td>
                        <td className="py-3 px-4 text-slate-500">
                          {new Date(doc.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Chat Playground */}
        {activeTab === 'playground' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[650px] overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></div>
                <div>
                  <h3 className="font-semibold text-sm">RAG Chatbot Playground</h3>
                  <p className="text-xs text-slate-400 font-mono">Session: {sessionId}</p>
                </div>
              </div>
              <button
                onClick={() => setSessionId('admin_play_' + Math.random().toString(36).substring(2))}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg transition-colors"
              >
                Reset Session
              </button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50">
              {chatMessages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {sendingChat && (
                <div className="flex justify-start">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 text-slate-400 text-sm shadow-sm flex items-center space-x-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                    <span>AI is thinking & searching knowledge base...</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex items-center space-x-3">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendPlaygroundMessage()}
                placeholder="Ask about your knowledge base or request a demo..."
                className="flex-1 border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button
                onClick={sendPlaygroundMessage}
                disabled={sendingChat}
                className="bg-blue-600 text-white px-5 py-3 rounded-xl hover:bg-blue-700 transition-colors flex items-center space-x-2 font-medium disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 4: Embed Widget & Instructions */}
        {activeTab === 'embed' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-2">Embeddable JavaScript Widget</h2>
              <p className="text-sm text-slate-500 mb-6">
                Embed this RAG chatbot onto any website (PHP, Laravel, WordPress, or static HTML) using a single script tag with Shadow DOM isolation.
              </p>

              <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs overflow-x-auto flex items-center justify-between">
                <code>{embedScriptTag}</code>
                <button
                  onClick={copyEmbedCode}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1.5 transition-colors ml-4 flex-shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Script'}</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <h3 className="font-bold text-slate-900 mb-4">Integration Guide for Laravel (<code className="text-blue-600 font-mono text-sm">resources/views/layouts/app.blade.php</code>)</h3>
              <p className="text-sm text-slate-600 mb-4">
                Paste the script right before the closing <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">&amp;lt;/body&amp;gt;</code> tag in your layout file:
              </p>
              
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 font-mono text-xs text-slate-800 overflow-x-auto space-y-1">
                <p className="text-slate-400">&amp;lt;!-- Embeddable RAG AI Chatbot Widget --&amp;gt;</p>
                <p>&amp;lt;script src=&quot;{typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com'}/widget.js&quot; defer&gt;&amp;lt;/script&gt;</p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-6">
                <h4 className="font-semibold text-slate-800 mb-2">Environment Variables Setup</h4>
                <p className="text-sm text-slate-600 mb-3">Make sure your production environment variables are configured correctly:</p>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-1 font-mono text-xs">
                  <li>GEMINI_API_KEY</li>
                  <li>NEXT_PUBLIC_SUPABASE_URL</li>
                  <li>SUPABASE_SERVICE_ROLE_KEY</li>
                  <li>ALLOWED_ORIGINS (e.g. https://your-laravel-site.com)</li>
                  <li>N8N_WEBHOOK_URL</li>
                  <li>ADMIN_SECRET</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
