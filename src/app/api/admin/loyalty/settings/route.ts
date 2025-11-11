import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { loyaltySettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'UNAUTHORIZED' 
      }, { status: 401 });
    }

    // Admin authorization check
    if (!user.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    // Fetch all loyalty settings
    const settings = await db.select()
      .from(loyaltySettings)
      .orderBy(loyaltySettings.settingKey);

    // Transform to key-value pairs for easier frontend consumption
    const settingsMap = settings.reduce((acc, setting) => {
      acc[setting.settingKey] = {
        value: setting.settingValue,
        description: setting.description,
        updatedAt: setting.updatedAt
      };
      return acc;
    }, {} as Record<string, { value: string; description: string | null; updatedAt: string }>);

    return NextResponse.json({
      settings: settingsMap,
      rawSettings: settings
    }, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_ERROR'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Authentication check
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'UNAUTHORIZED' 
      }, { status: 401 });
    }

    // Admin authorization check
    if (!user.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const { settings } = body;

    // Validate settings field
    if (!settings || typeof settings !== 'object') {
      return NextResponse.json({ 
        error: 'Settings object is required',
        code: 'INVALID_SETTINGS' 
      }, { status: 400 });
    }

    // Validate at least one setting is provided
    const settingKeys = Object.keys(settings);
    if (settingKeys.length === 0) {
      return NextResponse.json({ 
        error: 'At least one setting must be provided',
        code: 'NO_SETTINGS_PROVIDED' 
      }, { status: 400 });
    }

    const now = new Date().toISOString();
    const updatedSettings = [];

    // Update or insert each setting
    for (const key of settingKeys) {
      const value = settings[key];

      // Validate value
      if (value === undefined || value === null) {
        return NextResponse.json({ 
          error: `Invalid value for setting: ${key}`,
          code: 'INVALID_SETTING_VALUE' 
        }, { status: 400 });
      }

      // Convert value to string
      const stringValue = typeof value === 'string' ? value : String(value);

      // Check if setting exists
      const existingSetting = await db.select()
        .from(loyaltySettings)
        .where(eq(loyaltySettings.settingKey, key))
        .limit(1);

      if (existingSetting.length > 0) {
        // Update existing setting
        const updated = await db.update(loyaltySettings)
          .set({
            settingValue: stringValue,
            updatedAt: now
          })
          .where(eq(loyaltySettings.settingKey, key))
          .returning();

        updatedSettings.push(updated[0]);
      } else {
        // Insert new setting
        const inserted = await db.insert(loyaltySettings)
          .values({
            settingKey: key,
            settingValue: stringValue,
            description: null,
            updatedAt: now
          })
          .returning();

        updatedSettings.push(inserted[0]);
      }
    }

    return NextResponse.json({
      success: true,
      message: `${updatedSettings.length} setting(s) updated`,
      updatedSettings
    }, { status: 200 });

  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_ERROR'
    }, { status: 500 });
  }
}