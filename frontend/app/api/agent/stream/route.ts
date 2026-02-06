import { NextRequest } from 'next/server';
import { Agent, fetch as undiciFetch } from 'undici';

const MODAL_URL = process.env.MODAL_STREAM_URL || (process.env.MODAL_API_URL ? `${process.env.MODAL_API_URL}/ask/stream` : null);

const agent = new Agent({
  connectTimeout: 300 * 1000,  
  bodyTimeout: 0,             
  headersTimeout: 600 * 1000,
});

export async function POST(request: NextRequest) {
  if (!MODAL_URL) {
    return new Response(
      JSON.stringify({ success: false, error: 'MODAL_STREAM_URL or MODAL_API_URL is not configured' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await request.json();
    
    const response = await undiciFetch(MODAL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        question: body.question,
        thread_id: body.thread_id ?? 'default',
        debug: body.debug ?? false,
        attachments: body.attachments ?? null,
      }),
      dispatcher: agent,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({ success: false, error: `Modal API error: ${response.status} - ${errorText}` }),
        { status: response.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(response.body as unknown as BodyInit, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    console.error('Error proxying stream to Modal:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to connect to Modal backend for streaming' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
