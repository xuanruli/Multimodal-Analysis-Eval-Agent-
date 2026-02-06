import { NextRequest, NextResponse } from 'next/server';

const MODAL_API_URL = process.env.MODAL_API_URL;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  if (!MODAL_API_URL) {
    return NextResponse.json(
      { error: 'MODAL_API_URL is not configured' },
      { status: 500 }
    );
  }

  const { path } = await params;
  const imagePath = path.join('/');
  
  const threadId = request.nextUrl.searchParams.get('thread_id');

  try {
    let url = `${MODAL_API_URL}/images/${imagePath}`;
    if (threadId) {
      url += `?thread_id=${encodeURIComponent(threadId)}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Image not found: ${imagePath}` },
        { status: response.status }
      );
    }

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const imageBuffer = await response.arrayBuffer();

    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (error) {
    console.error('Error fetching image from Modal:', error);
    return NextResponse.json(
      { error: 'Failed to fetch image from backend' },
      { status: 500 }
    );
  }
}

