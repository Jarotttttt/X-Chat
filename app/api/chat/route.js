import { PROVIDERS, getProvider } from '../../../lib/providers.js';

/**
 * Server-side proxy for chat completions.
 *
 * Security model: the browser holds the API key (client-side-first) and posts
 * it here per request purely to avoid CORS; it is never logged or persisted.
 * Only https:// and http:// URLs are allowed; javascript:/data: are rejected.
 * No key ever appears in an error message or URL.
 */

const MAX_MESSAGES = 200;

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

function safeUrl(raw) {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u;
  } catch {
    return null;
  }
}

/** Collapse consecutive same-role messages (required by Anthropic, safe for all). */
function collapseTurns(messages) {
  const out = [];
  for (const m of messages) {
    if (m.role !== 'user' && m.role !== 'assistant') continue;
    if (m.error) continue; // never resend client-side failure markers
    const content = typeof m.content === 'string' ? m.content : '';
    if (!content.trim()) continue;
    const last = out[out.length - 1];
    if (last && last.role === m.role) {
      last.content += `\n\n${content}`;
    } else {
      out.push({ role: m.role, content });
    }
  }
  // Anthropic also requires the first turn to be from the user.
  while (out.length > 0 && out[0].role !== 'user') out.shift();
  return out;
}

export async function POST(req) {
  let apiKey;
  try {
    const body = await req.json();
    apiKey = body.apiKey;
    var {
      messages,
      provider = 'openai',
      model,
      baseUrl,
      systemPrompt,
      temperature = 0.7
    } = body;
  } catch {
    return json(400, { error: 'Invalid JSON body' });
  }

  if (!apiKey) {
    return json(400, { error: 'API key is required. Add one in Settings.' });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return json(400, { error: 'Messages must be a non-empty array' });
  }

  const profile = getProvider(provider);
  const isAnthropic = profile.api === 'anthropic';

  // ---- Build the upstream request -------------------------------------
  let targetUrl;
  let headers;
  let upstreamBody;

  if (isAnthropic) {
    const parsed = safeUrl(baseUrl || profile.defaultBaseUrl);
    if (!parsed) return json(400, { error: 'Invalid or unsafe base URL' });
    const cleanBase = parsed.toString().replace(/\/+$/, '');
    targetUrl = cleanBase.endsWith('/messages') ? cleanBase : `${cleanBase}/messages`;

    headers = {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    };

    const turns = collapseTurns(messages).slice(-MAX_MESSAGES);
    if (turns.length === 0) {
      return json(400, { error: 'No valid messages to send' });
    }

    upstreamBody = JSON.stringify({
      model: model || profile.defaultModel,
      messages: turns,
      max_tokens: 4096,
      stream: true,
      ...(systemPrompt ? { system: systemPrompt } : {})
    });
  } else {
    const parsed = safeUrl(baseUrl || profile.defaultBaseUrl);
    if (!parsed) return json(400, { error: 'Invalid or unsafe base URL' });
    const cleanBase = parsed.toString().replace(/\/+$/, '');
    targetUrl = cleanBase.endsWith('/chat/completions')
      ? cleanBase
      : `${cleanBase}/chat/completions`;

    headers = {
      Authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json'
    };

    const turns = collapseTurns(messages).slice(-MAX_MESSAGES);
    if (turns.length === 0) {
      return json(400, { error: 'No valid messages to send' });
    }

    const temp = Number(temperature);
    const formatted = systemPrompt
      ? [{ role: 'system', content: systemPrompt }, ...turns]
      : turns;

    upstreamBody = JSON.stringify({
      model: model || profile.defaultModel,
      messages: formatted,
      stream: true,
      ...(Number.isFinite(temp) ? { temperature: temp } : {})
    });
  }

  // ---- Forward abort so "Stop" cancels the upstream request too --------
  const upstream = await fetch(targetUrl, {
    method: 'POST',
    headers,
    body: upstreamBody,
    signal: req.signal
  }).catch((err) => {
    if (err?.name === 'AbortError') throw err;
    return { failed: true, err };
  });

  if (upstream.failed) {
    const reason = upstream.err?.cause?.code || upstream.err?.message || 'network error';
    return json(502, {
      error: `Could not reach ${profile.name} (${reason}). Check the base URL, your connection, and that the local server is running.`
    });
  }

  if (!upstream.ok) {
    const errText = await upstream.text().catch(() => '');
    let errMsg = `${profile.name} returned ${upstream.status}: ${upstream.statusText}`;
    try {
      const parsed = JSON.parse(errText);
      errMsg = parsed.error?.message || parsed.message || errMsg;
    } catch {
      if (errText && errText.length < 300) errMsg = errText;
    }
    // Status-specific hints the user can act on.
    let hint = '';
    if (upstream.status === 401) hint = ' Your API key looks invalid or expired.';
    if (upstream.status === 403) hint = ' This key may not have access to that model.';
    if (upstream.status === 429) hint = ' Rate limit or quota exceeded; try again shortly.';
    if (upstream.status === 404) hint = ' Model or endpoint not found; check the model id.';
    return json(upstream.status, { error: `${errMsg}.${hint}`.replace(/\.\.$/, '.') });
  }

  // ---- Translate upstream SSE into a plain text stream -----------------
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const readableStream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body.getReader();
      let buffer = '';
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(':')) continue;
            if (!trimmed.startsWith('data: ')) continue;
            const dataStr = trimmed.slice(6);
            if (dataStr === '[DONE]') continue;
            try {
              const json = JSON.parse(dataStr);
              if (isAnthropic) {
                if (json.type === 'content_block_delta' && json.delta?.text) {
                  controller.enqueue(encoder.encode(json.delta.text));
                }
              } else {
                const content = json.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              }
            } catch {
              /* partial JSON line; keep buffering */
            }
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      } finally {
        reader.releaseLock();
      }
    },
    cancel() {
      upstream.body?.cancel?.();
    }
  });

  return new Response(readableStream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

// App Router route handlers are externally resolved by default (streaming).
