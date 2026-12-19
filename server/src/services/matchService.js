const Item = require('../models/Item');
const Match = require('../models/Match');
const env = require('../config/env');
const { RELATED_CATEGORIES } = require('../utils/constants');
const { createManyNotifications } = require('./notificationService');

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'it', 'its', 'my',
  'your', 'this', 'that', 'these', 'those', 'near', 'around', 'left', 'lost', 'found',
  'item', 'some', 'someone', 'very', 'has', 'have', 'had', 'inside', 'there', 'here',
  'about', 'also', 'please', 'help', 'missing', 'picked', 'up', 'saw', 'looks', 'like',
]);

const LOCATION_NOISE = new Set([
  'near', 'by', 'at', 'in', 'on', 'the', 'of', 'outside', 'inside', 'beside', 'next',
  'to', 'floor', 'room', 'building', 'campus', 'college', 'office', 'area', 'front',
  'back', 'behind', 'main', 'close',
]);

function normalizeToken(word) {
  let w = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 3 && w.endsWith('es')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s')) w = w.slice(0, -1);
  return w;
}

function tokenize(text = '', extraStopWords = STOP_WORDS) {
  const words = String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  const tokens = new Set();
  for (const raw of words) {
    if (raw.length < 2) continue;
    if (extraStopWords.has(raw)) continue;
    const stemmed = normalizeToken(raw);
    if (stemmed.length >= 2 && !extraStopWords.has(stemmed)) {
      tokens.add(stemmed);
    }
  }
  return tokens;
}

function setSimilarity(setA, setB) {
  if (!setA.size || !setB.size) return { score: 0, common: [] };
  const common = [];
  for (const token of setA) {
    if (setB.has(token)) common.push(token);
  }
  if (!common.length) return { score: 0, common: [] };

  const unionSize = setA.size + setB.size - common.length;
  const jaccard = common.length / unionSize;
  const overlap = common.length / Math.min(setA.size, setB.size);
  // Weighted blend rewards concise reports that share key descriptive terms
  const blended = jaccard * 0.45 + overlap * 0.55;
  return { score: Math.min(1, blended), common };
}

/**
 * Pure scoring function comparing a lost item and a found item.
 * Returns a score (0-100), component breakdown, and human-readable reasons.
 */
function calculateMatchScore(lostItem, foundItem) {
  const reasons = [];

  // 1. Category match (0-30 pts)
  let categoryScore = 0;
  if (lostItem.category && foundItem.category) {
    if (lostItem.category === foundItem.category) {
      categoryScore = 30;
      reasons.push(`Same category (${lostItem.category})`);
    } else {
      const related = RELATED_CATEGORIES[lostItem.category] || [];
      if (related.includes(foundItem.category)) {
        categoryScore = 12;
        reasons.push(`Related categories (${lostItem.category} / ${foundItem.category})`);
      }
    }
  }

  // 2. Location similarity (0-25 pts)
  let locationScore = 0;
  const locA = String(lostItem.location || '').trim().toLowerCase();
  const locB = String(foundItem.location || '').trim().toLowerCase();
  if (locA && locB) {
    if (locA === locB) {
      locationScore = 25;
      reasons.push(`Exact location match (${lostItem.location})`);
    } else if (locA.includes(locB) || locB.includes(locA)) {
      locationScore = 21;
      reasons.push(`Overlapping location ("${lostItem.location}" & "${foundItem.location}")`);
    } else {
      const locTokensA = tokenize(`${lostItem.location} ${lostItem.locationDetail || ''}`, LOCATION_NOISE);
      const locTokensB = tokenize(`${foundItem.location} ${foundItem.locationDetail || ''}`, LOCATION_NOISE);
      const sim = setSimilarity(locTokensA, locTokensB);
      if (sim.score > 0) {
        locationScore = Math.round(sim.score * 22);
        if (locationScore >= 8) {
          reasons.push(`Nearby/matching location terms: ${sim.common.slice(0, 3).join(', ')}`);
        }
      }
    }
  }

  // 3. Title & description similarity (0-30 pts)
  const titleTokensA = tokenize(lostItem.title);
  const titleTokensB = tokenize(foundItem.title);
  const fullTokensA = tokenize(`${lostItem.title} ${lostItem.description}`);
  const fullTokensB = tokenize(`${foundItem.title} ${foundItem.description}`);

  const titleSim = setSimilarity(titleTokensA, titleTokensB);
  const fullSim = setSimilarity(fullTokensA, fullTokensB);
  const descCombined = Math.min(1, titleSim.score * 0.45 + fullSim.score * 0.55);
  const descriptionScore = Math.round(descCombined * 30);
  if (fullSim.common.length > 0 && descriptionScore >= 6) {
    const keywords = [...new Set([...titleSim.common, ...fullSim.common])].slice(0, 5);
    reasons.push(`Shared keywords: ${keywords.join(', ')}`);
  }

  // 4. Attributes: color & brand (0-10 pts)
  let attributesScore = 0;
  const colorA = String(lostItem.color || '').trim().toLowerCase();
  const colorB = String(foundItem.color || '').trim().toLowerCase();
  const fullTextA = `${lostItem.title} ${lostItem.description} ${colorA}`.toLowerCase();
  const fullTextB = `${foundItem.title} ${foundItem.description} ${colorB}`.toLowerCase();

  if (colorA && colorB && (colorA === colorB || colorA.includes(colorB) || colorB.includes(colorA))) {
    attributesScore += 6;
    reasons.push(`Matching color (${lostItem.color})`);
  } else if (colorA && fullTextB.includes(colorA)) {
    attributesScore += 4;
    reasons.push(`Color "${lostItem.color}" mentioned in both reports`);
  } else if (colorB && fullTextA.includes(colorB)) {
    attributesScore += 4;
    reasons.push(`Color "${foundItem.color}" mentioned in both reports`);
  }

  const brandA = String(lostItem.brand || '').trim().toLowerCase();
  const brandB = String(foundItem.brand || '').trim().toLowerCase();
  if (brandA && brandB && (brandA === brandB || brandA.includes(brandB) || brandB.includes(brandA))) {
    attributesScore += 4;
    reasons.push(`Matching brand (${lostItem.brand})`);
  } else if ((brandA && fullTextB.includes(brandA)) || (brandB && fullTextA.includes(brandB))) {
    attributesScore += 3;
    reasons.push(`Matching brand reference (${brandA || brandB})`);
  }

  // 5. Date proximity (0-5 pts)
  let dateScore = 0;
  if (lostItem.dateOccurred && foundItem.dateOccurred) {
    const lostMs = new Date(lostItem.dateOccurred).getTime();
    const foundMs = new Date(foundItem.dateOccurred).getTime();
    const diffDays = (foundMs - lostMs) / (1000 * 60 * 60 * 24);
    if (diffDays >= -1 && diffDays <= 3) {
      dateScore = 5;
      reasons.push('Reported within 3 days of each other');
    } else if (diffDays >= -3 && diffDays <= 14) {
      dateScore = 3;
      reasons.push('Reported within 2 weeks');
    } else if (Math.abs(diffDays) <= 30) {
      dateScore = 1;
    }
  }

  const totalScore = Math.min(
    100,
    categoryScore + locationScore + descriptionScore + attributesScore + dateScore
  );

  return {
    score: totalScore,
    breakdown: {
      category: categoryScore,
      location: locationScore,
      description: descriptionScore,
      attributes: attributesScore,
      date: dateScore,
    },
    reasons,
  };
}

