import { NextRequest, NextResponse } from 'next/server';
import { PDFParse } from 'pdf-parse';
import { supabaseAdmin } from '@/lib/supabase';
import { generateEmbedding } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    // Check admin secret header
		console.log("chunks first");
    const adminSecretHeader = req.headers.get('x-admin-secret');
    const expectedSecret = process.env.ADMIN_SECRET || 'secret-admin-token';

    if (!adminSecretHeader || adminSecretHeader !== expectedSecret) {
      return NextResponse.json({ error: 'Unauthorized: Invalid or missing x-admin-secret' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const rawText = formData.get('text') as string | null;

    let documentText = '';
    let fileName = 'manual-text-input';

    if (file) {
      fileName = file.name;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (file.type === 'application/pdf' || fileName.endsWith('.pdf')) {
        try {
          const parser = new PDFParse({ data: buffer });
          try {
            const pdfData = await parser.getText();
            documentText = pdfData.text;
          } finally {
            await parser.destroy();
          }
        } catch (pdfErr) {
          console.error('PDF parse error:', pdfErr);
          return NextResponse.json({ error: 'Failed to parse PDF file. Ensure it is a valid text PDF.' }, { status: 400 });
        }
      } else {
        documentText = buffer.toString('utf-8');
      }
    } else if (rawText) {
      documentText = rawText;
    } else {
      return NextResponse.json({ error: 'No file or text provided for ingestion' }, { status: 400 });
    }

    if (!documentText.trim()) {
      return NextResponse.json({ error: 'Extracted document content is empty' }, { status: 400 });
    }

    // Chunking logic: ~800 chars chunk size with 150 overlap
    const chunkSize = 800;
    const chunkOverlap = 150;
    const chunks: string[] = [];

    let start = 0;
    while (start < documentText.length) {
      const end = Math.min(start + chunkSize, documentText.length);
      const chunk = documentText.slice(start, end).trim();
      if (chunk.length > 30) {
        chunks.push(chunk);
      }
      start += chunkSize - chunkOverlap;
    }

    if (chunks.length === 0) {
      return NextResponse.json({ error: 'No valid text chunks generated' }, { status: 400 });
    }
		console.log("chunks ",chunks);
    let insertedCount = 0;

    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk);

      const { error: insertError } = await supabaseAdmin.from('documents').insert({
        content: chunk,
        metadata: { source: fileName, length: chunk.length },
        embedding,
      });

      if (insertError) {
        console.error('Supabase insert error:', insertError);
      } else {
        insertedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully ingested ${insertedCount} chunks from ${fileName}`,
      chunksProcessed: chunks.length,
      chunksInserted: insertedCount,
    });
  } catch (error: any) {
    console.error('Ingest API error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const adminSecretHeader = req.headers.get('x-admin-secret');
    const expectedSecret = process.env.ADMIN_SECRET || 'secret-admin-token';

    if (!adminSecretHeader || adminSecretHeader !== expectedSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error, count } = await supabaseAdmin
      .from('documents')
      .select('id, metadata, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, documents: data, totalCount: count });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
