const mysql = require('mysql2/promise');

async function seedExactVendors() {
  const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    database: 'planzoo',
  });

  const vendors = [
    {
      id: 'ven-royal-garden',
      name: 'Royal Garden Resort',
      category: 'Venues',
      subcategory: 'Resort',
      cover_image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
      ]),
      logo: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=120&q=80',
      rating: 4.8,
      review_count: 326,
      starting_price: 150000,
      price_unit: 'onwards',
      city: 'Raipur',
      area: 'VIP Road, Raipur',
      distance: '3.2 km away',
      verified: 1,
      featured: 1,
      badge: 'Premier Venue',
      about: 'A luxurious open-air and indoor resort set amidst lush landscaped gardens, ideal for grand Indian weddings and premium celebrations.',
      services: JSON.stringify(['Banquet Hall', 'Lawn 1200+ Capacity', 'Bridal Suites', 'In-house Decor', 'Valet Parking']),
      packages: JSON.stringify([
        { id: 'pkg-1', name: 'Grand Royal Wedding', price: 150000, description: 'Lawn + Banquet Hall + 4 Deluxe Suites', popular: true, features: ['12-Hour Access', 'Stage Setup', 'Power Backup', 'Dedicated Manager'] }
      ]),
      amenities: JSON.stringify(['Air Conditioned', 'Swimming Pool', 'Large Parking', 'Dressing Rooms', 'Security']),
      policies: JSON.stringify(['50% advance to confirm', 'Outside catering allowed', 'Loud music till 11 PM']),
      faqs: JSON.stringify([{ question: 'What is the guest capacity?', answer: 'We comfortably host up to 1,500 guests across lawn and banquet.' }]),
      portfolio: JSON.stringify({ images: ['https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'] }),
      availability: JSON.stringify(['2026-11-15', '2026-11-20', '2026-12-05', '2026-12-18']),
      contact_email: 'royalgarden@planzoo.in',
      contact_phone: '+91 98271 23456'
    },
    {
      id: 'ven-food-studio',
      name: 'The Food Studio',
      category: 'Food & Catering',
      subcategory: 'Caterer',
      cover_image: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
      ]),
      logo: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=120&q=80',
      rating: 4.7,
      review_count: 208,
      starting_price: 800,
      price_unit: 'per plate',
      city: 'Raipur',
      area: 'Civil Lines, Raipur',
      distance: '2.5 km away',
      verified: 1,
      featured: 1,
      badge: 'Top Chef',
      about: 'Exquisite multi-cuisine wedding catering, live interactive food counters, authentic regional specialties, and signature desserts.',
      services: JSON.stringify(['Live Chaat Counter', 'Royal Mughlai Spread', 'Continental Buffet', 'Artisanal Mocktail Bar']),
      packages: JSON.stringify([
        { id: 'pkg-2', name: 'Royal Feast Menu', price: 800, description: '4 Starters + 6 Main Course + 4 Desserts + Mocktail Bar', popular: true, features: ['Live Cooking Counters', 'Premium Crockery', 'Trained Uniformed Staff'] },
        { id: 'pkg-food-cakes', name: 'The Food Studio Cake Shop & Bakery', price: 1500, image: 'https://images.unsplash.com/photo-1535141192574-5d4897c13136?auto=format&fit=crop&w=800&q=80', popular: true, description: 'Handcrafted designer celebration cakes, French patisserie, dessert tables, and custom pastries.' }
      ]),
      amenities: JSON.stringify(['Live Food Stations', 'Customizable Menus', 'Food Tasting Session', 'Hygienic Prep']),
      policies: JSON.stringify(['Min 100 plates', '30% advance on booking', 'Balance on event date']),
      faqs: JSON.stringify([{ question: 'Do you offer vegetarian menus?', answer: 'Yes, we have 100% pure veg and separate kitchen facilities.' }]),
      portfolio: JSON.stringify({ images: ['https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80'] }),
      availability: JSON.stringify(['2026-11-10', '2026-11-22', '2026-12-10']),
      contact_email: 'foodstudio@planzoo.in',
      contact_phone: '+91 98271 34567'
    },
    {
      id: 'ven-framestory-studio',
      name: 'FrameStory Studio',
      category: 'Photography',
      subcategory: 'Photographer',
      cover_image: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&w=800&q=80',
      ]),
      logo: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=120&q=80',
      rating: 4.9,
      review_count: 412,
      starting_price: 15000,
      price_unit: 'onwards',
      city: 'Raipur',
      area: 'Shankar Nagar, Raipur',
      distance: '1.8 km away',
      verified: 1,
      featured: 1,
      badge: 'Award Winner',
      about: 'Cinematic storytelling, heartfelt candid photography, 4K aerial drone shots, and heirloom wedding photo albums.',
      services: JSON.stringify(['Candid Photography', 'Traditional Cinematography', 'Drone Footage', 'Pre-Wedding Shoot']),
      packages: JSON.stringify([
        { id: 'pkg-3', name: 'Cinematic Memories Package', price: 15000, description: '1 Day Full HD Video + 300+ Edited Candid Photos', popular: true, features: ['Drone Highlights', 'Teaser Reel in 48h', 'Leather Bound Album'] }
      ]),
      amenities: JSON.stringify(['Sony FX3 & Canon R5 Gear', 'Fast 48h Teaser', 'Dual Photographers', 'Cloud Gallery']),
      policies: JSON.stringify(['25% advance to reserve date', 'Deliverables within 21 days']),
      faqs: JSON.stringify([{ question: 'Do you travel outside Raipur?', answer: 'Yes, we cover destination events across India.' }]),
      portfolio: JSON.stringify({ images: ['https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80'] }),
      availability: JSON.stringify(['2026-11-14', '2026-12-01', '2026-12-15']),
      contact_email: 'framestory@planzoo.in',
      contact_phone: '+91 98271 45678'
    },
    {
      id: 'ven-dream-decor',
      name: 'Dream Decor',
      category: 'Decoration',
      subcategory: 'Decorator',
      cover_image: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=80',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
      ]),
      logo: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=120&q=80',
      rating: 4.8,
      review_count: 421,
      starting_price: 25000,
      price_unit: 'onwards',
      city: 'Raipur',
      area: 'Pandri, Raipur',
      distance: '4.1 km away',
      verified: 1,
      featured: 1,
      badge: 'Master Decorator',
      about: 'Transforming spaces into fairy tales with exotic fresh flowers, warm ambient fairy lights, bespoke mandaps, and themed entrance arches.',
      services: JSON.stringify(['Mandap Setup', 'Floral Entrance', 'Fairy Light Canopy', 'Stage Backdrops', 'Photobooths']),
      packages: JSON.stringify([
        { id: 'pkg-4', name: 'Signature Floral Vibe', price: 25000, description: 'Grand Stage + Mandap + 10 Floral Pathway Pillars', popular: true, features: ['Fresh Imported Flowers', 'Ambient Warm Uplighting', 'Complete Dismantling'] }
      ]),
      amenities: JSON.stringify(['Custom 3D CAD Mockups', 'Eco-friendly Materials', 'Same-day Setup', 'LED Walls']),
      policies: JSON.stringify(['40% advance payment', 'Design finalized 7 days prior']),
      faqs: JSON.stringify([{ question: 'Can we customize the color theme?', answer: 'Absolutely! We tailor every petal and drape to your wedding moodboard.' }]),
      portfolio: JSON.stringify({ images: ['https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=80'] }),
      availability: JSON.stringify(['2026-11-18', '2026-12-04', '2026-12-20']),
      contact_email: 'dreamdecor@planzoo.in',
      contact_phone: '+91 98271 56789'
    },
    {
      id: 'ven-dj-vibes',
      name: 'DJ Vibes',
      category: 'Entertainment',
      subcategory: 'DJ & Live Band',
      cover_image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
      ]),
      logo: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=120&q=80',
      rating: 4.6,
      review_count: 287,
      starting_price: 12000,
      price_unit: 'onwards',
      city: 'Raipur',
      area: 'Telibandha, Raipur',
      distance: '2.0 km away',
      verified: 1,
      featured: 1,
      badge: 'Club & Sangeet Specialist',
      about: 'Electrifying DJ sets, Bollywood club remixes, Punjabi dhol sync, high-definition JBL concert sound, and moving laser beam lighting.',
      services: JSON.stringify(['Sangeet DJ', 'Live Dhol Fusion', 'Line Array Sound', 'CO2 Jets & Cold Pyros']),
      packages: JSON.stringify([
        { id: 'pkg-5', name: 'Sangeet Party Blast', price: 12000, description: '5 Hours Non-stop DJ + 10,000W Sound + Intelligent Moving Heads', popular: true, features: ['Wireless Mics for Anchors', 'Cold Pyro Spark Machines', 'Curated Playlist'] }
      ]),
      amenities: JSON.stringify(['JBL VRX Sound System', 'Pioneer Nexus Gear', 'Smoke Machines', 'Wireless Mics']),
      policies: JSON.stringify(['50% advance', 'Requires safe 3-phase power point']),
      faqs: JSON.stringify([{ question: 'Do you take guest requests?', answer: 'Yes! We blend live requests seamlessly into high-energy dance sets.' }]),
      portfolio: JSON.stringify({ images: ['https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80'] }),
      availability: JSON.stringify(['2026-11-12', '2026-11-28', '2026-12-14']),
      contact_email: 'djvibes@planzoo.in',
      contact_phone: '+91 98271 67890'
    }
  ];

  for (const v of vendors) {
    await conn.query(
      `INSERT INTO vendors (
        id, name, category, subcategory, cover_image, images, logo, rating, review_count, starting_price,
        price_unit, city, area, distance, verified, featured, badge, about, services, packages,
        amenities, policies, faqs, portfolio, availability, contact_email, contact_phone
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        category = VALUES(category),
        subcategory = VALUES(subcategory),
        cover_image = VALUES(cover_image),
        images = VALUES(images),
        logo = VALUES(logo),
        rating = VALUES(rating),
        review_count = VALUES(review_count),
        starting_price = VALUES(starting_price),
        price_unit = VALUES(price_unit),
        city = VALUES(city),
        area = VALUES(area),
        distance = VALUES(distance),
        verified = VALUES(verified),
        featured = VALUES(featured),
        badge = VALUES(badge),
        about = VALUES(about),
        services = VALUES(services),
        packages = VALUES(packages),
        amenities = VALUES(amenities),
        policies = VALUES(policies),
        faqs = VALUES(faqs),
        portfolio = VALUES(portfolio),
        availability = VALUES(availability),
        contact_email = VALUES(contact_email),
        contact_phone = VALUES(contact_phone)`,
      [
        v.id, v.name, v.category, v.subcategory, v.cover_image, v.images, v.logo, v.rating, v.review_count, v.starting_price,
        v.price_unit, v.city, v.area, v.distance, v.verified, v.featured, v.badge, v.about, v.services, v.packages,
        v.amenities, v.policies, v.faqs, v.portfolio, v.availability, v.contact_email, v.contact_phone
      ]
    );

    // Also sync packages into dedicated vendor_packages table
    if (v.packages) {
      let pkgs = [];
      try { pkgs = typeof v.packages === 'string' ? JSON.parse(v.packages) : v.packages; } catch {}
      if (Array.isArray(pkgs)) {
        for (let i = 0; i < pkgs.length; i++) {
          const p = pkgs[i];
          if (!p || !p.id) continue;
          await conn.query(
            `INSERT INTO \`vendor_packages\` (
              \`id\`, \`vendor_id\`, \`name\`, \`price\`, \`description\`, \`popular\`,
              \`features\`, \`media\`, \`images\`, \`video\`, \`is_live\`, \`display_order\`
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              \`name\` = VALUES(\`name\`),
              \`price\` = VALUES(\`price\`),
              \`description\` = VALUES(\`description\`),
              \`popular\` = VALUES(\`popular\`),
              \`features\` = VALUES(\`features\`),
              \`media\` = VALUES(\`media\`),
              \`images\` = VALUES(\`images\`),
              \`video\` = VALUES(\`video\`),
              \`is_live\` = VALUES(\`is_live\`),
              \`display_order\` = VALUES(\`display_order\`)`,
            [
              p.id,
              v.id,
              p.name || 'Package',
              Number(p.price) || 0,
              p.description || '',
              p.popular ? 1 : 0,
              JSON.stringify(p.features || []),
              JSON.stringify(p.media || []),
              JSON.stringify(p.images || (p.image ? [p.image] : [])),
              p.video || '',
              p.isLive !== false ? 1 : 0,
              i,
            ]
          );
        }
      }
    }
  }

  console.log('✅ Successfully seeded the 5 screenshot vendors into MySQL!');
  await conn.end();
}

seedExactVendors().catch(console.error);
