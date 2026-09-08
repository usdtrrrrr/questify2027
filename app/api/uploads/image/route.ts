import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-guard';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  const auth = await requireAuth(['educator', 'admin']);
  if ('error' in auth) return auth.error;

  try {
    const contentType = req.headers.get('content-type') || '';

    // Handle FormData multipart upload
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;

      if (!file) {
        return NextResponse.json({ error: 'No image file uploaded.' }, { status: 400 });
      }

      // Max size limit: 10MB
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: 'File size exceeds 10MB limit.' }, { status: 400 });
      }

      const mime = file.type || '';
      if (!mime.startsWith('image/') && !mime.includes('svg')) {
        return NextResponse.json({ error: 'Only image files (PNG, JPG, WebP, SVG, GIF) are allowed.' }, { status: 400 });
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Attempt to save to public/uploads directory for static serving
      try {
        const publicDir = path.join(process.cwd(), 'public');
        const uploadsDir = path.join(publicDir, 'uploads');

        if (!fs.existsSync(publicDir)) {
          fs.mkdirSync(publicDir, { recursive: true });
        }
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }

        const extension = file.name.split('.').pop()?.toLowerCase() || 'png';
        const sanitizedExt = extension.replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'png';
        const fileName = `img_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${sanitizedExt}`;
        const filePath = path.join(uploadsDir, fileName);

        fs.writeFileSync(filePath, buffer);

        const fileUrl = `/uploads/${fileName}`;
        return NextResponse.json({
          success: true,
          url: fileUrl,
          fileName: file.name,
          size: file.size
        });
      } catch (fsErr) {
        console.warn('Filesystem write failed or ephemeral container, returning base64 data URL fallback:', fsErr);
        const base64Data = buffer.toString('base64');
        const dataUrl = `data:${mime || 'image/png'};base64,${base64Data}`;
        return NextResponse.json({
          success: true,
          url: dataUrl,
          fileName: file.name,
          size: file.size
        });
      }
    }

    // Handle JSON base64 payload
    if (contentType.includes('application/json')) {
      const body = await req.json();
      const { data, mimeType = 'image/png', fileName = 'upload.png' } = body;

      if (!data) {
        return NextResponse.json({ error: 'Missing image data.' }, { status: 400 });
      }

      // If data is already a valid data URL, return it
      if (data.startsWith('data:image/')) {
        return NextResponse.json({
          success: true,
          url: data,
          fileName
        });
      }

      const dataUrl = `data:${mimeType};base64,${data}`;
      return NextResponse.json({
        success: true,
        url: dataUrl,
        fileName
      });
    }

    return NextResponse.json({ error: 'Unsupported Content-Type. Please upload multipart/form-data or application/json.' }, { status: 400 });
  } catch (err: any) {
    console.error('Image upload error:', err);
    return NextResponse.json({ error: err?.message || 'Failed to upload image.' }, { status: 500 });
  }
}
