import { db } from '@/db';
import { carts } from '@/db/schema';

async function main() {
    const now = new Date().toISOString();
    
    const sampleCarts = [
        // User 1 - user_abc123
        {
            userId: 'user_abc123',
            menuItemId: 1,
            quantity: 2,
            comment: 'Extra spicy please',
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_abc123',
            menuItemId: 5,
            quantity: 1,
            comment: 'No onions',
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_abc123',
            menuItemId: 12,
            quantity: 3,
            comment: null,
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_abc123',
            menuItemId: 8,
            quantity: 1,
            comment: 'Add extra cheese',
            createdAt: now,
            updatedAt: now,
        },
        
        // User 2 - user_xyz789
        {
            userId: 'user_xyz789',
            menuItemId: 3,
            quantity: 4,
            comment: 'Well done',
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_xyz789',
            menuItemId: 7,
            quantity: 2,
            comment: null,
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_xyz789',
            menuItemId: 15,
            quantity: 1,
            comment: 'Mild spice level',
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_xyz789',
            menuItemId: 19,
            quantity: 2,
            comment: null,
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_xyz789',
            menuItemId: 11,
            quantity: 1,
            comment: 'Make it vegetarian',
            createdAt: now,
            updatedAt: now,
        },
        
        // User 3 - user_def456
        {
            userId: 'user_def456',
            menuItemId: 2,
            quantity: 2,
            comment: 'Extra spicy please',
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_def456',
            menuItemId: 9,
            quantity: 1,
            comment: null,
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_def456',
            menuItemId: 14,
            quantity: 3,
            comment: 'No onions',
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_def456',
            menuItemId: 6,
            quantity: 1,
            comment: null,
            createdAt: now,
            updatedAt: now,
        },
        {
            userId: 'user_def456',
            menuItemId: 17,
            quantity: 2,
            comment: 'Add extra cheese',
            createdAt: now,
            updatedAt: now,
        },
    ];

    await db.insert(carts).values(sampleCarts);
    
    console.log('✅ Carts seeder completed successfully');
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});