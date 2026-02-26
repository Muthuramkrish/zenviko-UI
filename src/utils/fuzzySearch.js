/**
 * Calculate Levenshtein distance between two strings
 * This measures how many single-character edits are needed to change one word into another
 */
const levenshteinDistance = (str1, str2) => {
  const track = Array(str2.length + 1).fill(null).map(() =>
    Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i += 1) {
    track[0][i] = i;
  }

  for (let j = 0; j <= str2.length; j += 1) {
    track[j][0] = j;
  }

  for (let j = 1; j <= str2.length; j += 1) {
    for (let i = 1; i <= str1.length; i += 1) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      track[j][i] = Math.min(
        track[j][i - 1] + 1,
        track[j - 1][i] + 1,
        track[j - 1][i - 1] + indicator
      );
    }
  }

  return track[str2.length][str1.length];
};

/**
 * Calculate similarity score between two strings (0-1)
 * Higher score means more similar
 */
const calculateSimilarity = (str1, str2) => {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) {
    return 1.0;
  }

  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
};

/**
 * Check if query matches text with fuzzy matching
 * @param {string} query - Search query
 * @param {string} text - Text to search in
 * @param {number} threshold - Similarity threshold (0-1), default 0.6
 * @returns {boolean} - Whether there's a fuzzy match
 */
export const fuzzyMatch = (query, text, threshold = 0.6) => {
  if (!query || !text) return false;

  const normalizedQuery = query.toLowerCase().trim();
  const normalizedText = text.toLowerCase().trim();

  // Exact match
  if (normalizedText.includes(normalizedQuery)) {
    return true;
  }

  // Split query into words for multi-word searches
  const queryWords = normalizedQuery.split(/\s+/);
  const textWords = normalizedText.split(/\s+/);

  // Check if all query words have fuzzy matches in text
  return queryWords.every(queryWord => {
    // Skip very short words (less than 3 characters) - require exact match
    if (queryWord.length < 3) {
      return textWords.some(textWord => textWord.includes(queryWord));
    }

    // For longer words, use fuzzy matching
    return textWords.some(textWord => {
      // Exact substring match
      if (textWord.includes(queryWord) || queryWord.includes(textWord)) {
        return true;
      }

      // Fuzzy match for similar length words
      if (Math.abs(textWord.length - queryWord.length) <= 3) {
        return calculateSimilarity(queryWord, textWord) >= threshold;
      }

      return false;
    });
  });
};

/**
 * Search products with fuzzy matching
 * @param {Array} products - Array of products
 * @param {string} query - Search query
 * @param {number} threshold - Similarity threshold (0-1)
 * @returns {Array} - Filtered products sorted by relevance
 */
export const fuzzySearchProducts = (products, query, threshold = 0.6) => {
  if (!query || query.trim() === '') {
    return products;
  }

  const normalizedQuery = query.toLowerCase().trim();

  // Score each product based on how well it matches
  const scoredProducts = products.map(product => {
    let score = 0;
    const title = (product['product-title'] || '').toLowerCase();
    const category = (product.category || '').toLowerCase();
    const brand = (product.raw?.anchor?.brand || '').toLowerCase();
    const subcategory = (product.raw?.anchor?.subcategory || '').toLowerCase();
    const description = (product.raw?.characteristics?.description || '').toLowerCase();

    // Exact matches get highest priority
    if (title.includes(normalizedQuery)) {
      score += 100;
    }
    if (category.includes(normalizedQuery)) {
      score += 50;
    }
    if (brand.includes(normalizedQuery)) {
      score += 75;
    }

    // Fuzzy matching for title (most important)
    if (fuzzyMatch(query, title, threshold)) {
      const similarity = calculateSimilarity(normalizedQuery, title);
      score += similarity * 80;
    }

    // Fuzzy matching for category
    if (fuzzyMatch(query, category, threshold)) {
      const similarity = calculateSimilarity(normalizedQuery, category);
      score += similarity * 40;
    }

    // Fuzzy matching for brand
    if (fuzzyMatch(query, brand, threshold)) {
      const similarity = calculateSimilarity(normalizedQuery, brand);
      score += similarity * 60;
    }

    // Fuzzy matching for subcategory
    if (fuzzyMatch(query, subcategory, threshold)) {
      const similarity = calculateSimilarity(normalizedQuery, subcategory);
      score += similarity * 30;
    }

    // Fuzzy matching for description (lower priority)
    if (fuzzyMatch(query, description, threshold * 0.9)) {
      const similarity = calculateSimilarity(normalizedQuery, description);
      score += similarity * 20;
    }

    return {
      product,
      score
    };
  });

  // Filter products with score > 0 and sort by score (descending)
  return scoredProducts
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(item => item.product);
};

/**
 * Get search suggestions based on fuzzy matching
 * @param {Array} products - Array of products
 * @param {string} query - Search query
 * @param {number} limit - Maximum number of suggestions
 * @returns {Array} - Array of suggested search terms
 */
export const getSearchSuggestions = (products, query, limit = 5) => {
  if (!query || query.trim() === '') {
    return [];
  }

  const suggestions = new Set();
  const normalizedQuery = query.toLowerCase().trim();

  products.forEach(product => {
    const title = product['product-title'] || '';
    const category = product.category || '';
    const brand = product.raw?.anchor?.brand || '';

    // Add exact or fuzzy matches to suggestions
    if (fuzzyMatch(query, title, 0.7)) {
      suggestions.add(title);
    }
    if (fuzzyMatch(query, category, 0.7)) {
      suggestions.add(category);
    }
    if (fuzzyMatch(query, brand, 0.7)) {
      suggestions.add(brand);
    }
  });

  return Array.from(suggestions).slice(0, limit);
};

export default {
  fuzzyMatch,
  fuzzySearchProducts,
  getSearchSuggestions,
  calculateSimilarity,
  levenshteinDistance
};