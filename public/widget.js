(function () {
  // Prevent double initialization
  if (document.getElementById('ai-rag-chatbot-widget-root')) return;

  // Auto-detect backend base URL from current script src
  const currentScript = document.currentScript;
  let baseUrl = 'http://localhost:3000';
  if (currentScript && currentScript.src) {
    try {
      const urlObj = new URL(currentScript.src);
      baseUrl = urlObj.origin;
    } catch (e) {
      console.error('Failed to parse widget script origin', e);
    }
  }

  // Create root container & Shadow DOM
  const hostDiv = document.createElement('div');
  hostDiv.id = 'ai-rag-chatbot-widget-root';
  hostDiv.style.position = 'fixed';
  hostDiv.style.zIndex = '999999';
  hostDiv.style.bottom = '24px';
  hostDiv.style.right = '24px';
  document.body.appendChild(hostDiv);

  const shadowRoot = hostDiv.attachShadow({ mode: 'open' });

  // CSS Styles for Shadow DOM
  const styleTag = document.createElement('style');
  styleTag.textContent = `
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }

    .chat-bubble {
      width: 60px;
      height: 60px;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      border-radius: 50%;
      box-shadow: 0 10px 25px rgba(37, 99, 235, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      position: absolute;
      bottom: 0;
      right: 0;
      user-select: none;
      touch-action: none;
    }

    .chat-bubble:hover {
      transform: scale(1.05);
      box-shadow: 0 12px 30px rgba(37, 99, 235, 0.5);
    }

    .chat-bubble svg {
      width: 28px;
      height: 28px;
      fill: #ffffff;
    }

    .chat-window {
      position: absolute;
      bottom: 76px;
      right: 0;
      width: 380px;
      max-width: calc(100vw - 32px);
      height: 560px;
      max-height: calc(100vh - 120px);
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid rgba(0, 0, 0, 0.08);
      opacity: 0;
      transform: translateY(20px) scale(0.95);
      pointer-events: none;
      transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .chat-window.open {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }

    .chat-header {
      background: #1e293b;
      color: #ffffff;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .chat-header-info {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .status-dot {
      width: 10px;
      height: 10px;
      background: #22c55e;
      border-radius: 50%;
      box-shadow: 0 0 8px rgba(34, 197, 94, 0.6);
    }

    .chat-title {
      font-size: 15px;
      font-weight: 600;
    }

    .chat-subtitle {
      font-size: 11px;
      color: #94a3b8;
    }

    .chat-header-actions {
      display: flex;
      gap: 8px;
    }

    .icon-btn {
      background: transparent;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 4px;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: color 0.2s, background 0.2s;
    }

    .icon-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.1);
    }

    .chat-messages {
      flex: 1;
      padding: 16px;
      overflow-y: auto;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .message {
      max-width: 85%;
      padding: 12px 14px;
      border-radius: 12px;
      font-size: 13.5px;
      line-height: 1.5;
      word-break: break-word;
      animation: fadeIn 0.2s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .message.user {
      background: #2563eb;
      color: #ffffff;
      align-self: flex-end;
      border-bottom-right-radius: 2px;
    }

    .message.assistant {
      background: #ffffff;
      color: #1e293b;
      align-self: flex-start;
      border-bottom-left-radius: 2px;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.04);
      border: 1px solid rgba(0, 0, 0, 0.05);
    }

    .message.assistant p {
      margin-bottom: 8px;
    }
    .message.assistant p:last-child {
      margin-bottom: 0;
    }
    .message.assistant ul, .message.assistant ol {
      margin-left: 18px;
      margin-top: 6px;
      margin-bottom: 6px;
    }
    .message.assistant li {
      margin-bottom: 4px;
    }
    .message.assistant strong {
      font-weight: 600;
      color: #0f172a;
    }

    .typing-indicator {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 10px 14px;
      background: #ffffff;
      border-radius: 12px;
      border-bottom-left-radius: 2px;
      align-self: flex-start;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.04);
      border: 1px solid rgba(0, 0, 0, 0.05);
    }

    .typing-dot {
      width: 7px;
      height: 7px;
      background: #94a3b8;
      border-radius: 50%;
      animation: bounce 1.4s infinite ease-in-out both;
    }

    .typing-dot:nth-child(1) { animation-delay: -0.32s; }
    .typing-dot:nth-child(2) { animation-delay: -0.16s; }

    @keyframes bounce {
      0%, 80%, 100% { transform: scale(0); }
      40% { transform: scale(1.0); }
    }

    .chat-input-area {
      padding: 12px;
      background: #ffffff;
      border-top: 1px solid rgba(0, 0, 0, 0.08);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .chat-input {
      flex: 1;
      padding: 10px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 24px;
      outline: none;
      font-size: 13.5px;
      transition: border-color 0.2s;
    }

    .chat-input:focus {
      border-color: #2563eb;
    }

    .send-btn {
      background: #2563eb;
      border: none;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.2s;
      flex-shrink: 0;
    }

    .send-btn:hover {
      background: #1d4ed8;
    }

    .send-btn:disabled {
      background: #94a3b8;
      cursor: not-allowed;
    }

    .send-btn svg {
      width: 16px;
      height: 16px;
      fill: #ffffff;
    }

    .chat-footer-branding {
      text-align: center;
      padding: 6px;
      font-size: 10px;
      color: #94a3b8;
      background: #ffffff;
      border-top: 1px solid #f1f5f9;
    }
  `;
  shadowRoot.appendChild(styleTag);

  // HTML Structure inside Shadow DOM
  const container = document.createElement('div');
  container.innerHTML = `
    <div class="chat-window" id="chatWindow">
      <div class="chat-header">
        <div class="chat-header-info">
          <div class="status-dot"></div>
          <div>
            <div class="chat-title">AI Assistant</div>
            <div class="chat-subtitle">Ask me anything</div>
          </div>
        </div>
        <div class="chat-header-actions">
          <button class="icon-btn" id="clearBtn" title="Start New Chat">
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
          <button class="icon-btn" id="closeBtn" title="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
      </div>
      <div class="chat-messages" id="chatMessages">
        <div class="message assistant">Hello! How can I help you today? Ask me questions or request a demo.</div>
      </div>
      <div class="chat-footer-branding">Powered by AI RAG Assistant</div>
      <div class="chat-input-area">
        <input type="text" class="chat-input" id="chatInput" placeholder="Type your message..." />
        <button class="send-btn" id="sendBtn" title="Send">
          <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path></svg>
        </button>
      </div>
    </div>
    <div class="chat-bubble" id="chatBubble" title="Open Chat">
      <svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0-2-.9-2-2V4c0-1.1-.9-2-2-2z"></path></svg>
    </div>
  `;
  shadowRoot.appendChild(container);

  // Elements
  const chatWindow = shadowRoot.getElementById('chatWindow');
  const chatBubble = shadowRoot.getElementById('chatBubble');
  const closeBtn = shadowRoot.getElementById('closeBtn');
  const clearBtn = shadowRoot.getElementById('clearBtn');
  const chatMessages = shadowRoot.getElementById('chatMessages');
  const chatInput = shadowRoot.getElementById('chatInput');
  const sendBtn = shadowRoot.getElementById('sendBtn');

  // Session ID Management
  let sessionId = localStorage.getItem('ai_rag_session_id');
  if (!sessionId) {
    sessionId = 'sess_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('ai_rag_session_id', sessionId);
  }

  let isOpen = false;
  let isSending = false;

  // Toggle chat window
  function toggleChat() {
    isOpen = !isOpen;
    if (isOpen) {
      chatWindow.classList.add('open');
      chatInput.focus();
      scrollToBottom();
      if (!window._historyLoaded) {
        loadHistory();
      }
    } else {
      chatWindow.classList.remove('open');
    }
  }

  chatBubble.addEventListener('click', toggleChat);
  closeBtn.addEventListener('click', toggleChat);

  // Draggable Floating Bubble logic (mouse & touch)
  let isDragging = false;
  let hasMoved = false;
  let startX, startY;
  let initialRight, initialBottom;

  chatBubble.addEventListener('pointerdown', (e) => {
    isDragging = true;
    hasMoved = false;
    startX = e.clientX;
    startY = e.clientY;
    const rect = hostDiv.getBoundingClientRect();
    initialRight = window.innerWidth - rect.right;
    initialBottom = window.innerHeight - rect.bottom;
    chatBubble.setPointerCapture(e.pointerId);
  });

  chatBubble.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      hasMoved = true;
    }
    const newRight = Math.max(10, initialRight - dx);
    const newBottom = Math.max(10, initialBottom - dy);
    hostDiv.style.right = newRight + 'px';
    hostDiv.style.bottom = newBottom + 'px';
  });

  chatBubble.addEventListener('pointerup', (e) => {
    isDragging = false;
    if (hasMoved) {
      // Prevent click event if it was a drag
      e.preventDefault();
      e.stopPropagation();
    }
  });

  // Clear / New Chat
  clearBtn.addEventListener('click', () => {
    sessionId = 'sess_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('ai_rag_session_id', sessionId);
    chatMessages.innerHTML = '<div class="message assistant">Started a new conversation session. How can I help you?</div>';
    window._historyLoaded = true;
  });

  // Load chat history from API
  async function loadHistory() {
    window._historyLoaded = true;
    try {
      const res = await fetch(`${baseUrl}/api/history?sessionId=${sessionId}`);
      const data = await res.json();
      if (data.success && data.messages && data.messages.length > 0) {
        chatMessages.innerHTML = '';
        data.messages.forEach((msg) => {
          appendMessage(msg.role === 'assistant' ? 'assistant' : 'user', msg.content, false);
        });
        scrollToBottom();
      }
    } catch (err) {
      console.error('Failed to load chat history', err);
    }
  }

  // Format Markdown-lite helper
  function formatMarkdown(text) {
    const normalized = String(text).replace(/<\/?strong>|&lt;\/?strong&gt;/gi, '**');

    // Escape HTML to prevent XSS
    const escaped = normalized
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    let formatted = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');

    // Paragraphs & Lists
    const lines = formatted.split('\n');
    let html = '';
    let inList = false;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        html += `<li>${trimmed.substring(2)}</li>`;
      } else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        if (trimmed.length > 0) {
          html += `<p>${trimmed}</p>`;
        }
      }
    });

    if (inList) {
      html += '</ul>';
    }

    return html || `<p>${escaped}</p>`;
  }

  function appendMessage(role, content, animate = true) {
    const div = document.createElement('div');
    div.className = `message ${role}`;
    if (role === 'assistant') {
      div.innerHTML = formatMarkdown(content);
    } else {
      div.textContent = content;
    }
    chatMessages.appendChild(div);
    scrollToBottom();
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // Show Typing Indicator
  let typingEl = null;
  function showTyping() {
    if (typingEl) return;
    typingEl = document.createElement('div');
    typingEl.className = 'typing-indicator';
    typingEl.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    chatMessages.appendChild(typingEl);
    scrollToBottom();
  }

  function hideTyping() {
    if (typingEl) {
      typingEl.remove();
      typingEl = null;
    }
  }

  // Send message
  async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text || isSending) return;

    chatInput.value = '';
    appendMessage('user', text);
    isSending = true;
    sendBtn.disabled = true;
    showTyping();

    try {
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, sessionId }),
      });

      const data = await res.json();
      hideTyping();

      if (res.ok && data.success) {
        appendMessage('assistant', data.reply);
      } else {
        appendMessage('assistant', 'Sorry, I encountered an error processing your request. Please try again.');
      }
    } catch (err) {
      console.error('Chat error:', err);
      hideTyping();
      appendMessage('assistant', 'Network connection error. Please check your connection and try again.');
    } finally {
      isSending = false;
      sendBtn.disabled = false;
      chatInput.focus();
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  });

  // Auto load history on initialization if session exists
  if (sessionId) {
    loadHistory();
  }
})();
