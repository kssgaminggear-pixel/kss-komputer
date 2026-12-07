'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Loader2, PhoneCall, Send, ShieldCheck, X } from 'lucide-react';
import { useContact, useWaTemplates } from '@/components/layout/SiteData';
import { fillWa } from '@/lib/content/wa';
import { drainSseBuffer } from '@/lib/sse';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  /** Hanya untuk UI: balasan sedang dialirkan. */
  streaming?: boolean;
}

const QUICK_PROMPTS = [
  'Rekomendasi PC budget 10 juta',
  'Beda paket vs rakit sendiri',
  'Jasa cleaning / servis',
  'Cara cek pesanan',
];

const GREETING: ChatMessage = {
  role: 'assistant',
  content:
    'Halo, saya KSS CS Agent. Saya aktif 24 jam. Ceritakan budget dan kebutuhan Anda—gaming, desain, office, atau servis—nanti saya arahkan ke paket atau layanan yang paling cocok.',
};

export default function CsPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const contact = useContact();
  const templates = useWaTemplates();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasStreaming, setHasStreaming] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const nextMessages: ChatMessage[] = [
      ...messages.map(({ role, content }) => ({ role, content })),
      { role: 'user', content: trimmed },
    ];
    setMessages(nextMessages);
    setInput('');
    setIsLoading(true);
    setIsOffline(false);
    setHasStreaming(false);

    let received = '';
    let bubbleOpen = false;

    const pushDelta = (chunk: string) => {
      if (!chunk) return;
      received += chunk;
      bubbleOpen = true;
      setHasStreaming(true);
      setMessages((current) => {
        const last = current[current.length - 1];
        if (last?.role === 'assistant' && last.streaming) {
          return [...current.slice(0, -1), { ...last, content: last.content + chunk }];
        }
        return [...current, { role: 'assistant', content: chunk, streaming: true }];
      });
    };

    const closeBubble = () => {
      if (!bubbleOpen) return;
      bubbleOpen = false;
      setMessages((current) => {
        const last = current[current.length - 1];
        if (last?.role === 'assistant' && last.streaming) {
          return [...current.slice(0, -1), { ...last, streaming: false }];
        }
        return current;
      });
    };

    const fallback = (message: string) => {
      setIsOffline(true);
      setMessages((current) => [...current, { role: 'assistant', content: message }]);
    };

    try {
      const response = await fetch('/api/cs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
          stream: true,
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !response.body || !contentType.includes('text/event-stream')) {
        // Fallback: deployment lama atau error sebelum stream dimulai.
        const data = (await response.json().catch(() => null)) as { reply?: string } | null;
        if (response.ok && data?.reply) {
          pushDelta(data.reply);
          closeBubble();
        } else {
          fallback(
            'Koneksi ke CS AI sedang terputus. Anda tetap bisa lanjut ke WhatsApp teknisi KSS untuk respon manual.'
          );
        }
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finished = false;
      let streamError: string | null = null;

      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const { blocks, rest } = drainSseBuffer(buffer);
        buffer = rest;

        for (const block of blocks) {
          if (block.event === 'delta') {
            let payload: { text?: string };
            try {
              payload = JSON.parse(block.data) as { text?: string };
            } catch {
              continue;
            }
            if (typeof payload.text === 'string') pushDelta(payload.text);
          } else if (block.event === 'done') {
            finished = true;
            break;
          } else if (block.event === 'error') {
            let payload: { message?: string };
            try {
              payload = JSON.parse(block.data) as { message?: string };
            } catch {
              payload = {};
            }
            streamError =
              payload.message || 'Koneksi CS AI terputus. Lanjut ke WhatsApp teknisi KSS.';
            finished = true;
            break;
          }
        }
      }

      closeBubble();

      if (streamError) {
        fallback(streamError);
      } else if (!received) {
        fallback('CS AI tidak mengirim balasan. Silakan lanjut ke WhatsApp teknisi KSS.');
      }
    } catch {
      closeBubble();
      fallback(
        received
          ? 'Koneksi terputus sebelum balasan selesai. Lanjut ke WhatsApp teknisi KSS untuk respons manual.'
          : 'CS AI tidak dapat dihubungi saat ini. Silakan lanjut ke WhatsApp teknisi KSS.'
      );
    } finally {
      setIsLoading(false);
      setHasStreaming(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  };

  const waUrl = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(fillWa(templates.general))}`;

  if (!isOpen) return null;

  return (
    <div
          role="dialog"
          aria-label="KSS CS Agent 24 jam"
          className="fixed bottom-20 right-4 z-50 flex h-[min(560px,calc(100dvh-7rem))] w-[calc(100vw-2rem)] max-w-[390px] flex-col overflow-hidden rounded-[20px] border border-line bg-white shadow-sm md:bottom-6 print:hidden"
        >
          {/* Header */}
          <div className="flex items-center gap-2.5 bg-ink px-3.5 py-3 text-white">
            <Image
              src="/images/brand/kss-logo-light.png"
              width={32}
              height={32}
              alt="KSS Komputer"
              className="h-8 w-8 rounded-sm bg-white/10"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold tracking-tight">KSS CS Agent</div>
              <div className="flex items-center gap-1.5 text-micro text-white/80">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                <span>Asisten otomatis · 24 jam</span>
              </div>
            </div>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1 rounded-full bg-white/15 px-1 px-2 text-micro font-bold text-white transition-colors hover:bg-white/25"
            >
              <PhoneCall className="h-3 w-3" />
              WA
            </a>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
              aria-label="Tutup CS Agent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto bg-paper p-3" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-meta leading-relaxed ${
                    message.role === 'user'
                      ? 'bg-ink text-white'
                      : 'border border-line bg-white text-zinc-700'
                  }`}
                >
                  {message.content}
                  {message.streaming && (
                    <span
                      className="ml-0.5 inline-block h-3 w-1.5 animate-pulse rounded-[1px] bg-orange-500 align-middle"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
            ))}

            {isLoading && !hasStreaming && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-meta text-zinc-500">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Mengetik...
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="min-h-9 rounded-full border border-line bg-white px-3 py-1 text-left text-micro font-semibold text-ink transition-colors hover:border-ink"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-zinc-200 bg-white p-2.5">
            <form onSubmit={handleSubmit} className="flex items-end gap-1.5">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={1000}
                placeholder="Tulis pertanyaan Anda..."
                className="max-h-24 min-h-9 flex-1 resize-none rounded-lg border border-line bg-white px-2.5 py-2 text-base text-ink placeholder:text-zinc-500 focus:border-ink focus:outline-none sm:text-xs"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-700 text-white transition-colors hover:bg-orange-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
                aria-label="Kirim pesan"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-micro text-zinc-500">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-emerald-500" />
                Harga part tidak ditampilkan
              </span>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`font-bold transition-colors hover:text-emerald-700 ${
                  isOffline ? 'text-emerald-700' : 'text-zinc-500'
                }`}
              >
                Lanjut ke WhatsApp teknisi
              </a>
            </div>
          </div>
    </div>
  );
}
