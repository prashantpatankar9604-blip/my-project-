import React, { useEffect, useState } from 'react';

export default function ChatBox() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ id: string; text: string; time: number; from: 'user' | 'bot' }[]>([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('chat_messages_v1');
      if (raw) setMessages(JSON.parse(raw));
    } catch (e) {
      console.warn('Failed to read chat messages', e);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('chat_messages_v1', JSON.stringify(messages));
    } catch (e) {
      console.warn('Failed to save chat messages', e);
    }
  }, [messages]);

  function sendMessage() {
    const text = input.trim();
    if (!text) return;
    const id = String(Date.now());
    const msg = { id, text, time: Date.now(), from: 'user' as const };
    setMessages((s) => [...s, msg]);
    setInput('');

    // Simple local bot reply (placeholder)
    setTimeout(() => {
      const reply = {
        id: `${id}-r`,
        text: `Thanks — we received your message. Our team will get back to you shortly.`,
        time: Date.now(),
        from: 'bot' as const
      };
      setMessages((s) => [...s, reply]);
    }, 800);
  }

  return (
    <>
      {/* Floating button */}
      <div className="fixed right-6 bottom-6 z-50 flex flex-col items-end">
        {open && (
          <div className="w-80 md:w-96 bg-white shadow-lg rounded-2xl border border-gray-200 overflow-hidden mb-3">
            <div className="px-4 py-3 bg-primary text-white flex items-center justify-between">
              <div className="font-semibold text-sm">Support Chat</div>
              <button onClick={() => setOpen(false)} className="text-white opacity-90 hover:opacity-100">Close</button>
            </div>
            <div className="p-3 h-64 overflow-auto flex flex-col gap-2" data-testid="chat-window">
              {messages.length === 0 && (
                <div className="text-xs text-muted-foreground">Start the conversation — ask about plants, orders, or care tips.</div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`${m.from === 'user' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-800'} px-3 py-2 rounded-lg max-w-[80%] text-sm`}>{m.text}</div>
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-gray-100">
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
                  placeholder="Write a message..."
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm"
                />
                <button onClick={sendMessage} className="bg-primary text-white px-3 py-2 rounded-lg text-sm">Send</button>
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => setOpen((o) => !o)}
          aria-label="Open chat"
          className="w-14 h-14 rounded-full bg-primary shadow-xl flex items-center justify-center text-white border-2 border-white"
        >
          💬
        </button>
      </div>
    </>
  );
}