/**
 * Finds and persists Smart Match suggestions for a given item against all open
 * opposite-type items. Sends notifications to both reporters for newly discovered matches.
 */
async function generateMatchesForItem(item, options = {}) {
  const threshold = options.threshold ?? env.matchThreshold;
  const notifyUsers = options.notify ?? true;

  if (!item || item.status !== 'open') return [];

  const oppositeType = item.type === 'lost' ? 'found' : 'lost';
  const candidates = await Item.find({
    type: oppositeType,
    status: 'open',
    _id: { $ne: item._id },
  });

  const savedMatches = [];
  const notificationsToSend = [];

  for (const candidate of candidates) {
    const lostItem = item.type === 'lost' ? item : candidate;
    const foundItem = item.type === 'found' ? item : candidate;

    const result = calculateMatchScore(lostItem, foundItem);
    if (result.score < threshold) continue;

    const existing = await Match.findOne({
      lostItem: lostItem._id,
      foundItem: foundItem._id,
    });

    if (existing) {
      existing.score = result.score;
      existing.breakdown = result.breakdown;
      existing.reasons = result.reasons;
      await existing.save();
      savedMatches.push(existing);
      continue;
    }

    const match = await Match.create({
      lostItem: lostItem._id,
      foundItem: foundItem._id,
      score: result.score,
      breakdown: result.breakdown,
      reasons: result.reasons,
      status: 'suggested',
      notified: notifyUsers && result.score >= 40,
    });

    savedMatches.push(match);

    if (notifyUsers && result.score >= 40) {
      const lostReporterId = String(lostItem.reporter);
      const foundReporterId = String(foundItem.reporter);

      notificationsToSend.push({
        user: lostItem.reporter,
        type: 'match',
        title: `Potential match found (${result.score}%)`,
        message: `Your lost item "${lostItem.title}" may match a found report: "${foundItem.title}" near ${foundItem.location}.`,
        relatedItem: foundItem._id,
        relatedMatch: match._id,
      });

      if (foundReporterId !== lostReporterId) {
        notificationsToSend.push({
          user: foundItem.reporter,
          type: 'match',
          title: `Potential owner match (${result.score}%)`,
          message: `Your found item "${foundItem.title}" may match a lost report: "${lostItem.title}" near ${lostItem.location}.`,
          relatedItem: lostItem._id,
          relatedMatch: match._id,
        });
      }
    }
  }

  if (notificationsToSend.length > 0) {
    await createManyNotifications(notificationsToSend);
  }

  return savedMatches.sort((a, b) => b.score - a.score);
}

/**
 * Populates match documents cleanly for API responses.
 */
function populateMatchQuery(query) {
  return query
    .populate({
      path: 'lostItem',
      populate: { path: 'reporter', select: 'name department' },
    })
    .populate({
      path: 'foundItem',
      populate: { path: 'reporter', select: 'name department' },
    });
}

module.exports = {
  tokenize,
  calculateMatchScore,
  generateMatchesForItem,
  populateMatchQuery,
};
