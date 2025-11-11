import { db } from '@/db';
import { notifications } from '@/db/schema';

async function main() {
    const now = new Date();
    const getRecentDate = (daysAgo: number) => {
        const date = new Date(now);
        date.setDate(date.getDate() - daysAgo);
        return date.toISOString();
    };

    const sampleNotifications = [
        // User 1 - user_abc123
        {
            userId: 'user_abc123',
            title: 'Welcome to Our Restaurant!',
            message: 'Thank you for joining us. Explore our menu and place your first order today!',
            type: 'welcome',
            isRead: false,
            relatedOrderId: null,
            createdAt: getRecentDate(7),
        },
        {
            userId: 'user_abc123',
            title: 'Order Confirmed',
            message: 'Your order #1 has been confirmed and is being prepared.',
            type: 'order_status',
            isRead: true,
            relatedOrderId: 1,
            createdAt: getRecentDate(6),
        },
        {
            userId: 'user_abc123',
            title: 'Out for Delivery',
            message: 'Your order #1 is out for delivery. Expected arrival in 30 minutes.',
            type: 'order_status',
            isRead: true,
            relatedOrderId: 1,
            createdAt: getRecentDate(6),
        },
        {
            userId: 'user_abc123',
            title: 'Order Delivered',
            message: 'Your order #1 has been delivered. Enjoy your meal!',
            type: 'order_status',
            isRead: false,
            relatedOrderId: 1,
            createdAt: getRecentDate(6),
        },
        {
            userId: 'user_abc123',
            title: 'New Menu Items Available',
            message: 'Check out our latest additions to the menu. Fresh and delicious options await!',
            type: 'general',
            isRead: true,
            relatedOrderId: null,
            createdAt: getRecentDate(5),
        },

        // User 2 - user_xyz789
        {
            userId: 'user_xyz789',
            title: 'Welcome Aboard!',
            message: 'We are excited to serve you. Browse our extensive menu and order now.',
            type: 'welcome',
            isRead: false,
            relatedOrderId: null,
            createdAt: getRecentDate(5),
        },
        {
            userId: 'user_xyz789',
            title: 'Order Received',
            message: 'Your order #2 has been received and is being prepared by our chefs.',
            type: 'order_status',
            isRead: true,
            relatedOrderId: 2,
            createdAt: getRecentDate(4),
        },
        {
            userId: 'user_xyz789',
            title: 'Ready for Pickup',
            message: 'Your order #2 is ready for pickup. Please collect it at your convenience.',
            type: 'order_status',
            isRead: true,
            relatedOrderId: 2,
            createdAt: getRecentDate(4),
        },
        {
            userId: 'user_xyz789',
            title: 'Order Confirmed',
            message: 'Your order #3 has been confirmed. Estimated delivery time: 45 minutes.',
            type: 'order_status',
            isRead: false,
            relatedOrderId: 3,
            createdAt: getRecentDate(2),
        },
        {
            userId: 'user_xyz789',
            title: 'Special Weekend Offer',
            message: 'Get 20% off on all orders this weekend. Use code WEEKEND20 at checkout.',
            type: 'general',
            isRead: false,
            relatedOrderId: null,
            createdAt: getRecentDate(3),
        },

        // User 3 - user_def456
        {
            userId: 'user_def456',
            title: 'Welcome to the Family!',
            message: 'Start your culinary journey with us. Place your first order and get a special discount!',
            type: 'welcome',
            isRead: true,
            relatedOrderId: null,
            createdAt: getRecentDate(4),
        },
        {
            userId: 'user_def456',
            title: 'Order Processing',
            message: 'Your order #1 is being prepared with fresh ingredients.',
            type: 'order_status',
            isRead: true,
            relatedOrderId: 1,
            createdAt: getRecentDate(3),
        },
        {
            userId: 'user_def456',
            title: 'Driver Assigned',
            message: 'A driver has been assigned to deliver your order #1. Track your order in real-time.',
            type: 'order_status',
            isRead: true,
            relatedOrderId: 1,
            createdAt: getRecentDate(3),
        },
        {
            userId: 'user_def456',
            title: 'Order Confirmed',
            message: 'Your order #2 has been confirmed. Preparation time: 20 minutes.',
            type: 'order_status',
            isRead: false,
            relatedOrderId: 2,
            createdAt: getRecentDate(1),
        },
        {
            userId: 'user_def456',
            title: 'Loyalty Program Launched',
            message: 'Join our new loyalty program and earn points with every order. Redeem for discounts!',
            type: 'general',
            isRead: true,
            relatedOrderId: null,
            createdAt: getRecentDate(2),
        },
        {
            userId: 'user_def456',
            title: 'New Payment Methods',
            message: 'We now accept digital wallets for faster checkout. Update your payment preferences.',
            type: 'general',
            isRead: false,
            relatedOrderId: null,
            createdAt: getRecentDate(1),
        },
    ];

    await db.insert(notifications).values(sampleNotifications);
    
    console.log('✅ Notifications seeder completed successfully');
}

main().catch((error) => {
    console.error('❌ Seeder failed:', error);
});