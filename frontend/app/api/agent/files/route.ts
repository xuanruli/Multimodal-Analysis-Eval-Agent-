import { NextRequest, NextResponse } from 'next/server';

// Support both unified (MODAL_API_URL) and individual (MODAL_FILES_URL) endpoints
const MODAL_URL = process.env.MODAL_FILES_URL || (process.env.MODAL_API_URL ? `${process.env.MODAL_API_URL}/files` : null);

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const threadId = searchParams.get('thread_id');

  let fetchUrl = MODAL_URL;
  if (threadId && MODAL_URL) {
    fetchUrl = `${MODAL_URL}?thread_id=${threadId}`;
  }

  if (!fetchUrl) {
    return NextResponse.json(
      { docs: [], images: [], error: 'MODAL_FILES_URL or MODAL_API_URL is not configured' },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(fetchUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { docs: [], images: [], error: `Modal API error: ${response.status} - ${errorText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching files from Modal:', error);
    return NextResponse.json(
      { docs: [], images: [], error: 'Failed to connect to Modal backend' },
      { status: 500 }
    );
  }
}
