/**
 * Penyedia CS "anthropic": Claude lewat SDK resmi `@anthropic-ai/sdk`.
 *
 * Kunci dibaca SDK dari `ANTHROPIC_API_KEY`; modul ini tidak pernah mencatat
 * atau mengembalikan nilainya. Route `/api/cs` memakai helper ini agar format
 * SSE ke browser sama persis dengan jalur 9Router.
 */
import Anthropic from '@anthropic-ai/sdk';

export const DEFAULT_CS_CLAUDE_MODEL = 'claude-haiku-5-5';
export const CS_CLAUDE_MAX_TOKENS = 4096;

export const CS_REFUSAL_MESSAGE =
  'Maaf, pertanyaan ini belum bisa saya bantu. Silakan hubungi admin KSS lewat WhatsApp agar dibantu langsung.';

export interface CsChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Riwayat klien ke format Messages API: hanya peran user/assistant, dan pesan
 * pertama wajib user (sapaan assistant di awal riwayat dibuang).
 */
export function toClaudeMessages(messages: readonly CsChatMessage[]): Anthropic.MessageParam[] {
  const firstUser = messages.findIndex((message) => message.role === 'user');
  if (firstUser < 0) return [];
  return messages
    .slice(firstUser)
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message) => ({ role: message.role, content: message.content }));
}

export interface ClaudeStreamResult {
  stopReason: Anthropic.StopReason | null;
  model: string;
}

/**
 * Stream Claude yang hanya menghasilkan potongan teks (`text_delta`).
 * Blok thinking dan event lain diabaikan. Nilai kembali berisi stop_reason.
 */
export async function* streamClaudeText(options: {
  model: string;
  system: string;
  messages: Anthropic.MessageParam[];
  signal: AbortSignal;
}): AsyncGenerator<string, ClaudeStreamResult> {
  const client = new Anthropic();
  const stream = client.messages.stream(
    {
      model: options.model,
      max_tokens: CS_CLAUDE_MAX_TOKENS,
      system: options.system,
      messages: options.messages,
      output_config: { effort: 'low' },
    },
    { signal: options.signal }
  );

  let stopReason: Anthropic.StopReason | null = null;
  let model = options.model;
  try {
    for await (const event of stream) {
      if (event.type === 'message_start') {
        model = event.message.model || model;
      } else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield event.delta.text;
      } else if (event.type === 'message_delta') {
        stopReason = event.delta.stop_reason ?? stopReason;
      }
    }
  } finally {
    // Konsumen berhenti lebih awal (batas panjang) atau klien memutus: hentikan permintaan.
    if (stopReason === null) stream.abort();
  }
  return { stopReason, model };
}

export interface CsFailure {
  status: number;
  message: string;
}

/** Galat SDK ke jawaban yang sama dengan jalur 9Router, tanpa detail internal. */
export function classifyClaudeError(error: unknown): CsFailure {
  if (error instanceof Anthropic.AuthenticationError) {
    return { status: 502, message: 'CS AI sedang sibuk. Silakan coba lagi.' };
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { status: 502, message: 'CS AI sedang sibuk. Silakan coba lagi.' };
  }
  // APIConnectionError adalah turunan APIError, jadi diperiksa lebih dulu.
  if (error instanceof Anthropic.APIConnectionError) {
    return { status: 503, message: 'CS AI tidak dapat dihubungi saat ini.' };
  }
  if (error instanceof Anthropic.APIError) {
    return { status: 502, message: 'CS AI sedang sibuk. Silakan coba lagi.' };
  }
  return { status: 503, message: 'CS AI tidak dapat dihubungi saat ini.' };
}

export type ClaudeModelStatus = 'ok' | 'unreachable' | 'unauthorized';

/** Cek gratis: ambil metadata model, tanpa memanggil model (berbayar). */
export async function checkClaudeModel(model: string, timeoutMs: number): Promise<ClaudeModelStatus> {
  try {
    const client = new Anthropic({ maxRetries: 0, timeout: timeoutMs });
    await client.models.retrieve(model);
    return 'ok';
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      return 'unauthorized';
    }
    return 'unreachable';
  }
}
