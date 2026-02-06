import { NextRequest, NextResponse } from 'next/server';

const MODAL_API_URL = process.env.MODAL_API_URL;

export async function POST(request: NextRequest) {
  if (!MODAL_API_URL) {
    return NextResponse.json(
      { error: 'MODAL_API_URL is not configured' },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    
    const response = await fetch(`${MODAL_API_URL}/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || `Export failed: ${response.status}` },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error proxying export to Modal:', error);
    return NextResponse.json(
      { error: 'Failed to connect to Modal backend for export' },
      { status: 500 }
    );
  }
}

