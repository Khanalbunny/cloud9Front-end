import { db } from '@/db';
import { categories } from '@/db/schema';

async function main() {
    const sampleCategories = [
        {
            name: 'Appetizers',
            slug: 'appetizers',
            description: 'Start your meal with our delicious starters',
            displayOrder: 0,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Main Course',
            slug: 'main-course',
            description: 'Hearty and satisfying main dishes',
            displayOrder: 10,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Desserts',
            slug: 'desserts',
            description: 'Sweet treats to end your meal',
            displayOrder: 20,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Beverages',
            slug: 'beverages',
            description: 'Refreshing drinks and beverages',
            displayOrder: 30,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Snacks',
            slug: 'snacks',
            description: 'Quick bites and light snacks',
            displayOrder: 40,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Soups',
            slug: 'soups',
            description: 'Warm and comforting soups',
            displayOrder: 50,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Salads',
            slug: 'salads',
            description: 'Fresh and healthy salads',
            displayOrder: 60,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Breakfast',
            slug: 'breakfast',
            description: 'Morning favorites and breakfast items',
            displayOrder: 70,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Burgers & Sandwiches',
            slug: 'burgers-sandwiches',
            description: 'Classic burgers and sandwiches',
            displayOrder: 80,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        },
        {
            name: 'Pizza & Pasta',
            slug: 'pizza-pasta',
            description: 'Italian favorites',
            displayOrder: 90,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        }
    ];

    await db.insert(categories).values(sampleCategories);
    
    console.log('✅ Categories seeder completed successfully');
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});