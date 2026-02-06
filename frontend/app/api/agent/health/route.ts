import { NextResponse } from 'next/server';

// Support both unified (MODAL_API_URL) and individual (MODAL_HEALTH_URL) endpoints
const MODAL_URL = process.env.MODAL_HEALTH_URL || (process.env.MODAL_API_URL ? `${process.env.MODAL_API_URL}/health` : null);

export async function GET() {
  if (!MODAL_URL) {
    return NextResponse.json(
      { status: 'error', error: 'MODAL_HEALTH_URL or MODAL_API_URL is not configured' },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(MODAL_URL, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { status: 'error', error: `Modal API error: ${response.status} - ${errorText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error checking Modal health:', error);
    return NextResponse.json(
      { status: 'error', error: 'Failed to connect to Modal backend' },
      { status: 500 }
    );
  }
}
