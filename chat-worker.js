// Cloudflare Worker API proxy for the static GitHub Pages chat UI.
// Configure OPENAI_API_KEY as a Worker secret before deploying.
const ALLOWED_ORIGIN = 'https://teslapro29-jpg.github.io';
const MAX_BODY_BYTES = 20_000;

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    if (origin !== ALLOWED_ORIGIN) return new Response('Forbidden', { status: 403 });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);
    if (!env.OPENAI_API_KEY) return json({ error: 'Server API key is not configured.' }, 500, origin);

    const contentLength = Number(request.headers.get('Content-Length') || 0);
    if (contentLength > MAX_BODY_BYTES) return json({ error: 'Request is too large.' }, 413, origin);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON request.' }, 400, origin);
    }

    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 12) {
      return json({ error: 'Send between 1 and 12 messages.' }, 400, origin);
    }
    const messages = body.messages;
    if (messages.some(m => !m || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || !m.content.trim() || m.content.length > 1200)) {
      return json({ error: 'Messages must have a valid role and be at most 1200 characters.' }, 400, origin);
    }

    try {
      const upstream = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || 'gpt-4.1-mini',
          instructions: 'You are the helpful assistant for Hand Control Magic, a browser app that uses a camera to track hand gestures and control visual effects. Answer clearly and concisely. Explain how to start the camera, allow browser camera permission, change modes and colors, draw by pinching in draw mode, and save a snapshot or recording. Do not claim to see the user or access their camera. The chat backend receives only the text messages sent here.',
          input: messages.map(({ role, content }) => ({ role, content })),
          max_output_tokens: 500
        })
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        console.error('OpenAI API returned status', upstream.status);
        return json({ error: 'The AI service could not complete the request. Check Worker logs and API billing.' }, 502, origin);
      }
      const reply = typeof data.output_text === 'string' ? data.output_text.trim() : '';
      if (!reply) return json({ error: 'The AI service returned no text.' }, 502, origin);
      return json({ reply }, 200, origin);
    } catch (error) {
      console.error('Chat request failed:', error);
      return json({ error: 'Could not connect to the AI service.' }, 502, origin);
    }
  }
};
