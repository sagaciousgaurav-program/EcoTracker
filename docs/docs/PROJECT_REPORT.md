# College Mini-Project Report: EcoTrack – Gamified Carbon Footprint Tracker

## 1. Abstract
Rising anthropogenic greenhouse gas (GHG) emissions demand individual awareness alongside systemic policy change. However, existing carbon footprint calculators often suffer from low user retention because they present static questionnaires without actionable daily feedback or behavioral reinforcement. **EcoTrack** is a full-stack gamified mobile application built with React Native (Expo), Node.js, Express.js, and MongoDB that enables users to log daily activities across transportation, electricity, food, and lifestyle categories, compute emissions in $\text{kg CO}_2\text{e}$ using documented scientific emission factors, and build sustainable habits through server-validated challenges, experience levels, achievement badges, and community leaderboards.

---

## 2. Introduction
Individual consumption choices—such as commuting modes, household electricity use, dietary preferences, and single-use plastics—contribute a substantial share of urban carbon footprints. EcoTrack bridges the gap between environmental science and daily habit formation by combining transparent carbon accounting with game mechanics (points, streaks, levels, badges, and leaderboards).

---

## 3. Existing System & Limitations
1. **Static Web Calculators:** Most traditional tools compute an annual estimate once and offer no daily activity tracking.
2. **Opaque Emission Factors:** Many apps use undocumented multipliers, mixing direct tailpipe emissions with lifecycle emissions without disclosure.
3. **Client-Side Manipulation:** Prototype gamified apps often calculate points on the client device, allowing trivial spoofing or duplicate reward claims.
4. **Low Engagement:** Without short-term goals (daily/weekly challenges) and social comparison, users abandon tracking within days.

---

## 4. Proposed System
EcoTrack introduces:
- **Centralized, Versioned Indian Emission Factors:** Stored in MongoDB (`EmissionFactor` collection) with explicit Indian sources (**CEA v20.0** Indian national grid factor, **ARAI Pune / CPCB / India GHG Program (WRI India, CII & TERI)** road and rail transport factors, **ICAR–IARI New Delhi** Pathak et al. 2010 Indian dietary lifecycle estimates, **NDDB / ICAR–NDRI** dairy factors, and **CPCB / CIPET** plastic packaging benchmarks), geographical scope, units, and baseline assumptions.
- **Append-Only Points Ledger (`PointsTransaction`):** Protected by a compound unique index `{ userId, source, sourceId }` that mathematically prevents duplicate challenge claims and enforces daily activity reward caps on the server.
- **Server-Validated Challenges:** Challenge completion is evaluated dynamically against the user's `Activity` documents within the challenge time window.
- **Timezone-Aware Aggregation Analytics:** MongoDB `$dateToString`, `$dateTrunc`, and `$facet` pipelines compute daily, weekly, monthly, and category distributions in the user's local timezone (`Asia/Kolkata`).

---

## 5. Requirements Analysis

### Hardware Requirements
- **Development Machine:** 64-bit processor, 8 GB RAM minimum, Wi-Fi network.
- **Mobile Device:** Android smartphone with Expo Go installed (Android 8.0+).

### Software Requirements
- **Frontend:** React Native 0.88, Expo SDK 58, React Navigation v7, Axios, React Native SVG, Expo SecureStore, AsyncStorage.
- **Backend:** Node.js v18+, Express.js 5, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `express-rate-limit`.
- **Database:** MongoDB Atlas (or embedded `mongodb-memory-server` for zero-config local execution).

---

## 6. System Architecture
```
[ React Native Expo App (15 Screens) ]
          │  HTTPS / REST JSON (Bearer JWT)
          ▼
[ Express.js API Layer: Rate Limiter → Helmet → Sanitizer → JWT Auth → Validator ]
          │
          ▼
[ Service Layer: CarbonService | ActivityService | PointsService | ChallengeService | AnalyticsService ]
          │
          ▼
[ Mongoose ODM → MongoDB (8 Indexed Collections) ]
```

---

