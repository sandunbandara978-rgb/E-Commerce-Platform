"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const mongoose_1 = __importDefault(require("mongoose"));
const db_1 = require("../config/db");
const Product_1 = __importDefault(require("../models/Product"));
const Order_1 = __importDefault(require("../models/Order"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
const products = [
    // ── Electronics ─────────────────────────────────────────────────────────────
    {
        name: 'Sony WH-1000XM5 Wireless Headphones',
        description: 'Industry-leading noise canceling with two processors and eight microphones. 30-hour battery life with quick charge. Multipoint connection lets you connect to two devices simultaneously.',
        price: 349.99,
        stock: 42,
        reservedStock: 0,
        category: 'Electronics',
        tags: ['headphones', 'wireless', 'noise-canceling', 'sony', 'bluetooth'],
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500',
    },
    {
        name: 'Apple AirPods Pro (2nd Generation)',
        description: 'Active Noise Cancellation reduces unwanted background noise. Adaptive Transparency lets outside sounds in while reducing loud environmental noise. Personalised Spatial Audio with dynamic head tracking.',
        price: 229.99,
        stock: 78,
        reservedStock: 0,
        category: 'Electronics',
        tags: ['airpods', 'apple', 'wireless', 'earbuds', 'noise-canceling'],
        imageUrl: 'https://images.unsplash.com/photo-1588423771073-b8903fead85b?w=500',
    },
    {
        name: 'Samsung 65" 4K QLED Smart TV',
        description: 'Quantum Dot technology delivers 100% color volume. Real Game Enhancer+ with 144Hz refresh rate. Multi-Voice Assistant supports Alexa, Bixby, and Google Assistant. Slim design with anti-glare screen.',
        price: 1299.99,
        stock: 14,
        reservedStock: 0,
        category: 'Electronics',
        tags: ['tv', 'samsung', '4k', 'qled', 'smart-tv'],
        imageUrl: 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=500',
    },
    {
        name: 'iPad Pro 12.9" M2 Chip (256GB)',
        description: 'M2 chip delivers groundbreaking performance. Liquid Retina XDR display with ProMotion. Thunderbolt / USB 4 port. Compatible with Apple Pencil (2nd gen) and Magic Keyboard.',
        price: 1099.99,
        stock: 23,
        reservedStock: 0,
        category: 'Electronics',
        tags: ['ipad', 'apple', 'tablet', 'm2', 'pro'],
        imageUrl: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=500',
    },
    {
        name: 'Logitech MX Master 3S Mouse',
        description: 'Electromagnetic MagSpeed scroll wheel — nearly silent, incredibly precise. 8K DPI any-surface tracking. Customizable with Logi Options+ app. USB-C charging, 70-day battery life.',
        price: 99.99,
        stock: 156,
        reservedStock: 0,
        category: 'Electronics',
        tags: ['mouse', 'logitech', 'wireless', 'productivity', 'ergonomic'],
        imageUrl: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500',
    },
    // ── Clothing ─────────────────────────────────────────────────────────────────
    {
        name: 'Patagonia Nano Puff Jacket',
        description: 'Warm, incredibly lightweight, compressible, and wind-resistant. Made with PrimaLoft Gold Insulation Eco with 55% recycled content. Fits over midlayers. Stuffs into its own chest pocket.',
        price: 249.99,
        stock: 35,
        reservedStock: 0,
        category: 'Clothing',
        tags: ['jacket', 'patagonia', 'outdoor', 'insulated', 'eco-friendly'],
        imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=500',
    },
    {
        name: 'Levi\'s 512 Slim Taper Jeans',
        description: "The 512 Slim Taper fit sits below the waist, slim through the thigh and tapers to the ankle. Made with flexible denim that moves with you. Available in a variety of washes from light to dark.",
        price: 69.99,
        stock: 204,
        reservedStock: 0,
        category: 'Clothing',
        tags: ['jeans', 'levis', 'denim', 'slim-fit', 'casual'],
        imageUrl: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=500',
    },
    {
        name: 'Nike Air Max 270 Sneakers',
        description: 'The Nike Air Max 270 delivers visible cushioning with the largest heel Air unit yet for an incredibly plush ride. Breathable mesh upper with foam midsole for all-day comfort.',
        price: 149.99,
        stock: 67,
        reservedStock: 0,
        category: 'Clothing',
        tags: ['sneakers', 'nike', 'air-max', 'running', 'casual'],
        imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
    },
    {
        name: 'Champion Reverse Weave Hoodie',
        description: 'The iconic Reverse Weave construction cuts the fleece perpendicular to the selvage, reducing shrinkage in the length. Ribbed side panels improve the fit. Classic Champion logo embroidered on chest.',
        price: 59.99,
        stock: 89,
        reservedStock: 0,
        category: 'Clothing',
        tags: ['hoodie', 'champion', 'fleece', 'casual', 'comfort'],
        imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=500',
    },
    // ── Books ────────────────────────────────────────────────────────────────────
    {
        name: 'Atomic Habits by James Clear',
        description: 'An Easy & Proven Way to Build Good Habits & Break Bad Ones. A comprehensive guide to changing your habits and getting 1% better every day. No. 1 New York Times bestseller with over 15 million copies sold.',
        price: 19.99,
        stock: 312,
        reservedStock: 0,
        category: 'Books',
        tags: ['self-help', 'habits', 'productivity', 'bestseller', 'non-fiction'],
        imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500',
    },
    {
        name: 'The Pragmatic Programmer (20th Anniversary Edition)',
        description: 'One of the most influential books in software development. Covers topics from personal responsibility and career development to architectural design and testing. Essential reading for every developer.',
        price: 49.99,
        stock: 87,
        reservedStock: 0,
        category: 'Books',
        tags: ['programming', 'software-engineering', 'technical', 'career', 'must-read'],
        imageUrl: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=500',
    },
    {
        name: 'Dune by Frank Herbert',
        description: 'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides, who would become the mysterious man known as Muad\'Dib. The most successful science fiction novel ever written.',
        price: 14.99,
        stock: 445,
        reservedStock: 0,
        category: 'Books',
        tags: ['sci-fi', 'classic', 'fiction', 'fantasy', 'adventure'],
        imageUrl: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=500',
    },
    {
        name: 'Designing Data-Intensive Applications',
        description: 'The Big Ideas Behind Reliable, Scalable, and Maintainable Systems by Martin Kleppmann. A deep dive into databases, distributed systems, and data engineering fundamentals.',
        price: 54.99,
        stock: 63,
        reservedStock: 0,
        category: 'Books',
        tags: ['databases', 'distributed-systems', 'technical', 'backend', 'architecture'],
        imageUrl: 'https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=500',
    },
    // ── Home & Garden ─────────────────────────────────────────────────────────────
    {
        name: 'Dyson V15 Detect Cordless Vacuum',
        description: 'Laser Detect technology reveals microscopic dust invisible to the naked eye. HEPA filtration captures 99.99% of particles. LCD screen shows real-time particle count. Up to 60 min run time.',
        price: 749.99,
        stock: 19,
        reservedStock: 0,
        category: 'Home & Garden',
        tags: ['vacuum', 'dyson', 'cordless', 'cleaning', 'smart'],
        imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=500',
    },
    {
        name: 'Instant Pot Duo 7-in-1 (8 Quart)',
        description: 'Replace 7 kitchen appliances: Pressure Cooker, Slow Cooker, Rice Cooker, Sauté Pan, Steamer, Yogurt Maker, and Food Warmer. 13 customizable smart programs. Cooks up to 70% faster.',
        price: 99.99,
        stock: 132,
        reservedStock: 0,
        category: 'Home & Garden',
        tags: ['kitchen', 'instant-pot', 'pressure-cooker', 'cooking', 'appliance'],
        imageUrl: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=500',
    },
    {
        name: 'Philips Hue Starter Kit (4 Bulbs + Bridge)',
        description: 'Control your lights from anywhere with the Hue app. 16 million colors and warm-to-cool white light. Works with Alexa, Google Assistant, and Apple HomeKit. Energy-efficient LED technology.',
        price: 199.99,
        stock: 44,
        reservedStock: 0,
        category: 'Home & Garden',
        tags: ['smart-home', 'lighting', 'philips-hue', 'iot', 'automation'],
        imageUrl: 'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=500',
    },
    // ── Sports & Fitness ──────────────────────────────────────────────────────────
    {
        name: 'Peloton Bike+ (Standard)',
        description: 'Auto-Follow cadence, resistance, and output metrics. Rotating 23.8" HD touchscreen for off-bike workouts. Apple GymKit integration. Access thousands of live and on-demand classes.',
        price: 2495.00,
        stock: 7,
        reservedStock: 0,
        category: 'Sports & Fitness',
        tags: ['exercise-bike', 'peloton', 'fitness', 'smart', 'cycling'],
        imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=500',
    },
    {
        name: 'Gaiam Premium Yoga Mat (6mm)',
        description: 'Extra-thick 6mm foam provides cushioning and support for joints. Textured sticky non-slip surface for improved balance. Lightweight with free yoga strap for easy transport. 68" x 24".',
        price: 34.99,
        stock: 223,
        reservedStock: 0,
        category: 'Sports & Fitness',
        tags: ['yoga', 'mat', 'fitness', 'wellness', 'gaiam'],
        imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=500',
    },
    {
        name: 'Hydro Flask 32oz Wide Mouth Water Bottle',
        description: 'TempShield double-wall vacuum insulation keeps liquids cold for 24 hours and hot for 12 hours. BPA-free and phthalate-free. Dishwasher safe. Flex Cap included. Professional-grade stainless steel.',
        price: 44.99,
        stock: 387,
        reservedStock: 0,
        category: 'Sports & Fitness',
        tags: ['water-bottle', 'hydro-flask', 'insulated', 'outdoor', 'eco-friendly'],
        imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=500',
    },
    {
        name: 'Bowflex SelectTech 552 Adjustable Dumbbells',
        description: 'Each dumbbell adjusts from 5 to 52.5 lbs (in 2.5 lb increments up to 25 lbs, then 5 lb increments). Replaces 15 sets of weights. Molding around the metal plates gives them a durable finish.',
        price: 549.99,
        stock: 28,
        reservedStock: 0,
        category: 'Sports & Fitness',
        tags: ['dumbbells', 'bowflex', 'weights', 'strength-training', 'adjustable'],
        imageUrl: 'https://images.unsplash.com/photo-1616279969965-d85d364cbf42?w=500',
    },
    // ── Limited Stock Item (for testing) ──────────────────────────────────────────
    {
        name: 'Limited Edition Vinyl Record Set',
        description: 'Exclusive collection of 5 classic albums pressed on 180g audiophile-grade vinyl. Each record comes with a numbered certificate of authenticity and a full-color lyric booklet.',
        price: 189.99,
        stock: 3,
        reservedStock: 0,
        category: 'Entertainment',
        tags: ['vinyl', 'music', 'limited-edition', 'collector', 'audiophile'],
        imageUrl: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?w=500',
    },
    // ── Out of stock item ─────────────────────────────────────────────────────────
    {
        name: 'Vintage Camera — Canon AE-1 (Refurbished)',
        description: 'Fully refurbished Canon AE-1 35mm SLR film camera. Shutter has been tested and calibrated. Light seals replaced. Includes standard 50mm f/1.8 lens. A collector\'s dream in pristine condition.',
        price: 299.99,
        stock: 0,
        reservedStock: 0,
        category: 'Electronics',
        tags: ['camera', 'vintage', 'film', 'canon', 'collector'],
        imageUrl: 'https://images.unsplash.com/photo-1516961642265-531546e84af2?w=500',
    },
];
async function seed() {
    console.log('🌱 Starting database seed...\n');
    await (0, db_1.connectDB)();
    try {
        // Clear existing data
        console.log('🗑️  Clearing existing products and orders...');
        await Product_1.default.deleteMany({});
        await Order_1.default.deleteMany({});
        console.log('   ✅ Collections cleared\n');
        // Insert products
        console.log(`📦 Inserting ${products.length} products...`);
        const inserted = await Product_1.default.insertMany(products);
        console.log(`   ✅ ${inserted.length} products inserted\n`);
        // Print summary
        const categories = [...new Set(products.map((p) => p.category))];
        console.log('📊 Seed Summary:');
        console.log(`   Total Products: ${inserted.length}`);
        console.log(`   Categories: ${categories.join(', ')}`);
        console.log(`   Out of Stock: ${products.filter((p) => p.stock === 0).length}`);
        console.log(`   Low Stock (≤5): ${products.filter((p) => p.stock > 0 && p.stock <= 5).length}`);
        const priceStats = products.reduce((acc, p) => ({ min: Math.min(acc.min, p.price), max: Math.max(acc.max, p.price) }), { min: Infinity, max: -Infinity });
        console.log(`   Price Range: Rs. ${priceStats.min} – Rs. ${priceStats.max}\n`);
        console.log('✅ Seed completed successfully!');
    }
    catch (error) {
        console.error('❌ Seed failed:', error);
        throw error;
    }
    finally {
        await mongoose_1.default.connection.close();
        console.log('🔌 Database connection closed.');
    }
}
seed().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=seed.js.map