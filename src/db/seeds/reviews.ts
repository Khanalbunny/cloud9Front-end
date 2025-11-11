import { db } from '@/db';
import { reviews, user } from '@/db/schema';
import { sql } from 'drizzle-orm';

async function main() {
    // First, get actual user IDs from the database
    const existingUsers = await db.select({ id: user.id }).from(user).limit(10);
    
    // If no users exist, create sample user IDs that match Better Auth format
    const userIds = existingUsers.length > 0 
        ? existingUsers.map(u => u.id)
        : [
            'user_01h4kxt2e8z9y3b1n7m6q5w8r4',
            'user_01h4kxt2e8z9y3b1n7m6q5w8r5',
            'user_01h4kxt2e8z9y3b1n7m6q5w8r6',
            'user_01h4kxt2e8z9y3b1n7m6q5w8r7',
            'user_01h4kxt2e8z9y3b1n7m6q5w8r8'
        ];

    const now = new Date();
    
    // Helper function to get date N days ago
    const daysAgo = (days: number) => {
        return new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
    };

    const sampleReviews = [
        // 5-star reviews (9 total - 40%)
        {
            userId: userIds[0],
            menuItemId: 1,
            orderId: 1,
            rating: 5,
            comment: 'Absolutely delicious! Best momos in town.',
            createdAt: daysAgo(2),
            updatedAt: daysAgo(2),
        },
        {
            userId: userIds[1],
            menuItemId: 3,
            orderId: 2,
            rating: 5,
            comment: 'Amazing taste and quick service.',
            createdAt: daysAgo(5),
            updatedAt: daysAgo(5),
        },
        {
            userId: userIds[2],
            menuItemId: 5,
            orderId: 3,
            rating: 5,
            comment: 'Highly recommended!',
            createdAt: daysAgo(7),
            updatedAt: daysAgo(7),
        },
        {
            userId: userIds[0],
            menuItemId: 8,
            orderId: 4,
            rating: 5,
            comment: 'Perfect portion size and great flavor.',
            createdAt: daysAgo(10),
            updatedAt: daysAgo(10),
        },
        {
            userId: userIds[3],
            menuItemId: 12,
            orderId: 5,
            rating: 5,
            comment: null,
            createdAt: daysAgo(12),
            updatedAt: daysAgo(12),
        },
        {
            userId: userIds[1],
            menuItemId: 15,
            orderId: 6,
            rating: 5,
            comment: 'Outstanding quality and presentation!',
            createdAt: daysAgo(14),
            updatedAt: daysAgo(14),
        },
        {
            userId: userIds[4],
            menuItemId: 17,
            orderId: 7,
            rating: 5,
            comment: 'Will definitely order again. Loved it!',
            createdAt: daysAgo(16),
            updatedAt: daysAgo(16),
        },
        {
            userId: userIds[2],
            menuItemId: 19,
            orderId: 8,
            rating: 5,
            comment: null,
            createdAt: daysAgo(18),
            updatedAt: daysAgo(18),
        },
        {
            userId: userIds[3],
            menuItemId: 2,
            orderId: 9,
            rating: 5,
            comment: 'Exceeded my expectations. Simply perfect!',
            createdAt: daysAgo(20),
            updatedAt: daysAgo(20),
        },

        // 4-star reviews (7 total - 30%)
        {
            userId: userIds[4],
            menuItemId: 4,
            orderId: 10,
            rating: 4,
            comment: 'Very good but a bit spicy for me.',
            createdAt: daysAgo(3),
            updatedAt: daysAgo(3),
        },
        {
            userId: userIds[0],
            menuItemId: 6,
            orderId: 1,
            rating: 4,
            comment: 'Great food, delivery was slightly late.',
            createdAt: daysAgo(6),
            updatedAt: daysAgo(6),
        },
        {
            userId: userIds[1],
            menuItemId: 9,
            orderId: 2,
            rating: 4,
            comment: 'Tasty but could use more filling.',
            createdAt: daysAgo(8),
            updatedAt: daysAgo(8),
        },
        {
            userId: userIds[2],
            menuItemId: 11,
            orderId: 3,
            rating: 4,
            comment: 'Good quality, will order again.',
            createdAt: daysAgo(11),
            updatedAt: daysAgo(11),
        },
        {
            userId: userIds[3],
            menuItemId: 13,
            orderId: 4,
            rating: 4,
            comment: null,
            createdAt: daysAgo(13),
            updatedAt: daysAgo(13),
        },
        {
            userId: userIds[4],
            menuItemId: 16,
            orderId: 5,
            rating: 4,
            comment: 'Pretty good overall. Minor improvements needed.',
            createdAt: daysAgo(17),
            updatedAt: daysAgo(17),
        },
        {
            userId: userIds[0],
            menuItemId: 18,
            orderId: 6,
            rating: 4,
            comment: 'Nice taste but packaging could be better.',
            createdAt: daysAgo(22),
            updatedAt: daysAgo(22),
        },

        // 3-star reviews (4 total - 20%)
        {
            userId: userIds[1],
            menuItemId: 7,
            orderId: 7,
            rating: 3,
            comment: 'Average taste, nothing special.',
            createdAt: daysAgo(4),
            updatedAt: daysAgo(4),
        },
        {
            userId: userIds[2],
            menuItemId: 10,
            orderId: 8,
            rating: 3,
            comment: 'Decent food but portion was small.',
            createdAt: daysAgo(9),
            updatedAt: daysAgo(9),
        },
        {
            userId: userIds[3],
            menuItemId: 14,
            orderId: 9,
            rating: 3,
            comment: 'Okay for the price.',
            createdAt: daysAgo(15),
            updatedAt: daysAgo(15),
        },
        {
            userId: userIds[4],
            menuItemId: 1,
            orderId: 10,
            rating: 3,
            comment: 'Food was cold when delivered.',
            createdAt: daysAgo(21),
            updatedAt: daysAgo(21),
        },

        // 2-star reviews (1 total)
        {
            userId: userIds[0],
            menuItemId: 3,
            orderId: 1,
            rating: 2,
            comment: 'Not what I expected, disappointing.',
            createdAt: daysAgo(25),
            updatedAt: daysAgo(25),
        },

        // 1-star reviews (1 total)
        {
            userId: userIds[1],
            menuItemId: 5,
            orderId: 2,
            rating: 1,
            comment: 'Terrible experience, will not order again.',
            createdAt: daysAgo(28),
            updatedAt: daysAgo(28),
        },
    ];

    await db.insert(reviews).values(sampleReviews);
    
    console.log('✅ Reviews seeder completed successfully');
    console.log(`   - Inserted ${sampleReviews.length} reviews`);
    console.log(`   - 5-star: 9 reviews (40%)`);
    console.log(`   - 4-star: 7 reviews (30%)`);
    console.log(`   - 3-star: 4 reviews (20%)`);
    console.log(`   - 2-star: 1 review (5%)`);
    console.log(`   - 1-star: 1 review (5%)`);
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});