## 7. Database Design
EcoTrack uses 8 collections with strict schema validation and compound indexes:
1. **Users:** `_id, name, email (unique), passwordHash (select:false), avatar, bio, dailyGoalKg, totalPoints, level, createdAt`
2. **EmissionFactors:** `_id, key (unique), category, activityType, unit, factor, scope, region, source, version, baselineKey, isLowCarbon, maxPerEntry`
3. **Activities:** `_id, userId (indexed), category, activityType, quantity, unit, emissionFactor, factorVersion, scope, co2Emission, avoidedCo2, occurredAt`
4. **Challenges:** `_id, templateKey, title, description, type, rule, target, unit, rewardPoints, startDate, endDate, isActive`
5. **UserChallenges:** `_id, userId, challengeId, progress, status, completedAt, claimedAt` — unique index on `{ userId, challengeId }`
6. **Achievements:** `_id, key (unique), title, description, icon, pointsRequired, criteria`
7. **UserAchievements:** `_id, userId, achievementId, unlockedAt` — unique index on `{ userId, achievementId }`
8. **PointsTransactions:** `_id, userId, points, source, sourceId, refId, description, createdAt` — unique index on `{ userId, source, sourceId }`

---

## 8. Implementation Details
- **Authentication & Security:** Passwords are hashed with `bcryptjs` (10 salt rounds). JWTs are stored in hardware-backed `expo-secure-store` on Android/iOS. All incoming payloads are sanitized against NoSQL operator injection (`$` and `.` keys stripped) and whitelisted via `express-validator`.
- **Emission Calculation Formula:**
  $$\text{CO}_2\text{e (kg)} = \text{quantity} \times \text{factor}$$
  When a documented baseline exists (e.g., walking vs. average solo car at $0.171\text{ kg CO}_2\text{e/km}$), avoided emissions are reported separately as an estimate against that baseline and never subtracted from actual emissions.
- **Gamification Levels:**
  1. Seedling (0 pts)
  2. Eco Explorer (200 pts)
  3. Green Warrior (600 pts)
  4. Earth Guardian (1,500 pts)
  5. Planet Hero (3,000 pts)

---

## 9. Testing
An automated integration test suite (`backend/tests/api.test.js`) using Node's native test runner and `supertest` validates:
1. User registration and login flow
2. Invalid credentials and duplicate email rejection (HTTP 401 / 409)
3. JWT authentication middleware and unauthorized access rejection
4. Server-side carbon emission calculation and factor metadata
5. Activity CRUD, server-side point calculation, ownership enforcement, and point reversal on deletion
6. Daily, weekly, monthly, and category MongoDB aggregation analytics
7. Challenge joining, backend progress verification, and duplicate reward claim prevention (HTTP 409 `ALREADY_CLAIMED`)
8. Global and weekly leaderboard sorting and email privacy enforcement
9. Request validation error formatting (HTTP 400)

---

## 10. Results
All 9 integration test suites pass (`pass 9, fail 0`) against a live MongoDB instance, and the Expo Android JavaScript bundle compiles cleanly across all 15 mobile screens.

---

## 11. Conclusion & Future Scope
EcoTrack demonstrates that combining transparent environmental accounting with tamper-resistant backend gamification creates an engaging mobile experience suitable for campus sustainability initiatives.

**Future Enhancements:**
- Integration with smart-meter APIs and Google Health Connect / step counters for automatic walk/cycle logging.
- Region-adaptive emission factor selection based on user state/grid zone.
- College department/hostel team competitions and push notifications.

---

## 12. References
1. Central Electricity Authority (CEA), Ministry of Power, Government of India, *CO₂ Baseline Database for the Indian Power Sector, Version 20.0* (Dec 2024).
2. India GHG Program (WRI India, CII & TERI) & Automotive Research Association of India (ARAI, Pune) / CPCB (MoEFCC), *India Specific Road & Rail Transport Emission Factors* (2015–2024).
3. Pathak, H., Jain, N., Bhatia, A., Patel, J., & Aggarwal, P. K. (2010), "Carbon Footprint of Indian Food Items," *Agriculture, Ecosystems & Environment*, 139(1–2): 66–73 (Division of Environmental Sciences, ICAR–Indian Agricultural Research Institute, New Delhi).
4. Central Pollution Control Board (CPCB, MoEFCC) & Central Institute of Petrochemicals Engineering & Technology (CIPET), *Life Cycle Assessment (LCA) Benchmarks for PET Packaging in India*.
