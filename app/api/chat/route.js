export async function POST(req) {
  try {
    const { messages, provider = 'openai', apiKey, model, baseUrl, systemPrompt, temperature = 0.7 } = await req.json();

    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'API key diperlukan' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Messages harus berupa array yang tidak kosong' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const isAnthropic = provider === 'anthropic';
    let targetUrl;
    let headers;
    let body;

    if (isAnthropic) {
      const cleanBase = (baseUrl || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
      targetUrl = cleanBase.endsWith('/messages') ? cleanBase : `${cleanBase}/messages`;
      headers = {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      };

      // Anthropic requires user/assistant alternation and separate system field
      const formattedMessages = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role, content: m.content }));

      body = JSON.stringify({
        model: model || 'claude-3-5-sonnet-20241022',
        messages: formattedMessages,
        max_tokens: 4096,
        stream: true,
        ...(systemPrompt ? { system: systemPrompt } : {}),
      });
    } else {
      // OpenAI / xAI (Grok) / Custom OpenAI-compatible
      let defaultBase = 'https://api.openai.com/v1';
      if (provider === 'xai') defaultBase = 'https://api.x.ai/v1';

      const cleanBase = (baseUrl || defaultBase).replace(/\/+$/, '');
      targetUrl = cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`;

      headers = {
        Authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      };

      const formattedMessages = systemPrompt
        ? [{ role: 'system', content: systemPrompt }, ...messages.filter((m) => m.role !== 'system')]
        : messages;

      body = JSON.stringify({
        model: model || (provider === 'xai' ? 'grok-beta' : 'gpt-4o'),
        messages: formattedMessages,
        stream: true,
        temperature: Number(temperature) ?? 0.7,
      });
    }

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body,
    });

    if (!res.ok) {
      const errText = await res.text();
      let errMsg = `Upstream error ${res.status}: ${res.statusText}`;
      try {
        const parsed = JSON.parse(errText);
        errMsg = parsed.error?.message || parsed.message || errMsg;
      } catch {
        if (errText) errMsg = errText;
      }
      return new Response(JSON.stringify({ error: errMsg }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    // ponytail: custom transform parses Anthropic and OpenAI SSE into raw text stream. Upgrade when binary/tool use needed.
    const readableStream = new ReadableStream({
      async start(controller) {
        const reader = res.body.getReader();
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

              if (isAnthropic) {
                if (trimmed.startsWith('data: ')) {
                  const dataStr = trimmed.slice(6);
                  if (dataStr === '[DONE]') continue;
                  try {
                    const json = JSON.parse(dataStr);
                    if (json.type === 'content_block_delta' && json.delta?.text) {
                      controller.enqueue(encoder.encode(json.delta.text));
                    }
                  } catch {}
                }
              } else {
                if (trimmed.startsWith('data: ')) {
                  const dataStr = trimmed.slice(6);
                  if (dataStr === '[DONE]') continue;
                  try {
                    const json = JSON.parse(dataStr);
                    const content = json.choices?.[0]?.delta?.content;
                    if (content) {
                      controller.enqueue(encoder.encode(content));
                    }
                  } catch {}
                }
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
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Transfer-Encoding': 'chunked',
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
