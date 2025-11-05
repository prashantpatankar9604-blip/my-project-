import { query } from '../server/lib/db.ts';
import { config } from 'dotenv';

// Load environment variables
config();

async function seedData() {
  try {
    // Sample Plants Data
    const plantsData = [
      {
        id: '1',
        name: 'Snake Plant',
        description: 'Easy to care, air-purifying indoor plant',
        price: 29.99,
        category: 'indoor',
        images: JSON.stringify(['snake-plant-1.jpg', 'snake-plant-2.jpg']),
        features: JSON.stringify(['Low maintenance', 'Air purifying', 'Low light tolerant']),
        care_instructions: 'Water every 2-3 weeks, indirect light',
        stock_quantity: 50,
        featured: true,
        trending: true,
        in_stock: true
      },
      {
        id: '2',
        name: 'Monstera Deliciosa',
        description: 'Popular tropical plant with unique split leaves',
        price: 39.99,
        category: 'indoor',
        images: JSON.stringify(['monstera-1.jpg', 'monstera-2.jpg']),
        features: JSON.stringify(['Tropical', 'Statement plant', 'Fast growing']),
        care_instructions: 'Water weekly, bright indirect light',
        stock_quantity: 30,
        featured: true,
        trending: true,
        in_stock: true
      }
    ];

    // Insert sample plants
    for (const plant of plantsData) {
      await query(
        `INSERT INTO plants (id, name, description, price, category, images, features, 
          care_instructions, stock_quantity, featured, trending, in_stock) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        description = VALUES(description),
        price = VALUES(price),
        category = VALUES(category),
        images = VALUES(images),
        features = VALUES(features),
        care_instructions = VALUES(care_instructions),
        stock_quantity = VALUES(stock_quantity),
        featured = VALUES(featured),
        trending = VALUES(trending),
        in_stock = VALUES(in_stock)`,
        [
          plant.id,
          plant.name,
          plant.description,
          plant.price,
          plant.category,
          plant.images,
          plant.features,
          plant.care_instructions,
          plant.stock_quantity,
          plant.featured,
          plant.trending,
          plant.in_stock
        ]
      );
    }

    // Sample Admin User
    const adminUser = {
      id: '1',
      email: 'admin@GaneshNursery.com',
      password_hash: '$2a$12$Q7GX.gNdH0DBd8jHp.R1UOpY.GTjQy7PKJsN0VkxHn3RHqZxnfnK2', // password: admin123
      name: 'Admin User',
      is_active: true,
      is_admin: true
    };

    await query(
      `INSERT INTO users (id, email, password_hash, name, is_active, is_admin)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
      email = VALUES(email),
      password_hash = VALUES(password_hash),
      name = VALUES(name),
      is_active = VALUES(is_active),
      is_admin = VALUES(is_admin)`,
      [
        adminUser.id,
        adminUser.email,
        adminUser.password_hash,
        adminUser.name,
        adminUser.is_active,
        adminUser.is_admin
      ]
    );

    console.log('Sample data seeded successfully!');
  } catch (error) {
    console.error('Error seeding data:', error);
    throw error;
  }
}

// Run the seeding
seedData().catch(console.error);