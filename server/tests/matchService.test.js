const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { calculateMatchScore, tokenize } = require('../src/services/matchService');

describe('Smart Match Engine - calculateMatchScore', () => {
  it('scores the classic black wallet near library pair very high (>= 80)', () => {
    const lost = {
      title: 'Black Leather Wallet',
      description: 'Lost a black Fossil leather wallet with student ID card near the library.',
      category: 'Wallet & ID Cards',
      location: 'Central Library',
      locationDetail: '2nd floor reading zone',
      color: 'Black',
      brand: 'Fossil',
      dateOccurred: '2026-03-10T10:00:00.000Z',
    };
    const found = {
      title: 'Found Black Wallet near Library',
      description: 'Found a black leather wallet with ID card under a desk in the library.',
      category: 'Wallet & ID Cards',
      location: 'Central Library',
      locationDetail: '2nd floor desks',
      color: 'Black',
      brand: 'Fossil',
      dateOccurred: '2026-03-11T09:00:00.000Z',
    };

    const result = calculateMatchScore(lost, found);
    assert.ok(result.score >= 80, `Expected high score >= 80, got ${result.score}`);
    assert.equal(result.breakdown.category, 30);
    assert.equal(result.breakdown.location, 25);
    assert.equal(result.breakdown.attributes, 10);
    assert.equal(result.breakdown.date, 5);
    assert.ok(result.reasons.length >= 3);
  });

  it('scores unrelated items very low (< 25)', () => {
    const lost = {
      title: 'Red Umbrella',
      description: 'Compact folding red umbrella with wooden handle.',
      category: 'Clothing & Accessories',
      location: 'Parking Lot A',
      color: 'Red',
      brand: 'Totes',
      dateOccurred: '2026-01-01T10:00:00.000Z',
    };
    const found = {
      title: 'Casio Scientific Calculator',
      description: 'Black engineering calculator left on desk during exam.',
      category: 'Electronics',
      location: 'Science Lab Building',
      color: 'Black',
      brand: 'Casio',
      dateOccurred: '2026-03-15T10:00:00.000Z',
    };

    const result = calculateMatchScore(lost, found);
    assert.ok(result.score < 25, `Expected low score < 25, got ${result.score}`);
  });

  it('recognizes partial overlapping locations and color mentioned in text', () => {
    const lost = {
      title: 'Silver Water Bottle',
      description: 'Insulated steel bottle with dents near the base.',
      category: 'Water Bottles & Lunchboxes',
      location: 'Sports Complex',
      color: 'Silver',
      dateOccurred: '2026-03-10T10:00:00.000Z',
    };
    const found = {
      title: 'Metal Bottle Found',
      description: 'Found a silver insulated bottle left by the bleachers.',
      category: 'Water Bottles & Lunchboxes',
      location: 'Sports Complex / Gym',
      color: '',
      dateOccurred: '2026-03-11T10:00:00.000Z',
    };

    const result = calculateMatchScore(lost, found);
    assert.ok(result.score >= 55, `Expected solid score >= 55, got ${result.score}`);
    assert.ok(result.breakdown.location >= 18);
    assert.ok(result.breakdown.attributes >= 4);
  });

  it('keeps same-category unrelated items below the match threshold (45)', () => {
    const lost = {
      title: 'Sony Wireless Earbuds Case',
      description: 'White earbuds charging case with blue sticker near coffee counter.',
      category: 'Electronics',
      location: 'Student Union / Cafeteria',
      color: 'White',
      brand: 'Sony',
      dateOccurred: '2026-03-10T10:00:00.000Z',
    };
    const found = {
      title: 'Casio Scientific Calculator',
      description: 'Black FX-991EX calculator left after thermodynamics exam.',
      category: 'Electronics',
      location: 'Science Lab Building',
      color: 'Black',
      brand: 'Casio',
      dateOccurred: '2026-03-12T10:00:00.000Z',
    };

    const result = calculateMatchScore(lost, found);
    assert.ok(result.score < 45, `Expected score < 45 to avoid false positive, got ${result.score}`);
  });

  it('tokenizes text by removing stopwords and simple plural suffixes', () => {
    const tokens = tokenize('My lost black wallets near the library!');
    assert.ok(tokens.has('black'));
    assert.ok(tokens.has('wallet'));
    assert.ok(tokens.has('library'));
    assert.ok(!tokens.has('the'));
    assert.ok(!tokens.has('lost'));
  });
});
