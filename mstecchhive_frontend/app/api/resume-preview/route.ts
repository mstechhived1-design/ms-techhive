import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const resumeUrl = searchParams.get('url');

  if (!resumeUrl) {
    return NextResponse.json(
      { error: 'Resume URL is required' },
      { status: 400 }
    );
  }

  try {
    // Fetch the PDF from Cloudinary/external URL
    const response = await fetch(resumeUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/pdf',
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch resume' },
        { status: response.status }
      );
    }

    // Get the PDF blob
    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Return the PDF with proper headers for inline display
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="resume.pdf"',
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Error proxying resume:', error);
    return NextResponse.json(
      { error: 'Failed to load resume' },
      { status: 500 }
    );
  }
}

