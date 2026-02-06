import { NextResponse } from 'next/server';

const MODAL_URL = process.env.MODAL_API_URL;

export async function GET() {
  if (!MODAL_URL) {
    return NextResponse.json(
      { error: 'MODAL_API_URL is not configured' },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(`${MODAL_URL}/config`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Backend returned ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Config fetch failed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch backend config' },
      { status: 500 }
    );
  }
}

