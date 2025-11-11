import { db } from '@/db';
import { addresses } from '@/db/schema';

async function main() {
    const sampleAddresses = [
        // User 1 addresses (user_abc123)
        {
            userId: 'user_abc123',
            locationStreet: 'Traffic Chowk',
            landmark: 'Near City Mall',
            path: 'Main Road',
            houseNumber: 'H-12',
            phone: '984-1234567',
            isDefault: true,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_abc123',
            locationStreet: 'Golpark',
            landmark: 'Opposite Siddhartha Hospital',
            path: 'Side Lane',
            houseNumber: null,
            phone: '984-1234567',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_abc123',
            locationStreet: 'Milanchowk',
            landmark: 'Behind Butwal Multiple Campus',
            path: 'North Entry',
            houseNumber: 'Building A-4',
            phone: '984-1234567',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
        
        // User 2 addresses (user_xyz789)
        {
            userId: 'user_xyz789',
            locationStreet: 'Kalikanagar',
            landmark: 'Near Butwal Bazar',
            path: 'South Gate',
            houseNumber: 'Flat 2B',
            phone: '985-9876543',
            isDefault: true,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_xyz789',
            locationStreet: 'Amarpath',
            landmark: 'Beside Kalika Temple',
            path: 'East Wing',
            houseNumber: 'House 45',
            phone: '985-9876543',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_xyz789',
            locationStreet: 'Devinagar Road',
            landmark: 'Near Rupandehi District Office',
            path: 'West Block',
            houseNumber: null,
            phone: '985-9876543',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_xyz789',
            locationStreet: 'Traffic Chowk',
            landmark: 'Near City Mall',
            path: 'Side Lane',
            houseNumber: 'H-78',
            phone: '985-9876543',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
        
        // User 3 addresses (user_def456)
        {
            userId: 'user_def456',
            locationStreet: 'Golpark',
            landmark: 'Opposite Siddhartha Hospital',
            path: 'Main Road',
            houseNumber: 'Building C-9',
            phone: '986-1122334',
            isDefault: true,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_def456',
            locationStreet: 'Milanchowk',
            landmark: 'Behind Butwal Multiple Campus',
            path: 'South Gate',
            houseNumber: null,
            phone: '986-1122334',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_def456',
            locationStreet: 'Kalikanagar',
            landmark: 'Beside Kalika Temple',
            path: 'North Entry',
            houseNumber: 'Flat 5A',
            phone: '986-1122334',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
        {
            userId: 'user_def456',
            locationStreet: 'Amarpath',
            landmark: 'Near Rupandehi District Office',
            path: 'East Wing',
            houseNumber: 'House 23',
            phone: '986-1122334',
            isDefault: false,
            createdAt: new Date().toISOString(),
        },
    ];

    await db.insert(addresses).values(sampleAddresses);
    
    console.log('✅ Addresses seeder completed successfully');
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});