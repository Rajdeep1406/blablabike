import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

/**
 * @swagger
 * /api/upload:
 *   post:
 *     summary: Image upload karo
 *     description: |
 *       Profile photo ya koi bhi image upload karo.
 *       Max size: 2MB. Sirf image files allowed hain.
 *       Response mein public URL milta hai (/uploads/filename).
 *     tags: [Upload]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Image file (max 2MB)
 *     responses:
 *       201:
 *         description: File uploaded, URL return hoti hai
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 url:
 *                   type: string
 *                   example: /uploads/1711452000000-123456789.jpg
 *       400:
 *         description: No file, size exceeded, ya non-image file
 *       500:
 *         description: Upload failed
 */
export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file received.' }, { status: 400 });
    }

    // Server-side size validation: 2MB limit (2 * 1024 * 1024 bytes)
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: 'File exceeds 2MB limit.' }, { status: 400 });
    }

    // Only allow images
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Only image files are allowed.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    
    // Create unique filename
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const originalExt = path.extname(file.name);
    const filename = `${uniqueSuffix}${originalExt}`;

    // Define upload directory (public/uploads so it can be served statically)
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');

    // Ensure directory exists
    try {
      await mkdir(uploadDir, { recursive: true });
    } catch (e) {
      console.log('Upload directory exists or cannot be created:', e);
    }

    const filepath = path.join(uploadDir, filename);

    // Save the file
    await writeFile(filepath, buffer);

    // Return the public URL for the file
    return NextResponse.json({ 
      message: 'File uploaded successfully',
      url: `/uploads/${filename}` 
    }, { status: 201 });

  } catch (error) {
    console.error('File upload error:', error);
    return NextResponse.json({ error: 'Failed to upload file.' }, { status: 500 });
  }
}
