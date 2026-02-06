import { NextRequest } from 'next/server';

const MODAL_URL = process.env.MODAL_API_URL ? `${process.env.MODAL_API_URL}/upload` : null;

export async function POST(request: NextRequest) {
  if (!MODAL_URL) {
    return new Response(
      JSON.stringify({ success: false, error: 'MODAL_API_URL is not configured' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const formData = await request.formData();
    
    const response = await fetch(MODAL_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({ success: false, error: `Upload failed: ${response.status} - ${errorText}` }),
        { status: response.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    return new Response(JSON.stringify(data), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error proxying upload to Modal:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to upload file' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

