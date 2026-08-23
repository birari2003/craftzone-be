'use strict';

const slugify = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const CATEGORIES = [
  {
    name: 'Floral Crafts',
    description: 'Handmade floral art — bouquets, dried and pressed flowers, and floral accessories.',
    subCategories: [
      'Floral Bouquets',
      'Dried Flowers',
      'Pressed Flowers',
      'Floral Frames',
      'Floral Phone Cases',
      'Floral Keychains',
      'Floral Accessories'
    ]
  },
  {
    name: 'Resin Art',
    description: 'Resin-cast keepsakes and decor, from keychains to trays.',
    subCategories: [
      'Resin Keychains',
      'Resin Phone Cases',
      'Resin Frames',
      'Resin Bookmarks',
      'Resin Coasters',
      'Resin Trays',
      'Resin Decor'
    ]
  },
  {
    name: 'Crochet & Handmade',
    description: 'Crocheted bouquets, toys, bags, and accessories.',
    subCategories: [
      'Crochet Bouquets',
      'Crochet Flowers',
      'Crochet Bags',
      'Crochet Keychains',
      'Crochet Toys',
      'Crochet Accessories'
    ]
  },
  {
    name: 'Home Decor',
    description: 'Decorative pieces to style shelves, walls, and tables.',
    subCategories: [
      'Wall Decor',
      'Photo Frames',
      'Table Decor',
      'Wall Hangings',
      'Coasters',
      'Decorative Trays',
      'Clocks'
    ]
  },
  {
    name: 'Handmade Accessories',
    description: 'Wearable and carry accessories, handcrafted.',
    subCategories: [
      'Earrings',
      'Necklaces',
      'Bracelets',
      'Rings',
      'Hair Accessories',
      'Bag Charms',
      'Bookmarks'
    ]
  },
  {
    name: 'Gifts',
    description: 'Curated and custom gifts for every occasion.',
    subCategories: [
      'Birthday Gifts',
      'Anniversary Gifts',
      'Couple Gifts',
      'Friendship Gifts',
      'Festive Gifts',
      'Gift Sets'
    ]
  },
  {
    name: 'Art & Crafts',
    description: 'Original art and craft pieces across mediums.',
    subCategories: [
      'Paintings',
      'Canvas Art',
      'Clay Art',
      'Paper Crafts',
      'Quilling',
      'Macrame',
      'Embroidery'
    ]
  }
];

module.exports = {
  // Idempotent: skips any category/subcategory whose slug already exists
  // (this taxonomy is seeded onto a DB that may already have seller-created categories).
  async up(queryInterface, Sequelize) {
    const now = new Date();
    const slugs = CATEGORIES.map((c) => slugify(c.name));

    const existingCategories = await queryInterface.sequelize.query(
      `SELECT id, name, slug FROM Categories WHERE slug IN (:slugs)`,
      {
        replacements: { slugs },
        type: queryInterface.sequelize.QueryTypes.SELECT
      }
    );
    const existingSlugs = new Set(existingCategories.map((c) => c.slug));

    const categoriesToInsert = CATEGORIES.filter((c) => !existingSlugs.has(slugify(c.name)));

    if (categoriesToInsert.length) {
      await queryInterface.bulkInsert(
        'Categories',
        categoriesToInsert.map((c) => ({
          name: c.name,
          slug: slugify(c.name),
          description: c.description,
          status: 'active',
          sellerId: null,
          createdAt: now,
          updatedAt: now
        })),
        {}
      );
    }

    const allCategories = await queryInterface.sequelize.query(
      `SELECT id, slug FROM Categories WHERE slug IN (:slugs)`,
      {
        replacements: { slugs },
        type: queryInterface.sequelize.QueryTypes.SELECT
      }
    );
    const categoryIdBySlug = Object.fromEntries(allCategories.map((c) => [c.slug, c.id]));

    const subCategoryRows = [];
    const subSlugs = [];
    for (const category of CATEGORIES) {
      for (const subName of category.subCategories) {
        const slug = slugify(`${category.name}-${subName}`);
        subSlugs.push(slug);
        subCategoryRows.push({
          categoryId: categoryIdBySlug[slugify(category.name)],
          name: subName,
          slug,
          status: 'active',
          createdAt: now,
          updatedAt: now
        });
      }
    }

    const existingSubCategories = await queryInterface.sequelize.query(
      `SELECT slug FROM SubCategories WHERE slug IN (:slugs)`,
      {
        replacements: { slugs: subSlugs },
        type: queryInterface.sequelize.QueryTypes.SELECT
      }
    );
    const existingSubSlugs = new Set(existingSubCategories.map((s) => s.slug));

    const subCategoriesToInsert = subCategoryRows.filter((s) => !existingSubSlugs.has(s.slug));

    if (subCategoriesToInsert.length) {
      await queryInterface.bulkInsert('SubCategories', subCategoriesToInsert, {});
    }
  },

  async down(queryInterface, Sequelize) {
    const insertedCategories = await queryInterface.sequelize.query(
      `SELECT id FROM Categories WHERE name IN (:names)`,
      {
        replacements: { names: CATEGORIES.map((c) => c.name) },
        type: queryInterface.sequelize.QueryTypes.SELECT
      }
    );
    const categoryIds = insertedCategories.map((c) => c.id);

    if (categoryIds.length) {
      await queryInterface.bulkDelete('SubCategories', { categoryId: categoryIds }, {});
      await queryInterface.bulkDelete('Categories', { id: categoryIds }, {});
    }
  }
};
