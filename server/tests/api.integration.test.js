process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');

let userOneToken;
let userTwoToken;
let adminToken;
let lostItemId;
let foundItemId;
let matchId;
let claimId;

describe('LostLink API End-to-End Integration', () => {
  before(async () => {
    await connectDB({ useInMemory: true });
    await User.create({
      name: 'Admin Tester',
      email: 'admin@test.edu',
      password: 'Password123!',
      role: 'admin',
    });
  });

  after(async () => {
    await disconnectDB();
  });

  it('returns healthy status from /api/health', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('registers two regular users and signs in admin', async () => {
    const r1 = await request(app).post('/api/auth/register').send({
      name: 'Alice Student',
      email: 'alice@test.edu',
      password: 'Password123!',
      department: 'CS',
    });
    assert.equal(r1.status, 201);
    assert.ok(r1.body.data.token);
    assert.equal(r1.body.data.user.role, 'user');
    assert.equal(r1.body.data.user.password, undefined);
    userOneToken = r1.body.data.token;

    const r2 = await request(app).post('/api/auth/register').send({
      name: 'Bob Finder',
      email: 'bob@test.edu',
      password: 'Password123!',
      department: 'Math',
    });
    assert.equal(r2.status, 201);
    userTwoToken = r2.body.data.token;

    // Duplicate email rejected with 409
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Dup',
      email: 'alice@test.edu',
      password: 'Password123!',
    });
    assert.equal(dup.status, 409);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.edu',
      password: 'Password123!',
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.token;
  });

  it('rejects unauthenticated item creation and invalid input', async () => {
    const unauth = await request(app).post('/api/items').send({});
    assert.equal(unauth.status, 401);

    const badPayload = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        type: 'lost',
        title: 'Hi',
        description: 'short',
        category: 'InvalidCategory',
        location: 'A',
        dateOccurred: 'not-a-date',
      });
    assert.equal(badPayload.status, 400);
    assert.equal(badPayload.body.success, false);
  });

  it('creates matching lost & found reports, generates Smart Match, and notifies both users', async () => {
    const lostRes = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        type: 'lost',
        title: 'Black Leather Wallet',
        description: 'Lost my black Fossil wallet with student ID inside near Central Library.',
        category: 'Wallet & ID Cards',
        location: 'Central Library',
        color: 'Black',
        brand: 'Fossil',
        dateOccurred: '2026-03-10',
      });
    assert.equal(lostRes.status, 201);
    lostItemId = lostRes.body.data.item._id;

    const foundRes = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({
        type: 'found',
        title: 'Found Black Wallet at Library',
        description: 'Found a black leather Fossil wallet containing an ID card on 2nd floor.',
        category: 'Wallet & ID Cards',
        location: 'Central Library',
        color: 'Black',
        brand: 'Fossil',
        dateOccurred: '2026-03-11',
      });
    assert.equal(foundRes.status, 201);
    foundItemId = foundRes.body.data.item._id;

    // Immediate Smart Match returned in response
    assert.ok(foundRes.body.data.matches.length >= 1);
    const match = foundRes.body.data.matches[0];
    assert.ok(match.score >= 80, `Expected match score >= 80, got ${match.score}`);
    matchId = match._id;

    // Both reporters received match notifications
    const n1 = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userOneToken}`);
    const n2 = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userTwoToken}`);

    assert.ok(n1.body.data.unreadCount >= 1);
    assert.ok(n2.body.data.unreadCount >= 1);
    assert.equal(n1.body.data.notifications[0].type, 'match');
    assert.equal(n2.body.data.notifications[0].type, 'match');
  });

  it('supports search and filter queries', async () => {
    const res = await request(app).get('/api/items?type=found&search=wallet&location=library');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.items.length, 1);
    assert.equal(res.body.data.items[0]._id, foundItemId);
    assert.ok(res.body.data.items[0].matchCount >= 1);
  });

  it('handles claim submission, prevents self-claim & duplicates, and supports admin approval', async () => {
    // Self-claim blocked
    const selfClaim = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({
        itemId: foundItemId,
        ownershipProof: 'It is my own report and I am testing self-claim blocking.',
        contactInfo: 'bob@test.edu',
      });
    assert.equal(selfClaim.status, 400);

    // Valid claim from Alice
    const claimRes = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        itemId: foundItemId,
        matchedItemId: lostItemId,
        ownershipProof: 'Contains my student ID card ending in 9912 and blue transit pass.',
        contactInfo: 'alice@test.edu',
      });
    assert.equal(claimRes.status, 201);
    claimId = claimRes.body.data.claim._id;

    // Duplicate pending claim blocked with 409
    const dupClaim = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        itemId: foundItemId,
        ownershipProof: 'Trying to submit a duplicate pending claim for testing.',
        contactInfo: 'alice@test.edu',
      });
    assert.equal(dupClaim.status, 409);

    // Regular user cannot access admin routes
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${userOneToken}`);
    assert.equal(forbidden.status, 403);

    // Admin approves claim -> resolves both items & confirms match
    const reviewRes = await request(app)
      .patch(`/api/admin/claims/${claimId}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'approved',
        adminNote: 'Verified student ID with campus desk.',
      });
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.data.claim.status, 'approved');

    const foundCheck = await request(app).get(`/api/items/${foundItemId}`);
    const lostCheck = await request(app).get(`/api/items/${lostItemId}`);
    assert.equal(foundCheck.body.data.item.status, 'resolved');
    assert.equal(lostCheck.body.data.item.status, 'resolved');

    const matchesCheck = await request(app).get('/api/matches?status=confirmed');
    assert.ok(matchesCheck.body.data.matches.some((m) => m._id === matchId));
  });

  it('returns clean 400 on invalid Mongo ObjectId and 404 on unknown route', async () => {
    const badId = await request(app).get('/api/items/not-a-valid-id');
    assert.equal(badId.status, 400);

    const notFound = await request(app).get('/api/does-not-exist');
    assert.equal(notFound.status, 404);
  });
});
