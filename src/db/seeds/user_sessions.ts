import { db } from '@/db';
import { userSessions, user } from '@/db/schema';
import { eq } from 'drizzle-orm';

async function main() {
    // First, fetch actual user IDs from the database
    const existingUsers = await db.select({ id: user.id }).from(user).limit(5);
    
    if (existingUsers.length === 0) {
        console.log('⚠️ No users found in database. Please seed users first.');
        return;
    }

    const userIds = existingUsers.map(u => u.id);
    console.log(`📊 Found ${userIds.length} users. Generating sessions...`);

    // Helper function to get random date within last 30 days
    const getRandomDateInLast30Days = () => {
        const now = new Date();
        const daysAgo = Math.floor(Math.random() * 30);
        const date = new Date(now);
        date.setDate(date.getDate() - daysAgo);
        return date;
    };

    // Helper function to get random user ID
    const getRandomUserId = () => userIds[Math.floor(Math.random() * userIds.length)];

    // Generate 24 session records
    const sampleSessions = [
        // Desktop sessions (60% = 14 sessions)
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'desktop',
            deviceModel: 'MacBook Pro',
            startTime: new Date('2024-12-15T09:30:00Z'),
            endTime: new Date('2024-12-15T10:05:00Z'),
            duration: 2100,
            pagesVisited: 12,
            ordersPlaced: 1,
            createdAt: new Date('2024-12-15T09:30:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Firefox 121.0',
            device: 'desktop',
            deviceModel: 'Windows PC',
            startTime: new Date('2024-12-18T14:20:00Z'),
            endTime: new Date('2024-12-18T14:38:00Z'),
            duration: 1080,
            pagesVisited: 8,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-18T14:20:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'desktop',
            deviceModel: 'Windows PC',
            startTime: new Date('2024-12-20T11:15:00Z'),
            endTime: new Date('2024-12-20T11:42:00Z'),
            duration: 1620,
            pagesVisited: 15,
            ordersPlaced: 2,
            createdAt: new Date('2024-12-20T11:15:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Edge 119.0',
            device: 'desktop',
            deviceModel: 'Windows PC',
            startTime: new Date('2024-12-22T16:45:00Z'),
            endTime: null,
            duration: 0,
            pagesVisited: 5,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-22T16:45:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'desktop',
            deviceModel: 'MacBook Pro',
            startTime: new Date('2024-12-23T10:00:00Z'),
            endTime: new Date('2024-12-23T10:25:00Z'),
            duration: 1500,
            pagesVisited: 10,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-23T10:00:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'desktop',
            deviceModel: 'iMac',
            startTime: new Date('2024-12-25T13:30:00Z'),
            endTime: new Date('2024-12-25T14:10:00Z'),
            duration: 2400,
            pagesVisited: 14,
            ordersPlaced: 1,
            createdAt: new Date('2024-12-25T13:30:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Firefox 121.0',
            device: 'desktop',
            deviceModel: 'MacBook Pro',
            startTime: new Date('2024-12-27T09:15:00Z'),
            endTime: new Date('2024-12-27T09:28:00Z'),
            duration: 780,
            pagesVisited: 6,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-27T09:15:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'desktop',
            deviceModel: 'Windows PC',
            startTime: new Date('2024-12-28T15:00:00Z'),
            endTime: null,
            duration: 0,
            pagesVisited: 3,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-28T15:00:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Edge 119.0',
            device: 'desktop',
            deviceModel: 'Windows PC',
            startTime: new Date('2024-12-29T11:30:00Z'),
            endTime: new Date('2024-12-29T12:15:00Z'),
            duration: 2700,
            pagesVisited: 13,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-29T11:30:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'desktop',
            deviceModel: 'iMac',
            startTime: new Date('2024-12-30T14:20:00Z'),
            endTime: new Date('2024-12-30T14:35:00Z'),
            duration: 900,
            pagesVisited: 7,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-30T14:20:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'desktop',
            deviceModel: 'MacBook Pro',
            startTime: new Date('2025-01-02T10:45:00Z'),
            endTime: new Date('2025-01-02T11:12:00Z'),
            duration: 1620,
            pagesVisited: 11,
            ordersPlaced: 1,
            createdAt: new Date('2025-01-02T10:45:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Firefox 121.0',
            device: 'desktop',
            deviceModel: 'Windows PC',
            startTime: new Date('2025-01-05T16:00:00Z'),
            endTime: new Date('2025-01-05T16:18:00Z'),
            duration: 1080,
            pagesVisited: 9,
            ordersPlaced: 0,
            createdAt: new Date('2025-01-05T16:00:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'desktop',
            deviceModel: 'iMac',
            startTime: new Date('2025-01-08T12:30:00Z'),
            endTime: null,
            duration: 0,
            pagesVisited: 4,
            ordersPlaced: 0,
            createdAt: new Date('2025-01-08T12:30:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'desktop',
            deviceModel: 'MacBook Pro',
            startTime: new Date('2025-01-10T09:00:00Z'),
            endTime: new Date('2025-01-10T09:32:00Z'),
            duration: 1920,
            pagesVisited: 12,
            ordersPlaced: 0,
            createdAt: new Date('2025-01-10T09:00:00Z'),
        },

        // Mobile sessions (30% = 7 sessions)
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'mobile',
            deviceModel: 'iPhone 14',
            startTime: new Date('2024-12-16T18:30:00Z'),
            endTime: new Date('2024-12-16T18:45:00Z'),
            duration: 900,
            pagesVisited: 5,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-16T18:30:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'mobile',
            deviceModel: 'Samsung Galaxy S23',
            startTime: new Date('2024-12-19T12:15:00Z'),
            endTime: new Date('2024-12-19T12:28:00Z'),
            duration: 780,
            pagesVisited: 6,
            ordersPlaced: 1,
            createdAt: new Date('2024-12-19T12:15:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'mobile',
            deviceModel: 'iPhone 15',
            startTime: new Date('2024-12-24T20:00:00Z'),
            endTime: new Date('2024-12-24T20:22:00Z'),
            duration: 1320,
            pagesVisited: 8,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-24T20:00:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'mobile',
            deviceModel: 'Samsung Galaxy S22',
            startTime: new Date('2024-12-26T13:45:00Z'),
            endTime: null,
            duration: 0,
            pagesVisited: 2,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-26T13:45:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'mobile',
            deviceModel: 'iPhone 13',
            startTime: new Date('2025-01-01T19:30:00Z'),
            endTime: new Date('2025-01-01T19:50:00Z'),
            duration: 1200,
            pagesVisited: 7,
            ordersPlaced: 0,
            createdAt: new Date('2025-01-01T19:30:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'mobile',
            deviceModel: 'Samsung Galaxy S21',
            startTime: new Date('2025-01-04T11:00:00Z'),
            endTime: new Date('2025-01-04T11:15:00Z'),
            duration: 900,
            pagesVisited: 5,
            ordersPlaced: 1,
            createdAt: new Date('2025-01-04T11:00:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'mobile',
            deviceModel: 'iPhone 14',
            startTime: new Date('2025-01-07T17:20:00Z'),
            endTime: new Date('2025-01-07T17:42:00Z'),
            duration: 1320,
            pagesVisited: 9,
            ordersPlaced: 0,
            createdAt: new Date('2025-01-07T17:20:00Z'),
        },

        // Tablet sessions (10% = 3 sessions)
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'tablet',
            deviceModel: 'iPad Air',
            startTime: new Date('2024-12-21T15:00:00Z'),
            endTime: new Date('2024-12-21T15:25:00Z'),
            duration: 1500,
            pagesVisited: 10,
            ordersPlaced: 0,
            createdAt: new Date('2024-12-21T15:00:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Chrome 120.0',
            device: 'tablet',
            deviceModel: 'Samsung Tab',
            startTime: new Date('2025-01-03T14:30:00Z'),
            endTime: null,
            duration: 0,
            pagesVisited: 3,
            ordersPlaced: 0,
            createdAt: new Date('2025-01-03T14:30:00Z'),
        },
        {
            userId: getRandomUserId(),
            browser: 'Safari 17.2',
            device: 'tablet',
            deviceModel: 'iPad Pro',
            startTime: new Date('2025-01-09T10:15:00Z'),
            endTime: new Date('2025-01-09T10:42:00Z'),
            duration: 1620,
            pagesVisited: 11,
            ordersPlaced: 2,
            createdAt: new Date('2025-01-09T10:15:00Z'),
        },
    ];

    await db.insert(userSessions).values(sampleSessions);
    
    console.log('✅ User sessions seeder completed successfully');
    console.log(`📊 Generated ${sampleSessions.length} session records`);
    console.log(`👥 Sessions distributed across ${userIds.length} users`);
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});