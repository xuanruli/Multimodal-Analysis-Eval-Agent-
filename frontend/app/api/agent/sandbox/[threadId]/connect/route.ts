import { NextRequest, NextResponse } from 'next/server';

export async function GET(
    request: NextRequest,
    { params }: { params: { threadId: string } }
) {
    const { threadId } = params;

    // different from other routes, we need to construct the URL dynamically
    const MODAL_URL = process.env.MODAL_API_URL
        ? `${process.env.MODAL_API_URL}/sandbox/${threadId}/connect`
        : null;

    if (!MODAL_URL) {
        return NextResponse.json(
            { status: 'error', error: 'MODAL_API_URL is not configured' },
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
        console.error('Error connecting to sandbox:', error);
        return NextResponse.json(
            { status: 'error', error: 'Failed to connect to Modal backend' },
            { status: 500 }
        );
    }
}
