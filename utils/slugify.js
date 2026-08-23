const slugify = (text) => {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Appends a short random suffix to keep slugs unique without a DB round trip
// for every collision; callers still enforce uniqueness via the DB constraint.
const slugifyUnique = (text) => {
  return `${slugify(text)}-${Math.random().toString(36).slice(2, 7)}`;
};

module.exports = { slugify, slugifyUnique };
