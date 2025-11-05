import mysql from 'mysql2/promise';
import bcryptjs from 'bcryptjs';
import { randomUUID } from 'crypto';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

dotenv.config();

// Get current file's directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function initDb() {
  const pool = await mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3307'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'greenheaven',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  return pool;
}

async function runMigration() {
  try {
    const pool = await initDb();
    const conn = await pool.getConnection();

    // Sample plants (includes Indian rare plants)
    const samplePlants = [
      {
        id: 'monstera-deliciosa',
        name: 'Monstera Deliciosa',
        description: 'The iconic Swiss cheese plant, popular worldwide for its dramatic split leaves and indoor-friendly nature.',
        price: 899.0,
        original_price: 1099.0,
        category: 'indoor',
        images: JSON.stringify(['https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800']),
        stock_quantity: 30,
        features: JSON.stringify(['Split leaves','Air purifying']),
        care_level: 'Easy',
        sunlight_requirement: 'Medium',
        watering_frequency: 'Medium',
        pet_friendly: 0,
        low_maintenance: 1,
        rating: 4.8,
        review_count: 567,
        featured: 1,
        trending: 1,
        is_new: 0,
        in_stock: 1
      },

      {
        id: 'strobilanthes-kunthiana-neelakurinji',
        name: 'Neelakurinji (Strobilanthes kunthiana)',
        description: 'A rare shrub of the Western Ghats known for its mass flowering every 12 years. Endemic to high-altitude grasslands in South India.',
        price: 2499.0,
        original_price: 2999.0,
        category: 'rare',
        images: JSON.stringify([
          'https://upload.wikimedia.org/wikipedia/commons/0/03/Strobilanthes_kunthianus02.jpg'
        ]),
        stock_quantity: 5,
        features: JSON.stringify(['Mass flowering', 'Western Ghats endemic']),
        care_level: 'Hard',
        sunlight_requirement: 'Full sun',
        watering_frequency: 'Moderate',
        pet_friendly: 1,
        low_maintenance: 0,
        rating: 4.6,
        review_count: 12,
        featured: 0,
        trending: 0,
        is_new: 1,
        in_stock: 1
      },

      {
        id: 'nepenthes-khasiana',
        name: 'Nepenthes khasiana (Indian Pitcher Plant)',
        description: 'A carnivorous pitcher plant native to the Khasi Hills of Meghalaya. It is rare and protected in the wild.',
        price: 4999.0,
        original_price: 5499.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/66/Nepenthes_khasiana_in_situ.jpg']),
        stock_quantity: 3,
        features: JSON.stringify(['Carnivorous', 'Meghalaya endemic']),
        care_level: 'Hard',
        sunlight_requirement: 'Partial shade',
        watering_frequency: 'High',
        pet_friendly: 0,
        low_maintenance: 0,
        rating: 4.4,
        review_count: 8,
        featured: 0,
        trending: 0,
        is_new: 1,
        in_stock: 1
      },

      {
        id: 'cycas-beddomei',
        name: 'Cycas beddomei (Beddome\'s Cycad)',
        description: 'A rare cycad species native to the Eastern Ghats, prized by collectors and conservationists.',
        price: 7999.0,
        original_price: 8999.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/17/Cycas_beddomei.jpg']),
        stock_quantity: 2,
        features: JSON.stringify(['Cycad', 'Eastern Ghats endemic']),
        care_level: 'Hard',
        sunlight_requirement: 'Full sun to partial shade',
        watering_frequency: 'Low',
        pet_friendly: 1,
        low_maintenance: 0,
        rating: 4.7,
        review_count: 4,
        featured: 0,
        trending: 0,
        is_new: 1,
        in_stock: 1
      },

      {
        id: 'gloriosa-superba',
        name: 'Gloriosa superba (Flame Lily)',
        description: 'A climbing lily with striking red and yellow flowers, found in parts of India and valued for ornamental use.',
        price: 1299.0,
        original_price: 1599.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/4c/Gloriosa_superba_fruit.jpg']),
        stock_quantity: 12,
        features: JSON.stringify(['Climbing lily', 'Showy flowers']),
        care_level: 'Medium',
        sunlight_requirement: 'Full sun to partial shade',
        watering_frequency: 'Moderate',
        pet_friendly: 0,
        low_maintenance: 0,
        rating: 4.2,
        review_count: 21,
        featured: 0,
        trending: 0,
        is_new: 0,
        in_stock: 1
      },

      {
        id: 'coelogyne-mossiae',
        name: 'Coelogyne mossiae (Orchid)',
        description: 'An attractive orchid species from northeastern India, prized for its fragrant blooms.',
        price: 3499.0,
        original_price: 3999.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/5/5e/Coelogyne_mossiae.jpg']),
        stock_quantity: 4,
        features: JSON.stringify(['Fragrant orchid', 'NE India']),
        care_level: 'Hard',
        sunlight_requirement: 'Partial shade',
        watering_frequency: 'High',
        pet_friendly: 1,
        low_maintenance: 0,
        rating: 4.5,
        review_count: 9,
        featured: 0,
        trending: 0,
        is_new: 1,
        in_stock: 1
      },

      {
        id: 'rhynchostylis-retusa',
        name: 'Rhynchostylis retusa (Foxtail Orchid)',
        description: 'A beautiful and fragrant orchid species celebrated in Assam and other parts of northeast India.',
        price: 2799.0,
        original_price: 3299.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/9/96/Rhynchostylis_retusa.jpg']),
        stock_quantity: 6,
        features: JSON.stringify(['Fragrant', 'Showy clusters']),
        care_level: 'Medium',
        sunlight_requirement: 'Partial shade',
        watering_frequency: 'High',
        pet_friendly: 1,
        low_maintenance: 0,
        rating: 4.3,
        review_count: 14,
        featured: 0,
        trending: 0,
        is_new: 0,
        in_stock: 1
      },

      {
        id: 'dendrobium-nobile',
        name: 'Dendrobium nobile (Noble Dendrobium)',
        description: 'An elegant orchid species with delicate flowers, found across the Himalayan foothills and northeast India.',
        price: 2199.0,
        original_price: 2699.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/3/34/Dendrobium_nobile_1.jpg']),
        stock_quantity: 8,
        features: JSON.stringify(['Orchid', 'Fragrant']),
        care_level: 'Medium',
        sunlight_requirement: 'Partial shade',
        watering_frequency: 'Moderate',
        pet_friendly: 1,
        low_maintenance: 0,
        rating: 4.4,
        review_count: 18,
        featured: 0,
        trending: 0,
        is_new: 0,
        in_stock: 1
      },

      {
        id: 'paphiopedilum-fairrieanum',
        name: 'Paphiopedilum fairrieanum (Lady Slipper Orchid)',
        description: 'A prized slipper orchid native to Himalayan regions, notable for its striking pouch-like flowers.',
        price: 4599.0,
        original_price: 5199.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/2/2e/Paphiopedilum_fairrieanum.jpg']),
        stock_quantity: 2,
        features: JSON.stringify(['Slipper orchid', 'Himalayan regions']),
        care_level: 'Hard',
        sunlight_requirement: 'Partial shade',
        watering_frequency: 'Moderate',
        pet_friendly: 1,
        low_maintenance: 0,
        rating: 4.7,
        review_count: 5,
        featured: 0,
        trending: 0,
        is_new: 1,
        in_stock: 1
      },

      {
        id: 'mithun-berginia',
        name: 'Berginia spp. (Himalayan Berginia)',
        description: 'A compact alpine plant from higher elevations, useful in rock gardens and as an ornamental endemic to Himalayan regions.',
        price: 999.0,
        original_price: 1299.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/6b/Bergenia_crustata_1.jpg']),
        stock_quantity: 15,
        features: JSON.stringify(['Alpine', 'Himalayan origin']),
        care_level: 'Medium',
        sunlight_requirement: 'Full sun to partial shade',
        watering_frequency: 'Moderate',
        pet_friendly: 1,
        low_maintenance: 1,
        rating: 4.1,
        review_count: 7,
        featured: 0,
        trending: 0,
        is_new: 0,
        in_stock: 1
      },

      {
        id: 'aquilegia-indica',
        name: 'Aquilegia indica (Indian Columbine)',
        description: 'A charming wildflower found in Himalayan meadows, with delicate nodding flowers in shades of blue and purple.',
        price: 799.0,
        original_price: 999.0,
        category: 'rare',
        images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/8/83/Aquilegia_indica.jpg']),
        stock_quantity: 18,
        features: JSON.stringify(['Alpine wildflower', 'Himalayan meadows']),
        care_level: 'Medium',
        sunlight_requirement: 'Partial shade',
        watering_frequency: 'Moderate',
        pet_friendly: 1,
        low_maintenance: 0,
        rating: 4.0,
        review_count: 6,
        featured: 0,
        trending: 0,
        is_new: 0,
        in_stock: 1
      }
    ];

    // Insert sample plants
    for (const p of samplePlants) {
      await conn.query('INSERT INTO plants (id, name, description, price, original_price, category, images, stock_quantity, features, care_level, sunlight_requirement, watering_frequency, pet_friendly, low_maintenance, rating, review_count, featured, trending, is_new, in_stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), price=VALUES(price), stock_quantity=VALUES(stock_quantity)', [p.id, p.name, p.description, p.price, p.original_price, p.category, p.images, p.stock_quantity, p.features, p.care_level, p.sunlight_requirement, p.watering_frequency, p.pet_friendly, p.low_maintenance, p.rating, p.review_count, p.featured, p.trending, p.is_new, p.in_stock]);
    }

    // Additional requested plants
    const morePlants = [
      { id: 'aam-halad', name: 'Aam Halad', description: 'Traditional Indian plant with cultural and medicinal uses.', price: 499.0, original_price: 599.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/8/8a/Mangifera_indica_%28mango%29.jpg']), stock_quantity: 12, features: JSON.stringify(['Medicinal','Cultural']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.1, review_count: 3, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'agnikamal', name: 'Agnikamal', description: 'Fiery ornamental with striking blooms.', price: 799.0, original_price: 999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/6e/Ipomoea_hederacea_%28flower%29.jpg']), stock_quantity: 8, features: JSON.stringify(['Ornamental','Showy flowers']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 0, low_maintenance: 0, rating: 4.2, review_count: 2, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'neelkurinji', name: 'Neelkurinji', description: 'Western Ghats shrub known for mass flowering.', price: 2499.0, original_price: 2999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/0/03/Strobilanthes_kunthianus02.jpg']), stock_quantity: 4, features: JSON.stringify(['Mass flowering','Endemic']), care_level: 'Hard', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.6, review_count: 6, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'naag-lili', name: 'Naag Lili', description: 'Rare lily species from forest habitats.', price: 1999.0, original_price: 2499.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/15/Lilium_sp..jpg']), stock_quantity: 5, features: JSON.stringify(['Lily','Forest habitats']), care_level: 'Hard', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 0, low_maintenance: 0, rating: 4.3, review_count: 2, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'brahma-kamal', name: 'Brahma Kamal', description: 'Sacred Himalayan flower often considered rare in the wild.', price: 3499.0, original_price: 3999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/9/9f/Saussurea_obvallata_1.jpg']), stock_quantity: 3, features: JSON.stringify(['Sacred','Himalayan species']), care_level: 'Hard', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.7, review_count: 5, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'jade-bel', name: 'Jade Bel', description: 'Traditional bel variety with medicinal uses.', price: 899.0, original_price: 1099.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/14/Bel_tree.jpg']), stock_quantity: 10, features: JSON.stringify(['Medicinal','Cultural']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.0, review_count: 1, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'titan-arum', name: 'Titan Arum', description: 'Iconic plant known for its enormous inflorescence and strong odor during bloom.', price: 14999.0, original_price: 16999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/3/3f/Amorphophallus_titanum_-_Singapore_Botanic_Gardens.jpg']), stock_quantity: 1, features: JSON.stringify(['Massive inflorescence','Rare']), care_level: 'Very hard', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 0, low_maintenance: 0, rating: 4.9, review_count: 2, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'purple-passion', name: 'Purple Passion', description: 'Decorative purple-foliage plant.', price: 699.0, original_price: 799.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/2/2a/Gynura_sarmentosa.jpg']), stock_quantity: 20, features: JSON.stringify(['Purple foliage','Ornamental']), care_level: 'Easy', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 0, low_maintenance: 1, rating: 4.1, review_count: 10, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'buransh', name: 'Buransh', description: 'Mountain rhododendron with bright red flowers.', price: 1299.0, original_price: 1599.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/7/7b/Rhododendron_arboreum.jpg']), stock_quantity: 6, features: JSON.stringify(['Bright flowers','Himalayan species']), care_level: 'Medium', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.4, review_count: 8, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'parijat', name: 'Parijat', description: 'Fragrant night-blooming tree celebrated in Indian culture.', price: 799.0, original_price: 899.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/5/5e/Nyctanthes_arbor-tristis_Inflorescence.jpg']), stock_quantity: 14, features: JSON.stringify(['Fragrant','Night-blooming']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.2, review_count: 11, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'ashoka-tree', name: 'Ashoka Tree', description: 'A sacred tree with glossy leaves and fragrant flowers, important in Indian tradition.', price: 1199.0, original_price: 1399.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/6f/Saraca_ashoka_tree.jpg']), stock_quantity: 9, features: JSON.stringify(['Fragrant flowers','Cultural importance']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.3, review_count: 7, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'nagkesar', name: 'Nagkesar', description: 'A medicinal tree valued for its bark and traditional uses.', price: 899.0, original_price: 1099.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/9/9d/Mesua_ferrea_flower.jpg']), stock_quantity: 10, features: JSON.stringify(['Medicinal','Hardwood']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.0, review_count: 4, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'bael', name: 'Bael', description: 'A sacred and useful tree (Aegle marmelos) used in traditional medicine and religious practices.', price: 799.0, original_price: 999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/48/Aegle_marmelos_fruits.jpg']), stock_quantity: 15, features: JSON.stringify(['Medicinal','Religious significance']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 1, rating: 4.2, review_count: 10, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'behda', name: 'Behda', description: 'Coastal mangrove-associated tree, important ecologically.', price: 999.0, original_price: 1199.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/2/2f/Heritiera_fomes.jpg']), stock_quantity: 6, features: JSON.stringify(['Mangrove associate','Coastal']), care_level: 'Hard', sunlight_requirement: 'Full sun', watering_frequency: 'High', pet_friendly: 1, low_maintenance: 0, rating: 4.1, review_count: 2, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'amaltas', name: 'Amaltas', description: 'Cassia fistula, known for golden yellow flowering clusters.', price: 699.0, original_price: 899.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/16/Cassia_fistula_%28golden_rain%29.jpg']), stock_quantity: 20, features: JSON.stringify(['Golden flowers','Shade tree']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.0, review_count: 15, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'cannonball-tree', name: 'Cannonball Tree', description: 'Large tropical tree producing spherical fruits.', price: 1299.0, original_price: 1499.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/2/2f/Couroupita_guyanensis_1.jpg']), stock_quantity: 4, features: JSON.stringify(['Large fruits','Tropical tree']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.2, review_count: 3, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'crinum-lily', name: 'Crinum Lily', description: 'A bulbous lily with large showy flowers.', price: 799.0, original_price: 999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/8/87/Crinum_liliifolium.jpg']), stock_quantity: 10, features: JSON.stringify(['Bulbous','Showy flowers']), care_level: 'Medium', sunlight_requirement: 'Full sun to partial shade', watering_frequency: 'Moderate', pet_friendly: 0, low_maintenance: 0, rating: 4.1, review_count: 5, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'kesar-bel', name: 'Kesar Bel', description: 'A scented bel variety used in traditional rituals.', price: 999.0, original_price: 1199.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/14/Bel_tree.jpg']), stock_quantity: 7, features: JSON.stringify(['Scented','Ritual use']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.0, review_count: 2, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'sonth', name: 'Sonth', description: 'Dry ginger variety used in traditional medicine.', price: 599.0, original_price: 699.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/45/Zingiber_officinale.jpg']), stock_quantity: 25, features: JSON.stringify(['Medicinal','Rhizome']), care_level: 'Easy', sunlight_requirement: 'Partial shade', watering_frequency: 'High', pet_friendly: 1, low_maintenance: 1, rating: 4.0, review_count: 6, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'sarpagandha', name: 'Sarpagandha', description: 'Rauvolfia serpentina, a medicinal herb used traditionally.', price: 699.0, original_price: 899.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/5/5a/Rauvolfia_serpentina.jpg']), stock_quantity: 15, features: JSON.stringify(['Medicinal','Herb']), care_level: 'Easy', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.2, review_count: 4, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'teak', name: 'Teak', description: 'Tectona grandis, a valuable timber tree native to parts of India.', price: 1599.0, original_price: 1799.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/2/2d/Tectona_grandis_01.jpg']), stock_quantity: 8, features: JSON.stringify(['Timber tree','Hardwood']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.3, review_count: 9, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'palash', name: 'Palash', description: 'Butea monosperma, known for bright orange flowers and cultural significance.', price: 899.0, original_price: 1099.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/64/Butea_monospemna.jpg']), stock_quantity: 11, features: JSON.stringify(['Bright flowers','Cultural significance']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 1, rating: 4.2, review_count: 10, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'kapas-tree', name: 'Kapas Tree', description: 'Bombax ceiba, a large tree with showy flowers.', price: 1299.0, original_price: 1499.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/5/5a/Bombax_ceiba.jpg']), stock_quantity: 6, features: JSON.stringify(['Showy flowers','Large tree']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.1, review_count: 3, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'kandol', name: 'Kandol', description: 'A regional tree species valued for timber and flowers.', price: 999.0, original_price: 1199.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/6a/Croton.jpg']), stock_quantity: 7, features: JSON.stringify(['Timber','Regional']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.0, review_count: 2, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'kutaj', name: 'Kutaj', description: 'Holarrhena antidysenterica, a medicinal tree used traditionally.', price: 899.0, original_price: 1099.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/3/37/Holarrhena_antidysenterica.jpg']), stock_quantity: 9, features: JSON.stringify(['Medicinal','Herbal']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.1, review_count: 3, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'mappia', name: 'Mappia', description: 'Mappia foetida (or related species), valued for timber and rarity in some regions.', price: 1299.0, original_price: 1499.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/14/Mappia.jpg']), stock_quantity: 4, features: JSON.stringify(['Timber','Rare']), care_level: 'Hard', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.3, review_count: 1, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'gloriosa', name: 'Gloriosa', description: 'Gloriosa superba, a striking climber with red-yellow flowers.', price: 1299.0, original_price: 1499.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/4c/Gloriosa_superba_fruit.jpg']), stock_quantity: 12, features: JSON.stringify(['Climbing','Showy flowers']), care_level: 'Medium', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 0, low_maintenance: 0, rating: 4.2, review_count: 5, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'habenaria', name: 'Habenaria', description: 'A genus of terrestrial orchids found in India, with delicate flowers.', price: 999.0, original_price: 1199.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/6d/Habenaria_radiata.jpg']), stock_quantity: 10, features: JSON.stringify(['Orchid','Terrestrial']), care_level: 'Hard', sunlight_requirement: 'Partial shade', watering_frequency: 'High', pet_friendly: 1, low_maintenance: 0, rating: 4.3, review_count: 2, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'saussurea', name: 'Saussurea', description: 'Alpine herbaceous plants including sacred varieties like Saussurea obvallata.', price: 1799.0, original_price: 1999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/9/9f/Saussurea_obvallata_1.jpg']), stock_quantity: 3, features: JSON.stringify(['Alpine','Sacred']), care_level: 'Hard', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.6, review_count: 2, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'thunbergia', name: 'Thunbergia', description: 'A genus of flowering climbers used in ornamental gardens.', price: 499.0, original_price: 699.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/7/75/Thunbergia_laurifolia.jpg']), stock_quantity: 25, features: JSON.stringify(['Climber','Ornamental']), care_level: 'Easy', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.0, review_count: 20, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'dillenia', name: 'Dillenia', description: 'Dillenia indica and related species with large flowers and edible fruits.', price: 1199.0, original_price: 1399.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/2/2c/Dillenia_indica_flower.jpg']), stock_quantity: 7, features: JSON.stringify(['Large flowers','Edible fruit']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.2, review_count: 4, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'clerodendrum', name: 'Clerodendrum', description: 'Shrubs and small trees known for showy clusters of flowers.', price: 699.0, original_price: 899.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/10/Clerodendrum_thomsoniae_01.jpg']), stock_quantity: 18, features: JSON.stringify(['Showy flowers','Shrub']), care_level: 'Easy', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.1, review_count: 9, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'mesua', name: 'Mesua', description: 'Mesua ferrea (Ceylon ironwood), an evergreen tree with fragrant white flowers.', price: 1499.0, original_price: 1699.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/9/9d/Mesua_ferrea_flower.jpg']), stock_quantity: 5, features: JSON.stringify(['Fragrant flowers','Evergreen']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.3, review_count: 6, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'terminalia', name: 'Terminalia', description: 'A genus of large trees including Terminalia arjuna and others valued for timber and medicinal uses.', price: 1299.0, original_price: 1499.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/0/05/Terminalia_arjuna.jpg']), stock_quantity: 6, features: JSON.stringify(['Timber','Medicinal']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 0, rating: 4.2, review_count: 5, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'nyctanthes', name: 'Nyctanthes', description: 'Nyctanthes arbor-tristis, fragrant night-blooming species with cultural importance.', price: 799.0, original_price: 899.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/5/5e/Nyctanthes_arbor-tristis_Inflorescence.jpg']), stock_quantity: 14, features: JSON.stringify(['Fragrant','Night-blooming']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.2, review_count: 11, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'chandan', name: 'Chandan', description: 'Sandalwood (Santalum album) or related species valued for fragrant wood and oil.', price: 4999.0, original_price: 5499.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/4a/Santalum_album.jpg']), stock_quantity: 2, features: JSON.stringify(['Fragrant wood','Valuable timber']), care_level: 'Hard', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.8, review_count: 3, featured: 1, trending: 1, is_new: 1, in_stock: 1 },
      { id: 'khirni', name: 'Khirni', description: 'Manilkara hexandra, a timber and fruit tree native to India.', price: 999.0, original_price: 1199.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/45/Manilkara_hexandra.jpg']), stock_quantity: 7, features: JSON.stringify(['Timber','Fruit']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.0, review_count: 2, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'rohida', name: 'Rohida', description: 'Tecomella undulata, a durable timber tree found in India.', price: 1199.0, original_price: 1399.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/6d/Tecomella_undulata.jpg']), stock_quantity: 5, features: JSON.stringify(['Timber','Drought tolerant']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.1, review_count: 3, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'kachnar', name: 'Kachnar', description: 'Bauhinia variegata, a small tree with orchid-like flowers.', price: 799.0, original_price: 999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/8/8c/Bauhinia_variegata.jpg']), stock_quantity: 10, features: JSON.stringify(['Orchid-like flowers','Shade tree']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.0, review_count: 6, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'safed-musli', name: 'Safed Musli', description: 'Chlorophytum borivilianum, a medicinal herb used in traditional remedies.', price: 1499.0, original_price: 1799.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/4b/Chlorophytum_borivilianum.jpg']), stock_quantity: 20, features: JSON.stringify(['Medicinal','Herb']), care_level: 'Easy', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.4, review_count: 5, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'indrajav', name: 'Indrajav', description: 'Climber or shrub with traditional uses.', price: 699.0, original_price: 899.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/1/18/Cynanchum_vulgare.jpg']), stock_quantity: 18, features: JSON.stringify(['Climber','Traditional uses']), care_level: 'Easy', sunlight_requirement: 'Partial shade', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.0, review_count: 2, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'kadam', name: 'Kadam', description: 'Neolamarckia cadamba, a sacred and fragrant-flowered tree.', price: 899.0, original_price: 1099.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/6/6b/Neolamarckia_cadamba.jpg']), stock_quantity: 9, features: JSON.stringify(['Fragrant flowers','Sacred']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.1, review_count: 4, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'shirish', name: 'Shirish', description: 'Albizia saman or Albizia lebbeck species used for shade and timber.', price: 999.0, original_price: 1199.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/4/4f/Albizia_lebbek.jpg']), stock_quantity: 7, features: JSON.stringify(['Shade tree','Timber']), care_level: 'Medium', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 0, rating: 4.0, review_count: 2, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'karanja', name: 'Karanja', description: 'Pongamia pinnata, a hardy tree used for biofuel and traditional medicine.', price: 699.0, original_price: 899.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/7/7b/Pongamia_pinnata.jpg']), stock_quantity: 15, features: JSON.stringify(['Biofuel potential','Medicinal']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Low', pet_friendly: 1, low_maintenance: 1, rating: 4.1, review_count: 8, featured: 1, trending: 1, is_new: 0, in_stock: 1 },
      { id: 'bakul', name: 'Bakul', description: 'Mimusops elengi, a small tree with fragrant flowers used in perfumery and traditional medicine.', price: 799.0, original_price: 999.0, category: 'rare', images: JSON.stringify(['https://upload.wikimedia.org/wikipedia/commons/3/3b/Mimusops_elengi_%28flower%29.jpg']), stock_quantity: 12, features: JSON.stringify(['Fragrant','Small tree']), care_level: 'Easy', sunlight_requirement: 'Full sun', watering_frequency: 'Moderate', pet_friendly: 1, low_maintenance: 1, rating: 4.2, review_count: 6, featured: 1, trending: 1, is_new: 0, in_stock: 1 }
    ];

    for (const p of morePlants) {
      await conn.query('INSERT INTO plants (id, name, description, price, original_price, category, images, stock_quantity, features, care_level, sunlight_requirement, watering_frequency, pet_friendly, low_maintenance, rating, review_count, featured, trending, is_new, in_stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), price=VALUES(price), stock_quantity=VALUES(stock_quantity)', [p.id, p.name, p.description, p.price, p.original_price, p.category, p.images, p.stock_quantity, p.features, p.care_level, p.sunlight_requirement, p.watering_frequency, p.pet_friendly, p.low_maintenance, p.rating, p.review_count, p.featured, p.trending, p.is_new, p.in_stock]);
    }

    // Add a rare plant from Maharashtra / Western Ghats
    const neela = {
      id: 'neelakurinji-western-ghats',
      name: 'Neelakurinji (Strobilanthes kunthiana)',
      description: 'A rare flowering shrub native to the high-altitude grasslands of the Western Ghats. Famous for a spectacular mass bloom approximately every 12 years, it is an endemic species cherished in Maharashtra and neighbouring hill regions.',
      price: 2499.00,
      original_price: 2999.00,
      category: 'rare',
      images: JSON.stringify([
        'https://upload.wikimedia.org/wikipedia/commons/0/03/Strobilanthes_kunthianus02.jpg',
        'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1200&auto=format&fit=crop'
      ]),
      stock_quantity: 5,
      features: JSON.stringify(['Blooms every ~12 years', 'Endemic to Western Ghats', 'High-altitude grassland species']),
      care_level: 'Difficult',
      sunlight_requirement: 'Full sun to partial shade',
      watering_frequency: 'Moderate',
      pet_friendly: 1,
      low_maintenance: 0,
      rating: 4.6,
      review_count: 12,
      featured: 0,
      trending: 0,
      is_new: 1,
      in_stock: 1
    };

    await conn.query('INSERT INTO plants (id, name, description, price, original_price, category, images, stock_quantity, features, care_level, sunlight_requirement, watering_frequency, pet_friendly, low_maintenance, rating, review_count, featured, trending, is_new, in_stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), price=VALUES(price), stock_quantity=VALUES(stock_quantity)', [neela.id, neela.name, neela.description, neela.price, neela.original_price, neela.category, neela.images, neela.stock_quantity, neela.features, neela.care_level, neela.sunlight_requirement, neela.watering_frequency, neela.pet_friendly, neela.low_maintenance, neela.rating, neela.review_count, neela.featured, neela.trending, neela.is_new, neela.in_stock]);

    // Sample users
    const sampleUsers = [
      { email: 'admin@GaneshNursery.com', password: 'admin123', name: 'Admin User', phone: '+919876543210', is_admin: 1 },
      { email: 'user@example.com', password: 'user123', name: 'Test User', phone: '+919876543211', is_admin: 0 }
    ];

    for (const u of sampleUsers) {
      const id = randomUUID();
      const password_hash = await bcrypt.hash(u.password, 12);
      await conn.query('INSERT INTO users (id, email, password_hash, name, phone, is_active, is_admin) VALUES (?, ?, ?, ?, ?, 1, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), phone=VALUES(phone)', [id, u.email, password_hash, u.name, u.phone, u.is_admin]);
    }

    conn.release();
    console.log('Migration completed');
  } catch (err) {
    console.error('Migration failed:', err);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runMigration();
}

export { runMigration };
