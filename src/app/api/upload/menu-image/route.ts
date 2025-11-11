import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/auth';

// Validation constants
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const BUCKET_NAME = 'menu-images';

interface UploadResponse {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
}

async function checkAdminAccess(request: NextRequest) {
  const user = await getCurrentUser(request);
  
  if (!user) {
    return { 
      error: NextResponse.json({ 
        success: false,
        error: 'Authentication required',
      }, { status: 401 }),
      user: null
    };
  }

  if (!user.isAdmin) {
    return {
      error: NextResponse.json({
        success: false,
        error: 'Admin access required',
      }, { status: 403 }),
      user: null
    };
  }

  return { error: null, user };
}

export async function POST(request: NextRequest): Promise<NextResponse<UploadResponse>> {
  try {
    // Check admin access
    const { error: authError } = await checkAdminAccess(request);
    if (authError) return authError;

    // Parse FormData
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    // Validate file exists
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate MIME type
    if (!ALLOWED_MIMES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid file type. Allowed: JPG, PNG, WEBP`,
        },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: `File size exceeds 5MB limit` },
        { status: 400 }
      );
    }

    // Sanitize filename and add timestamp
    const sanitized = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    const timestamp = Date.now();
    const filename = `menu-${timestamp}-${sanitized}`;

    // Convert File to ArrayBuffer
    const buffer = await file.arrayBuffer();

    // Upload to Supabase Storage
    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error('Supabase upload error:', error);
      return NextResponse.json(
        { success: false, error: 'Upload failed: ' + error.message },
        { status: 500 }
      );
    }

    // Generate public URL
    const { data: publicUrlData } = supabaseAdmin.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path);

    return NextResponse.json({
      success: true,
      url: publicUrlData.publicUrl,
      path: data.path,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
