import { db } from '@/db';
import { users } from '@/db/schema';

async function main() {
    const sampleUsers = [
        {
            name: 'Ram Sharma',
            email: 'ram.sharma@example.com',
            phone: '9841111111',
            password: 'password123',
            createdAt: new Date().toISOString(),
        },
        {
            name: 'Sita Devi',
            email: 'sita.devi@example.com',
            phone: '9841222222',
            password: 'password123',
            createdAt: new Date().toISOString(),
        },
        {
            name: 'Hari Thapa',
            email: 'hari.thapa@example.com',
            phone: '9841333333',
            password: 'password123',
            createdAt: new Date().toISOString(),
        }
    ];

    const insertedUsers = await db.insert(users).values(sampleUsers).returning();
    
    console.log(`✅ Users seeder completed successfully - ${insertedUsers.length} users seeded`);
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});