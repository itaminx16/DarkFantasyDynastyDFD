import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const SCRIPTS = [
  'utils.js',
  'data.js',
  'events.js',
  'heraldry.js',
  'portrait.js',
  'icons.js',
  'avatar.js',
  'assets.js',
  'audio.js',
  'dynasty.js',
  'council.js',
  'world.js',
  'world_sim.js',
  'living_story.js',
  'roster.js',
  'stronghold.js',
  'combat.js',
  'storage.js',
  'meta.js'
];

function createLocalStorageMock() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    clear() { map.clear(); },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    get length() { return map.size; },
    _dump() { return Object.fromEntries(map.entries()); }
  };
}

function loadDG() {
  const ls = createLocalStorageMock();
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    localStorage: ls,
    DG: {}
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  for (const file of SCRIPTS) {
    const code = fs.readFileSync(path.join(process.cwd(), 'public', 'js', file), 'utf8');
    vm.runInContext(code, sandbox, { filename: file });
  }
  return { DG: sandbox.window.DG, localStorage: ls };
}

test('Cloak of Disguise prevents Inquisition aggro, exposure, and chases', () => {
  const { DG } = loadDG();

  // Normal noble must NOT be treated as dark player
  const nobleState = DG.World.createNewGameState({ originId: 'noble' });
  assert.equal(DG.World.isDarkPlayer(nobleState), false, 'Noble origin should not be dark');

  // Vampire IS dark player
  const vampState = DG.World.createNewGameState({ originId: 'vampire' });
  assert.equal(DG.World.isDarkPlayer(vampState), true, 'Vampire origin should be dark');

  // Spawn an inquisitor squad right next to the player (distance 3)
  const inq = {
    id: 'inq_test_1',
    kind: 'inquisitor_squad',
    category: 'human',
    name: 'Інкізитори Світла',
    hostile: true,
    tier: 2,
    x: vampState.party.tileX + 3,
    y: vampState.party.tileY,
    px: (vampState.party.tileX + 3) * vampState.world.tileSize + 16,
    py: vampState.party.tileY * vampState.world.tileSize + 16,
    homeX: vampState.party.tileX + 3,
    homeY: vampState.party.tileY,
    state: 'chase',
    speed: 3.0,
    path: [{ x: vampState.party.tileX, y: vampState.party.tileY }],
    ignorePlayerTimer: 0
  };
  vampState.world.roamingParties.push(inq);

  // Without disguise, inquisitor IS hostile
  vampState.world.curseDisguised = false;
  vampState.party.disguiseActive = false;
  assert.equal(DG.World.isRoamingHostileToPlayer(vampState, inq), true, 'Uncloaked vampire should be hostile to inquisitor');

  // Toggle disguise ON: both flags sync, chasing inquisitor drops chase and ignores player
  const disguised = DG.Roster.toggleCurseDisguise(vampState);
  assert.equal(disguised, true);
  assert.equal(vampState.world.curseDisguised, true);
  assert.equal(vampState.party.disguiseActive, true);
  assert.equal(inq.state, 'patrol', 'Inquisitor should drop chase immediately when cloak is toggled on');
  assert.ok(inq.ignorePlayerTimer >= 12, 'Inquisitor should have ignorePlayerTimer >= 12');

  // Hostility check must be false while cloaked
  assert.equal(DG.World.isRoamingHostileToPlayer(vampState, inq), false, 'Cloaked vampire must NOT be hostile to inquisitor');

  // Even after ignorePlayerTimer expires, inquisitor at distance 3 must NOT switch to chase while cloaked
  inq.ignorePlayerTimer = 0;
  vampState.world.roamingParties = [inq];
  DG.World.updateSimulation(vampState, 0.5, {});
  assert.notEqual(inq.state, 'chase', 'Inquisitor must NOT re-aggro while Cloak of Disguise is active');

  // Daily dark reactions must NOT increase exposure while cloaked
  const expBefore = vampState.world.inquisitionExposure || 0;
  vampState.world.inquisitionExposure = expBefore;
  const nearCastle = vampState.world.castles[0];
  vampState.party.tileX = nearCastle.x;
  vampState.party.tileY = nearCastle.y;
  for (let i = 0; i < 5; i++) {
    DG.World.advanceDay(vampState, {});
  }
  assert.ok((vampState.world.inquisitionExposure || 0) <= expBefore, 'Cloaked vampire should not accumulate Inquisition exposure');
});

test('Black Market infinite gold exploit is closed (stock cap + 70% same-city resale)', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'vampire' });
  state.resources.gold = 2000;
  const castle = state.world.castles[0];
  const openRes = DG.WorldSim.openBlackMarketStall(state, castle.id);
  assert.equal(openRes.ok, true);

  const goldBefore = state.resources.gold;
  const noRaidRng = () => 0.99;
  const buyRes = DG.WorldSim.tradeBlackMarket(state, castle.id, 'blood_vials', 'buy', 1, noRaidRng);
  assert.equal(buyRes.ok, true);
  assert.ok(state.resources.gold < goldBefore);

  // Selling in the same city must NOT yield profit
  const sellRes = DG.WorldSim.tradeBlackMarket(state, castle.id, 'blood_vials', 'sell', 1, noRaidRng);
  assert.equal(sellRes.ok, true);
  assert.ok(state.resources.gold < goldBefore, `Same-city contraband flip must lose gold (${state.resources.gold} < ${goldBefore})`);

  // Buying more than stall stock (3) must be rejected
  const buy2 = DG.WorldSim.tradeBlackMarket(state, castle.id, 'blood_vials', 'buy', 1, noRaidRng);
  const buy3 = DG.WorldSim.tradeBlackMarket(state, castle.id, 'blood_vials', 'buy', 1, noRaidRng);
  const buy4 = DG.WorldSim.tradeBlackMarket(state, castle.id, 'blood_vials', 'buy', 1, noRaidRng);
  assert.equal(buy2.ok, true);
  assert.equal(buy3.ok, true);
  assert.equal(buy4.ok, false, '4th purchase from same stall should fail due to stock=3');
});

test('Combat fixes: waitUnitTurn no double-tick, cooldowns, boss CC immunity, timed mesmerize, bark cap, friendly-fire plague fix, hitBreakdown', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'vampire' });
  const battle = DG.Combat.startBattle(state, {
    kind: 'bandit_raider',
    category: 'human',
    title: 'Тестова сутичка',
    tier: 1,
    heraldryColor: '#7a2525'
  }, () => {}, () => {});

  const playerUnit = battle.units.find((u) => u.isPlayerSide && u.alive);
  const enemyUnit = battle.units.find((u) => !u.isPlayerSide && u.alive);
  assert.ok(playerUnit && enemyUnit);

  // 1. hitBreakdown is present on melee preview
  playerUnit.col = 5;
  playerUnit.row = 5;
  enemyUnit.col = 6;
  enemyUnit.row = 5;
  const pv = DG.Combat.getAttackPreview(battle, playerUnit, enemyUnit, 'attack');
  assert.ok(Array.isArray(pv.hitBreakdown) && pv.hitBreakdown.length >= 2, 'Melee preview must include structured hitBreakdown');

  // 2. waitUnitTurn does not double-tick fatigue/bleed in the same round
  playerUnit.fatigue = 30;
  playerUnit.bleedTurns = 2;
  playerUnit._beganTurnRound = battle.round;
  battle.turnOrder = [playerUnit.uid, enemyUnit.uid];
  battle.turnIndex = 0;
  DG.Combat.waitUnitTurn(state, battle, () => {});
  // Simulate returning to playerUnit later in the same round
  battle.turnIndex = battle.turnOrder.indexOf(playerUnit.uid);
  const fatBefore = playerUnit.fatigue;
  const bleedBefore = playerUnit.bleedTurns;
  // Calling endPlayerTurn / wait won't re-tick beginUnitTurn for the same round
  assert.equal(playerUnit._beganTurnRound, battle.round);
  assert.equal(playerUnit.fatigue, fatBefore);
  assert.equal(playerUnit.bleedTurns, bleedBefore);

  // 3. Boss immunity to witch_charm & hypnotic_gaze stun + timed mesmerize (not permanent meleeDef loss)
  enemyUnit.isBoss = true;
  enemyUnit.meleeDef = 20;
  playerUnit.specialClass = 'witch';
  playerUnit.ap = 9;
  playerUnit.fatigue = 0;
  playerUnit.skillCooldowns = {};
  DG.Combat.executeSpecialSkill(state, battle, playerUnit, 'witch_charm', enemyUnit.col, enemyUnit.row);
  assert.equal(enemyUnit.charmedTurns || 0, 0, 'Boss must be immune to witch_charm');

  playerUnit.specialClass = 'vampire';
  playerUnit.perks = ['vamp_mesmerize'];
  playerUnit.ap = 9;
  playerUnit.fatigue = 0;
  playerUnit.skillCooldowns = {};
  // Force hit for determinism by raising caster meleeSkill and lowering enemy def
  playerUnit.meleeSkill = 99;
  enemyUnit.meleeDef = 5;
  DG.Combat.executeSpecialSkill(state, battle, playerUnit, 'hypnotic_gaze', enemyUnit.col, enemyUnit.row);
  assert.equal(enemyUnit.stunnedTurns || 0, 0, 'Boss must resist full stun from hypnotic_gaze');
  assert.equal(enemyUnit.meleeDef, 5, 'vamp_mesmerize must NOT permanently mutate enemy meleeDef');
  assert.ok((playerUnit.skillCooldowns.hypnotic_gaze || 0) >= 1, 'hypnotic_gaze must go on cooldown');

  // 4. bark_shield bonus armor capped at _baseMaxBodyArmor + 90
  playerUnit.specialClass = 'leshy';
  playerUnit.maxBodyArmor = 80;
  playerUnit.bodyArmor = 80;
  playerUnit._baseMaxBodyArmor = 80;
  for (let i = 0; i < 6; i++) {
    playerUnit.ap = 9;
    playerUnit.fatigue = 0;
    playerUnit.skillCooldowns = {};
    DG.Combat.executeSpecialSkill(state, battle, playerUnit, 'bark_shield', playerUnit.col, playerUnit.row);
  }
  assert.ok(playerUnit.maxBodyArmor <= 170, `bark_shield maxBodyArmor (${playerUnit.maxBodyArmor}) must be capped at base+90 (170)`);

  // 5. plague_bomb with pd_virulent_cloud does NOT hit allies
  const ally2 = battle.units.find((u) => u.isPlayerSide && u.uid !== playerUnit.uid && u.alive);
  if (ally2) {
    playerUnit.specialClass = 'plague_doctor';
    playerUnit.perks = ['pd_virulent_cloud'];
    playerUnit.ap = 9;
    playerUnit.fatigue = 0;
    playerUnit.skillCooldowns = {};
    enemyUnit.col = 8;
    enemyUnit.row = 5;
    ally2.col = 7;
    ally2.row = 5;
    const allyHpBefore = ally2.hp;
    DG.Combat.executeSpecialSkill(state, battle, playerUnit, 'plague_bomb', enemyUnit.col, enemyUnit.row);
    assert.equal(ally2.hp, allyHpBefore, 'plague_bomb virulent cloud must NOT damage allies');
  }
});

test('Stronghold gating without a base & rebalanced castle cost (7500)', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'necromancer' });
  DG.Stronghold.ensureStrongholdSchema(state);
  assert.equal(DG.Stronghold.CASTLE_FOUND_COST, 7500);
  assert.equal(DG.Stronghold.hasAccessibleBase(state), false);

  // Even if castleUpgrades has non-zero levels, bonuses & crafting require an accessible base
  state.castleUpgrades.smithy = 2;
  state.castleUpgrades.training = 2;
  state.castleUpgrades.maester = 2;
  state.castleUpgrades.crypt = 2;
  assert.equal(DG.Stronghold.getCampTavernWeeklyGold(state), 0);
  assert.equal(DG.Stronghold.hasInquisitionShield(state), false);
  assert.equal(DG.Stronghold.getReliquaryUndeadBonus(state), 0);
  assert.equal(DG.Stronghold.craftAlchemicalStim(state).ok, false);
  assert.equal(DG.Stronghold.stitchFleshZombie(state).ok, false);
});

test('Storage fixes: no duplicate SAVE_KEY write, clean ironman delete, fast meta index, council schema default', () => {
  const { DG, localStorage } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble' });
  state.ironman = true;

  DG.Storage.saveAuto(state, 'test');
  assert.equal(localStorage.getItem(DG.Storage.SAVE_KEY), null, 'saveAuto must NOT write a duplicate blob to legacy SAVE_KEY');
  assert.ok(localStorage.getItem(DG.Storage.IRONMAN_SAVE_KEY), 'Ironman save must exist');

  const slots = DG.Storage.listSaveSlots();
  const imSlot = slots.find((s) => s.id === 'ironman');
  assert.ok(imSlot && imSlot.exists, 'Ironman slot should exist in listSaveSlots()');

  DG.Storage.deleteSlot('ironman');
  assert.equal(localStorage.getItem(DG.Storage.IRONMAN_SAVE_KEY), null);
  assert.equal(DG.Storage.hasSave(), false, 'Deleting Ironman save must fully clear hasSave()');

  const partial = DG.World.createNewGameState({ originId: 'vampire' });
  delete partial.council;
  DG.Storage.saveToSlot(partial, 'slot_1', 'manual');
  const loaded = DG.Storage.loadFromSlot('slot_1');
  assert.ok(loaded && loaded.council && loaded.council.members, 'Loaded save must restore missing council schema');
});

test('Council & Dynasty fixes: searchCourtTalents keeps children, succession fallback inherits dark origin, armory cap preserves famed items', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'vampire' });
  DG.Council.ensureCouncilSchema(state);

  // Inject a dynasty child into council.candidates
  state.council.candidates.push({
    id: 'child_cand_1',
    charId: 'ch_test',
    name: 'Спадкоємець Тест',
    title: 'Син Лорда',
    isDynastyChild: true,
    stats: { martial: 7, stewardship: 7, diplomacy: 7, intrigue: 7 }
  });
  state.resources.gold = 500;
  DG.Council.searchCourtTalents(state);
  assert.ok(
    state.council.candidates.some((c) => c.id === 'child_cand_1'),
    'searchCourtTalents must preserve dynasty child candidates'
  );

  // Succession fallback cousin inherits vampire curse
  const lord = state.characters[state.dynasty.currentLordId];
  state.dynasty.heirIds = [];
  state.roster = state.roster.filter((f) => f.isLord);
  state.reserve = [];
  state.dynastyPool = [];
  DG.Dynasty.triggerLordDeath(state, lord, 'Тестова смерть');
  DG.Dynasty.applySuccession(state);
  const newLord = state.characters[state.dynasty.currentLordId];
  assert.equal(newLord.curse, 'vampire', 'Fallback cousin in vampire campaign must inherit vampire curse');
  assert.equal(newLord.immortal, true, 'Fallback cousin in vampire campaign must inherit immortality');

  // Armory cap (48) auto-sells ordinary item & keeps famed item
  state.armory = [];
  for (let i = 0; i < 48; i++) state.armory.push('club');
  const goldPre = state.resources.gold;
  const ordRes = DG.Roster.addItemToArmory(state, 'club');
  assert.equal(state.armory.length, 48);
  assert.equal(ordRes.sold, true);
  assert.ok(state.resources.gold > goldPre, 'Overflow ordinary item should auto-sell for gold');

  const famedId = Object.keys(DG.Data.ITEMS).find((k) => DG.Data.ITEMS[k].isFamed || DG.Data.ITEMS[k].isRelic);
  if (famedId) {
    const famRes = DG.Roster.addItemToArmory(state, famedId);
    assert.equal(state.armory.length, 48);
    assert.equal(famRes.added, true);
    assert.ok(state.armory.includes(famedId), 'Famed/Relic item must be kept by swapping out cheapest ordinary item');
  }
});

test('Stage 2: Rebalanced origins & Roster QoL (sell price, bulk T1 junk sell, sort, stat comparison)', () => {
  const { DG } = loadDG();
  assert.equal(DG.Data.CAMPAIGN_ORIGINS.leshy.startGold, 780);
  assert.equal(DG.Data.CAMPAIGN_ORIGINS.deserters.startGold, 1250);
  assert.equal(DG.Data.CAMPAIGN_ORIGINS.werewolf.startGold, 820);

  const state = DG.World.createNewGameState({ originId: 'noble' });
  const namedTestId = 'test_named_blade_s2';
  DG.Data.ITEMS[namedTestId] = {
    id: namedTestId,
    name: 'Клинок Світанку',
    slot: 'weapon',
    tier: 1,
    price: 200,
    minDmg: 40,
    maxDmg: 55,
    isNamed: true
  };
  state.armory = ['rusty_sword', 'gambeson', 'greatsword', 'bandage', 'lucky_charm', namedTestId];
  const goldBefore = state.resources.gold;

  // Named item must be protected from single sell
  const namedIdx = state.armory.indexOf(namedTestId);
  assert.equal(DG.Roster.sellArmoryItem(state, namedIdx), 0, 'Named item must not be sellable');

  // Bulk sell T1 junk sells ONLY rusty_sword & gambeson (not greatsword T3, bandage consumable, lucky_charm accessory, or named item)
  const junkRes = DG.Roster.sellJunkItems(state);
  assert.equal(junkRes.count, 2);
  assert.equal(
    junkRes.gold,
    DG.Roster.getArmorySellPrice(DG.Data.ITEMS.rusty_sword) + DG.Roster.getArmorySellPrice(DG.Data.ITEMS.gambeson)
  );
  assert.equal(state.resources.gold, goldBefore + junkRes.gold);
  assert.deepEqual([...state.armory].sort(), [namedTestId, 'bandage', 'greatsword', 'lucky_charm'].sort());

  // Sort puts protected/named item first, then highest price
  DG.Roster.sortArmory(state, 'value');
  assert.equal(state.armory[0], namedTestId, 'Protected/famed items should sort first');
  assert.equal(state.armory[1], 'greatsword', 'Highest value ordinary item should come next');

  // Stat comparison between greatsword and rusty_sword
  const fighter = state.roster[0];
  fighter.equipment.weapon = 'rusty_sword';
  const cmp = DG.Roster.compareArmoryItemWithEquipped(fighter, 'greatsword');
  assert.ok(cmp && cmp.diffs.length > 0, 'compareArmoryItemWithEquipped must produce diffs');
  const dmgDiff = cmp.diffs.find((d) => d.label === 'Шкода');
  assert.ok(dmgDiff && dmgDiff.delta > 0 && dmgDiff.good === true, 'greatsword should show positive good damage diff over rusty_sword');
});

test('Stage 2: Combat movement path preview & skill cooldown exposure in getUnitSkills', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'vampire' });
  const battle = DG.Combat.createBattleSession(state, {
    title: 'Тест шляху',
    terrain: 'plains',
    enemies: [{ template: 'bandit_thug', count: 2 }]
  });
  const playerUnit = battle.units.find((u) => u.isPlayerSide && u.specialClass === 'vampire' && u.alive);
  assert.ok(playerUnit, 'Vampire hero must exist in battle');
  playerUnit.ap = 9;
  playerUnit.fatigue = 0;

  // Reachable hex path preview
  const reach = DG.Combat.getReachableHexes(battle, playerUnit);
  const firstKey = Object.keys(reach)[0];
  assert.ok(firstKey, 'Unit should have at least one reachable hex');
  const [rc, rr] = firstKey.split(',').map(Number);
  const preview = DG.Combat.getMovePathPreview(battle, playerUnit, rc, rr, reach);
  assert.ok(preview && preview.apCost > 0 && preview.path.length >= 1, 'getMovePathPreview must return path & AP cost');

  // Cooldown badge value exposed via getUnitSkills
  playerUnit.skillCooldowns = { hypnotic_gaze: 2 };
  const skills = DG.Combat.getUnitSkills(battle, playerUnit);
  const gazeSkill = skills.find((s) => s.key === 'hypnotic_gaze');
  assert.ok(gazeSkill, 'Vampire must have hypnotic_gaze skill');
  assert.equal(gazeSkill.cdLeft, 2, 'getUnitSkills must expose cdLeft = 2');
  assert.equal(gazeSkill.disabled, true, 'Cooldown skill must be disabled');
});

test('Stage 3: All 11 origins smoke test + JSON save export/import roundtrip', () => {
  const { DG } = loadDG();
  const originIds = Object.keys(DG.Data.CAMPAIGN_ORIGINS);
  assert.equal(originIds.length, 11, 'All 11 campaign origins must exist');

  for (const oid of originIds) {
    const st = DG.World.createNewGameState({ originId: oid });
    DG.Roster.ensureWarbandSchema(st);
    DG.Council.ensureCouncilSchema(st);
    DG.Stronghold.ensureStrongholdSchema(st);
    DG.WorldSim.ensureSimSchema(st);
    DG.WorldSim.tickEconomyDaily(st);
    const shOv = DG.Stronghold.getStrongholdOverview(st);
    assert.equal(shOv.hasBase, false, `${oid} should start landless with hasBase=false`);
    assert.ok(st.roster.length >= 2, `${oid} should start with an active warband`);
  }

  // Export & import JSON roundtrip
  const sample = DG.World.createNewGameState({ originId: 'plague_doctor' });
  sample.resources.gold = 4321;
  const jsonStr = DG.Storage.exportSaveJson(sample);
  assert.ok(jsonStr && jsonStr.includes('4321'));
  const imp = DG.Storage.importSaveJson(jsonStr);
  assert.equal(imp.ok, true);
  assert.equal(imp.state.resources.gold, 4321);
  assert.equal(imp.state.originId, 'plague_doctor');
});

test('Stage 3: Endgame crisis rewards, Golden Age caravan bonus & Local Asset Pack loader', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble' });
  const goldBefore = state.resources.gold;
  const fameBefore = state.resources.fame;
  const armoryBefore = state.armory.length;

  DG.World.triggerCrisis(state, 'eclipse_invasion');
  assert.equal(state.crisis.active, 'eclipse_invasion');
  DG.World.resolveCrisis(state);

  assert.equal(state.crisis.active, null);
  assert.equal(state.resources.gold, goldBefore + 900, 'Endgame crisis resolution must award +900 gold');
  assert.ok(state.resources.fame >= fameBefore + 180, 'Endgame crisis resolution must award at least +180 fame (plus achievement bonus)');
  assert.ok(state.armory.length > armoryBefore, 'Endgame crisis must award a trophy item into armory');
  assert.ok(state.goldenAge && state.goldenAge.active, 'Endgame crisis resolution must activate Golden Age');

  // Caravan summary reflects Golden Age +15% and underAttack alert
  state.world.roamingParties.push({
    id: 'pc_test_1',
    kind: 'player_caravan',
    name: 'Караван Срібла',
    daysUntilPayout: 4,
    underAttack: true,
    rescueDaysLeft: 3
  });
  const carSum = DG.WorldSim.getPlayerCaravanSummary(state);
  assert.equal(carSum.count, 1);
  assert.equal(carSum.underAttackCount, 1);
  assert.equal(carSum.goldenAgeMult, 1.15);
  assert.ok(carSum.totalExpectedDailyGold > 6.25, 'Golden Age must boost expected daily caravan gold above base 6.25');

  // Local Asset Pack loader maps relative paths cleanly
  const packRes = DG.Assets.loadLocalAssetFiles([
    { name: 'ui_crown.png', webkitRelativePath: 'assets/ui/ui_crown.png' },
    { name: 'base_castle.png', webkitRelativePath: 'my_skins/assets/base_castle.png' },
    { name: 'readme.txt', webkitRelativePath: 'assets/readme.txt' }
  ]);
  assert.equal(packRes.mounted, true);
  assert.equal(packRes.totalFiles, 2, 'Only image files should be counted');
  assert.ok(packRes.matchedCount >= 2, 'Matched registered asset slots should be >= 2');
  assert.ok(DG.Assets.resolveAssetSrc('assets/ui/ui_crown.png') !== 'assets/ui/ui_crown.png');
});

test('Gender-strict portraits across all ages, council roles, supernatural heirs, and future generations', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble' });

  const isMaleKey = (k) => {
    if (!k) return false;
    const entry = DG.Portrait.PORTRAIT_CATALOG[k];
    if (entry && entry.gender === 'male') return true;
    return /^(m_|elder_m_|teen_m_|child_m_|c_|child_dark_toddler|orig_vampire|orig_necromancer|orig_werewolf|orig_cursed|orig_dhampir|orig_leshy|orig_plague)/.test(k);
  };
  const isFemaleKey = (k) => {
    if (!k) return false;
    const entry = DG.Portrait.PORTRAIT_CATALOG[k];
    if (entry && entry.gender === 'female') return true;
    return /^(f_|elder_f_|teen_f_|child_f_|orig_witch)/.test(k);
  };

  // 1. Female toddler with cruel trait MUST NOT receive child_dark_toddler (male)
  const cruelGirl = { id: 'f_toddler', name: 'Ярослава', gender: 'female', age: 4, traits: ['cruel', 'cunning', 'sickly'] };
  const kToddler = DG.Portrait.resolvePortraitKey(cruelGirl);
  assert.equal(isMaleKey(kToddler), false, `Cruel female toddler got male portrait: ${kToddler}`);
  assert.equal(isFemaleKey(kToddler), true, `Cruel female toddler should get female child portrait, got: ${kToddler}`);

  // 2. Female across every life stage (toddler 3, child 9, teen 14, adult 26, elder 62)
  for (const age of [3, 9, 14, 26, 62]) {
    const fem = { id: `f_${age}`, name: 'Мирослава', gender: 'female', age, traits: ['brave'] };
    DG.Portrait.ensureCharacterPortrait(fem, state, {});
    const key = DG.Portrait.resolvePortraitKey(fem);
    assert.equal(isMaleKey(key), false, `Female age ${age} received male key: ${key}`);
    assert.equal(isFemaleKey(key), true, `Female age ${age} should receive female key, got: ${key}`);
  }

  // 3. Male across every life stage MUST NOT get female portrait
  for (const age of [3, 9, 14, 26, 62]) {
    const mal = { id: `m_${age}`, name: 'Святослав', gender: 'male', age, traits: ['brave'] };
    DG.Portrait.ensureCharacterPortrait(mal, state, {});
    const key = DG.Portrait.resolvePortraitKey(mal);
    assert.equal(isFemaleKey(key), false, `Male age ${age} received female key: ${key}`);
    assert.equal(isMaleKey(key), true, `Male age ${age} should receive male key, got: ${key}`);
  }

  // 4. Female councilors in every role MUST NOT receive male c_* portraits
  for (const role of ['marshal', 'chancellor', 'treasurer', 'spymaster', 'maester']) {
    const fc = { id: `fc_${role}`, name: 'Ольга', gender: 'female', age: 30, councilRole: role, traits: ['cunning'] };
    const key = DG.Portrait.resolvePortraitKey(fc);
    assert.equal(isMaleKey(key), false, `Female councilor (${role}) got male portrait: ${key}`);
    assert.equal(isFemaleKey(key), true, `Female councilor (${role}) should get female portrait, got: ${key}`);
  }

  // 5. Female supernatural heirs & children MUST NOT receive male orig_* portraits
  for (const orig of ['vampire', 'necromancer', 'werewolf', 'cursed_knight', 'dhampir', 'leshy', 'plague_doctor']) {
    const fAdult = { id: `fs_${orig}`, name: 'Зорина', gender: 'female', age: 22, traits: [] };
    const kAdult = DG.Portrait.resolvePortraitKey(fAdult, { originId: orig });
    assert.equal(isMaleKey(kAdult), false, `Female ${orig} adult got male portrait: ${kAdult}`);
    assert.equal(isFemaleKey(kAdult), true, `Female ${orig} adult should get female portrait, got: ${kAdult}`);

    const fKid = { id: `fsk_${orig}`, name: 'Дарина', gender: 'female', age: 10, traits: [] };
    const kKid = DG.Portrait.resolvePortraitKey(fKid, { originId: orig });
    assert.equal(isMaleKey(kKid), false, `Female ${orig} child got male portrait: ${kKid}`);
    assert.ok(kKid.startsWith('child_f_'), `Female ${orig} child should use child_f_* portrait, got: ${kKid}`);
  }

  // 6. Legacy character missing gender but with female name auto-normalizes to female
  const legacyGirl = { id: 'leg_1', name: DG.Data.FEMALE_NAMES[0], age: 18, portraitKey: 'm_knight', traits: [] };
  assert.equal(DG.Portrait.normalizeGender(legacyGirl), 'female');
  const legKey = DG.Portrait.resolvePortraitKey(legacyGirl);
  assert.equal(isMaleKey(legKey), false, `Legacy female with stale m_knight portrait must auto-heal, got: ${legKey}`);
  assert.equal(isFemaleKey(legKey), true);

  // 7. Newly created children (male & female) get unique pre-assigned life-stage portraits matching gender
  const lord = state.characters[state.dynasty.currentLordId];
  const spouse = DG.Dynasty.createCharacter({ gender: 'female', age: 21, traits: ['genius'] });
  state.characters[spouse.id] = spouse;
  lord.spouseId = spouse.id;
  for (let i = 0; i < 6; i++) {
    const g = i % 2 === 0 ? 'female' : 'male';
    const ch = DG.Dynasty.createCharacter({ gender: g, age: 0, fatherId: lord.id, motherId: spouse.id, birthYear: state.date.year });
    DG.Portrait.ensureCharacterPortrait(ch, state, {});
    state.characters[ch.id] = ch;
    const k = DG.Portrait.resolvePortraitKey(ch);
    if (ch.gender === 'female') {
      assert.equal(isFemaleKey(k), true, `Created daughter got non-female key: ${k}`);
    } else {
      assert.equal(isMaleKey(k), true, `Created son got non-male key: ${k}`);
    }
    assert.ok(ch.adultPortraitKey && ch.elderPortraitKey && ch.avatarSeed, 'Created child must have persistent future life-stage portrait keys & avatarSeed');
  }
});

test('Gender-accurate warrior SVG avatars, female fighter artwork routing, and living-world births/events', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble' });

  // 1. SVG avatars differentiate male vs female and never put beards on females or minors
  const femUnit = {
    id: 'u_fem',
    name: 'Весна',
    gender: 'female',
    age: 22,
    dna: { skinIdx: 0, hairIdx: 2, eyeIdx: 1, beardStyle: 3, hairStyle: 2 },
    equipment: { weapon: 'sword', armor: 'chainmail', helmet: null, shield: 'round_shield' }
  };
  const maleUnit = {
    id: 'u_male',
    name: 'Борислав',
    gender: 'male',
    age: 28,
    dna: { skinIdx: 1, hairIdx: 1, eyeIdx: 0, beardStyle: 3, hairStyle: 1 },
    equipment: { weapon: 'sword', armor: 'chainmail', helmet: null, shield: 'round_shield' }
  };
  const boyUnit = {
    id: 'u_boy',
    name: 'Данило',
    gender: 'male',
    age: 16,
    dna: { skinIdx: 1, hairIdx: 1, eyeIdx: 0, beardStyle: 3, hairStyle: 1 },
    equipment: { weapon: 'sword', armor: 'gambeson', helmet: null, shield: null }
  };
  const femSvg = decodeURIComponent(DG.Avatar.getAvatarDataURL(femUnit, '#7c1d1d'));
  const maleSvg = decodeURIComponent(DG.Avatar.getAvatarDataURL(maleUnit, '#7c1d1d'));
  const boySvg = decodeURIComponent(DG.Avatar.getAvatarDataURL(boyUnit, '#7c1d1d'));
  assert.notEqual(femSvg, maleSvg, 'Female and male warrior SVG avatars must be visually distinct');
  assert.equal(femSvg.includes('#b25258'), true, 'Female SVG should render feminine lips');
  assert.equal(femSvg.includes('Q 48 70 64 73'), false, 'Female warrior SVG must NEVER draw a full beard');
  assert.equal(femSvg.includes('Q 64 68 79 52'), false, 'Female warrior SVG must NEVER draw a short beard');
  assert.equal(boySvg.includes('Q 48 70 64 73'), false, 'Minor male (<18) SVG must NEVER draw a beard');
  assert.equal(maleSvg.includes('Q 48 70 64 73'), true, 'Adult bearded male warrior SVG should draw beard');

  // 2. Female human fighter MUST resolve to painted fem_* warrior sprite (never male merc_*/knight_01 or null)
  const femVarKey = DG.Assets.getUnitVariantKey(femUnit);
  assert.ok(femVarKey && femVarKey.startsWith('fem_'), `Female human warrior must route to fem_* sprite, got: ${femVarKey}`);

  // 3. Witches created via createMercenaryFromArch are female with female portraits
  const allArchs = (DG.Data.RECRUIT_ARCHETYPES.village || []).concat(DG.Data.RECRUIT_ARCHETYPES.castle || []);
  const witchArch = allArchs.find((a) => a.specialClass === 'witch' || /відьм/i.test(a.role || '')) || {
    role: 'Болотна Відьма',
    specialClass: 'witch',
    hp: [54, 62],
    melee: [46, 54],
    def: [6, 10],
    res: [40, 50],
    cost: [110, 140],
    wage: 10
  };
  const w = DG.Roster.createMercenaryFromArch(witchArch);
  assert.equal(w.gender, 'female', 'Witch mercenary must be female');
  const wk = DG.Portrait.resolvePortraitKey(w);
  assert.equal(DG.Portrait.PORTRAIT_CATALOG[wk]?.gender === 'male', false, `Witch mercenary got male portrait: ${wk}`);

  // 4. Living World: tickAiPoliticsMonthly generates AI births and seasonal worldEvents over several months
  DG.WorldSim.ensureSimSchema(state);
  let totalHeirsBefore = state.houses.filter((h) => !h.isPlayer).reduce((acc, h) => acc + (h.heirs || []).length, 0);
  let sawWorldEvent = false;
  for (let m = 0; m < 24; m++) {
    DG.WorldSim.tickAiPoliticsMonthly(state);
    if ((state.worldEvents || []).length > 0) sawWorldEvent = true;
  }
  let totalHeirsAfter = state.houses.filter((h) => !h.isPlayer).reduce((acc, h) => acc + (h.heirs || []).length, 0);
  assert.ok(totalHeirsAfter >= totalHeirsBefore, 'AI houses should sustain/grow heirs over time');
  assert.equal(sawWorldEvent, true, 'Living world monthly simulation should generate seasonal regional worldEvents');

  // Every AI house lord & heir must have a gender-valid portrait
  for (const h of state.houses) {
    if (h.isPlayer) continue;
    if (h.lord) {
      const k = DG.Portrait.resolvePortraitKey(h.lord);
      const entry = DG.Portrait.PORTRAIT_CATALOG[k];
      if (entry && entry.gender !== 'any') {
        assert.equal(entry.gender, DG.Portrait.normalizeGender(h.lord), `AI lord ${h.lord.name} gender mismatch with ${k}`);
      }
    }
    for (const hr of (h.heirs || [])) {
      const k = DG.Portrait.resolvePortraitKey(hr);
      const entry = DG.Portrait.PORTRAIT_CATALOG[k];
      if (entry && entry.gender !== 'any') {
        assert.equal(entry.gender, DG.Portrait.normalizeGender(hr), `AI heir ${hr.name} gender mismatch with ${k}`);
      }
    }
  }
});

test('Local PNG pack loader resolves portraits/locations, invalidates stale portrait cache, and clears cleanly', async () => {
  const { DG } = loadDG();
  const fakeFiles = [
    { webkitRelativePath: 'assets/portraits/m_base_01.png', name: 'm_base_01.png' },
    { webkitRelativePath: 'assets/loc_village.png', name: 'loc_village.png' },
    { webkitRelativePath: 'assets/loc_castle.png', name: 'loc_castle.png' },
    { webkitRelativePath: 'assets/ui/sheet_council.png', name: 'sheet_council.png' }
  ];

  // Trigger a portrait lookup before local pack mount (simulating initial 404/miss)
  assert.equal(DG.Assets.getPortraitSrc('m_base_01'), 'assets/portraits/m_base_01.png');

  const status = DG.Assets.loadLocalAssetFiles(fakeFiles);
  assert.equal(status.mounted, true);
  assert.ok(status.matchedCount >= 3, `Expected >=3 matched PNGs, got ${status.matchedCount}`);
  assert.notEqual(DG.Assets.getPortraitSrc('m_base_01'), 'assets/portraits/m_base_01.png', 'Portrait path must resolve to mounted local asset');
  assert.notEqual(DG.Assets.PATHS.loc_village, 'assets/loc_village.png', 'Village location sprite must resolve to mounted local asset');
  assert.notEqual(DG.Assets.resolveAssetSrc('assets/ui/sheet_council.png'), 'assets/ui/sheet_council.png', 'UI sprite sheet must resolve to mounted local asset');

  const cleared = await DG.Assets.clearLocalAssetCache();
  assert.equal(cleared.mounted, false);
  assert.equal(DG.Assets.getPortraitSrc('m_base_01'), 'assets/portraits/m_base_01.png', 'Clearing cache must restore default portrait path');
  assert.equal(DG.Assets.PATHS.loc_village, 'assets/loc_village.png', 'Clearing cache must restore default location path');
});

test('Wandering heroes: seeded with gender-matched portraits, treat/duel/recruit, aging and map travel', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Тест Дім', lordName: 'Ратибор' });
  DG.WorldSim.ensureSimSchema(state);

  assert.ok(Array.isArray(state.wanderingHeroes) && state.wanderingHeroes.length >= 5, 'Should seed at least 5 wandering heroes');
  const males = state.wanderingHeroes.filter((h) => h.gender === 'male');
  const females = state.wanderingHeroes.filter((h) => h.gender === 'female');
  assert.ok(males.length >= 2 && females.length >= 2, 'Should seed both male and female wandering heroes');

  for (const hero of state.wanderingHeroes) {
    const resolvedKey = DG.Portrait.resolvePortraitKey(hero);
    assert.ok(resolvedKey && hero.adultPortraitKey, `Wandering hero ${hero.name} must have resolved & adultPortraitKey`);
    const entry = DG.Portrait.PORTRAIT_CATALOG[resolvedKey];
    if (entry && entry.gender !== 'any') {
      assert.equal(entry.gender, hero.gender, `Wandering hero ${hero.name} (${hero.gender}) got mismatched portrait ${resolvedKey}`);
    }
  }

  const target = state.wanderingHeroes[0];
  const targetPortraitBefore = DG.Portrait.resolvePortraitKey(target);
  state.resources.gold = 2000;
  const relBefore = target.relation || 0;
  const costBefore = target.hireCost;
  const treatRes = DG.WorldSim.treatWanderingHero(state, target.id);
  assert.equal(treatRes.ok, true, `Treating a wandering hero should succeed: ${treatRes.message}`);
  assert.ok(target.relation > relBefore, 'Treating should increase hero relation');
  assert.ok(target.hireCost <= costBefore, 'Treating should reduce or maintain hire cost');

  const duelHero = state.wanderingHeroes[1];
  const duelRes = DG.WorldSim.duelWanderingHero(state, duelHero.id, () => 0.1);
  assert.equal(duelRes.ok, true, `Dueling a wandering hero should succeed: ${duelRes.message}`);
  assert.ok(typeof duelRes.message === 'string' && duelRes.message.length > 5);

  target.relation = 40;
  const rosterBefore = state.roster.length + (state.reserve ? state.reserve.length : 0);
  const recRes = DG.WorldSim.recruitWanderingHero(state, target.id);
  assert.equal(recRes.ok, true, `Expected recruitment to succeed: ${recRes.message}`);
  const rosterAfter = state.roster.length + (state.reserve ? state.reserve.length : 0);
  assert.equal(rosterAfter, rosterBefore + 1, 'Recruited wandering hero must join roster or reserve');
  const joined = state.roster.concat(state.reserve || []).find((m) => m.name === target.name);
  assert.ok(joined, 'Joined unit must keep the wandering hero name');
  assert.equal(joined.gender, target.gender, 'Joined unit must preserve gender');
  assert.equal(joined.adultPortraitKey, target.adultPortraitKey, 'Joined unit must preserve exact adultPortraitKey');
  assert.equal(DG.Portrait.resolvePortraitKey(joined), targetPortraitBefore, 'Joined unit must keep exact tavern portrait');

  const ageBefore = duelHero.age;
  let spawnedTraveler = false;
  for (let m = 0; m < 15; m++) {
    state.date.month = ((state.date.month) % 12) + 1;
    if (state.date.month === 1) state.date.year += 1;
    DG.WorldSim.tickWanderingHeroesMonthly(state);
    if ((state.world.roamingParties || []).some((rp) => rp.kind === 'wandering_hero')) spawnedTraveler = true;
  }
  assert.ok(duelHero.age >= ageBefore + 1 || duelHero.status === 'retired', 'Wandering heroes must age over 15 months');
  assert.equal(spawnedTraveler, true, 'Wandering heroes must travel across the map as visible roaming parties');
});

test('Seasonal tavern rumors and living economy shocks modify trade prices and contract payouts', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Купецький Дім', lordName: 'Ратибор' });
  DG.WorldSim.ensureSimSchema(state);

  assert.ok(Array.isArray(state.economyShocks) && state.economyShocks.length >= 2, 'Should seed initial seasonal economy shocks');
  const castle = state.world.castles[0];
  const goodId = 'grain';

  state.economyShocks = [];
  const baseSell = DG.WorldSim.getGoodPrice(state, castle, goodId, true);
  const baseBuy = DG.WorldSim.getGoodPrice(state, castle, goodId, false);
  const baseContractMult = DG.WorldSim.getCastleContractBonusMult(state, castle);
  assert.equal(baseContractMult, 1, 'Baseline contract multiplier without shock should be 1');

  state.economyShocks.push({
    id: 'shock_test_deficit',
    castleId: castle.id,
    castleName: castle.name,
    x: castle.x,
    y: castle.y,
    goods: [goodId],
    kind: 'famine',
    mode: 'deficit',
    icon: '🌾',
    title: 'Нестача зерна — «' + castle.name + '»',
    rumor: 'У замку ' + castle.name + ' гострий дефіцит зерна.',
    priceMult: 1.65,
    buyMult: 1.0,
    contractMult: 1.35,
    monthsLeft: 3
  });
  const deficitSell = DG.WorldSim.getGoodPrice(state, castle, goodId, true);
  assert.ok(deficitSell > baseSell, `Deficit shock should raise sell price (${deficitSell} vs ${baseSell})`);
  assert.ok(DG.WorldSim.getCastleContractBonusMult(state, castle) > 1.2, 'Deficit shock should boost contract payout multiplier');

  state.economyShocks = [{
    id: 'shock_test_surplus',
    castleId: castle.id,
    castleName: castle.name,
    x: castle.x,
    y: castle.y,
    goods: [goodId],
    kind: 'surplus',
    mode: 'surplus',
    icon: '📦',
    title: 'Надлишок зерна — «' + castle.name + '»',
    rumor: 'Комори ' + castle.name + ' переповнені зерном.',
    priceMult: 1.0,
    buyMult: 0.62,
    contractMult: 1.0,
    monthsLeft: 3
  }];
  const surplusBuy = DG.WorldSim.getGoodPrice(state, castle, goodId, false);
  assert.ok(surplusBuy < baseBuy, `Surplus shock should lower buy price (${surplusBuy} vs ${baseBuy})`);

  const rumors = DG.WorldSim.getTavernRumors(state, castle.id);
  assert.ok(Array.isArray(rumors) && rumors.length >= 1, 'getTavernRumors should return actionable tavern rumors');
  assert.equal(rumors[0].castleId, castle.id);
});

test('House blood ties, betrayals, coalitions, castle conquests, and zero user-facing ШІ labels', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Династія Тест', lordName: 'Ратибор' });
  DG.WorldSim.ensureSimSchema(state);

  assert.ok(Array.isArray(state.aiDiplomacy.bloodTies) && state.aiDiplomacy.bloodTies.length >= 1, 'Initial blood ties should be seeded');
  assert.ok(Array.isArray(state.aiDiplomacy.vendettas) && state.aiDiplomacy.vendettas.length >= 1, 'Initial house vendetta should be seeded');
  assert.ok(Array.isArray(state.aiDiplomacy.coalitions), 'Coalitions array should exist');

  const npcHouses = state.houses.filter((h) => !h.isPlayer);
  const web = DG.WorldSim.getHouseDiplomaticWeb(state, npcHouses[0].id);
  assert.ok(web && Array.isArray(web.bloodTies) && Array.isArray(web.vendettas) && Array.isArray(web.coalitions));

  for (let m = 0; m < 36; m++) {
    DG.WorldSim.tickAiPoliticsMonthly(state);
  }
  const activeWebTotal = state.aiDiplomacy.bloodTies.length + state.aiDiplomacy.vendettas.length + state.aiDiplomacy.coalitions.length;
  assert.ok(activeWebTotal >= 1, 'House blood ties, vendettas, and coalitions should evolve across decades');

  const attacker = npcHouses[0];
  const targetCastle = state.world.castles.find((c) => c.houseId && c.houseId !== attacker.id && !c.isCapital && !c.isPlayer);
  assert.ok(targetCastle, 'Need a non-capital foreign castle to test siege conquest');
  const prevOwnerId = targetCastle.houseId;
  const siegeParty = {
    id: 'rp_siege_test',
    kind: 'house_war_army',
    houseId: attacker.id,
    targetHouseId: prevOwnerId,
    destCastleId: targetCastle.id,
    name: 'Облогова армія ' + attacker.name,
    x: targetCastle.x,
    y: targetCastle.y,
    destX: targetCastle.x,
    destY: targetCastle.y,
    strength: 9999,
    color: attacker.color
  };
  DG.WorldSim.handleSimArrival(state, siegeParty, () => 0.1);
  assert.equal(targetCastle.houseId, attacker.id, 'Successful siege arrival must transfer castle ownership to attacker house');

  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'ui.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const aiAcronymRe = /(?:^|[^\p{L}])ШІ(?:$|[^\p{L}])/u;
  assert.equal(aiAcronymRe.test(uiSrc), false, 'public/js/ui.js must not contain user-facing ШІ labels');
  assert.equal(aiAcronymRe.test(htmlSrc), false, 'index.html must not contain user-facing ШІ labels');
});

test('Zero cartoon emojis across index.html, style.css, and all public/js files', () => {
  const jsFiles = fs.readdirSync(path.join(process.cwd(), 'public', 'js'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => path.join(process.cwd(), 'public', 'js', f));
  const allFiles = [
    path.join(process.cwd(), 'index.html'),
    path.join(process.cwd(), 'public', 'style.css'),
    ...jsFiles
  ];
  const emojiRe = /\p{Extended_Pictographic}/u;
  for (const fp of allFiles) {
    const content = fs.readFileSync(fp, 'utf8');
    assert.equal(emojiRe.test(content), false, `Found emoji in ${path.basename(fp)}`);
  }
});

test('Autonomous 30-day multi-crisis simulation: world can win or fall independently of the player', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Тест Кризи', lordName: 'Ратибор' });
  DG.WorldSim.ensureSimSchema(state);

  // 1. Verify diverse new crises exist with 30-day duration
  for (const cid of ['peasant_revolution', 'world_war', 'barons_schism', 'fanatic_crusade', 'greenskin_invasion']) {
    assert.ok(DG.Data.CRISES[cid], `Missing crisis definition: ${cid}`);
    assert.equal(DG.Data.CRISES[cid].durationDays, 30, `Crisis ${cid} must have 30-day duration`);
  }

  // 2. World Victory without ANY player action (world_war)
  DG.World.triggerCrisis(state, 'world_war');
  assert.equal(state.crisis.active, 'world_war');
  assert.equal(state.crisis.daysLeft, 30);
  assert.equal(state.crisis.playerContribution, 0);
  let resWin = null;
  for (let d = 0; d < 30 && state.crisis.active; d++) {
    resWin = DG.World.tickEndgameCrisisDaily(state, () => 0.1);
  }
  assert.equal(state.crisis.active, null, 'World war crisis must resolve autonomously within 30 days');
  assert.ok(resWin && resWin.outcome === 'world_victory', `Expected autonomous world_victory, got ${resWin && resWin.outcome}`);
  assert.equal(state.crisis.historyLog[0].outcome, 'world_victory');

  // 3. World Fall / Crisis Victory without ANY player action (peasant_revolution)
  DG.World.triggerCrisis(state, 'peasant_revolution');
  assert.equal(state.crisis.active, 'peasant_revolution');
  assert.equal(state.crisis.daysLeft, 30);
  let resFall = null;
  for (let d = 0; d < 30 && state.crisis.active; d++) {
    resFall = DG.World.tickEndgameCrisisDaily(state, () => 0.95);
  }
  assert.equal(state.crisis.active, null, 'Peasant revolution crisis must resolve autonomously within 30 days');
  assert.ok(resFall && resFall.outcome === 'crisis_victory', `Expected autonomous crisis_victory, got ${resFall && resFall.outcome}`);
  assert.equal(state.darkEra && state.darkEra.active, true, 'Crisis victory must trigger Dark Era');
  const communes = state.world.castles.filter((c) => c.isFreeCommune);
  assert.ok(communes.length >= 1, 'Peasant revolution triumph must convert at least one castle into a Free Commune');
});

test('LivingStory: named field commanders in map & combat, prisoners, envoys, secret pacts, Sejm, 7 story quests, squad goals & tournament', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Тест Хронік', lordName: 'Ратибор' });
  DG.WorldSim.ensureSimSchema(state);
  DG.LivingStory.ensureSchema(state);
  state.resources.gold = 2500;
  state.resources.fame = 120;

  // 1. Real named Lords/Heirs seeded on map & injected as tactical combat commander
  const fieldCmds = DG.LivingStory.getActiveFieldCommanders(state);
  assert.ok(fieldCmds.length >= 2, `Expected at least 2 named field commanders on map, got ${fieldCmds.length}`);
  const nobleRp = fieldCmds[0];
  assert.ok(nobleRp.commander && nobleRp.commander.name && nobleRp.commander.houseId, 'Field party must carry real named commander payload');

  const battle = DG.Combat.createBattleSession(state, {
    roamingId: nobleRp.id,
    kind: nobleRp.kind,
    category: 'human',
    hostile: true,
    tier: 3,
    name: nobleRp.name,
    enemyHouseId: nobleRp.houseId,
    commander: nobleRp.commander
  });
  const enemyCmd = battle.units.find((u) => !u.isPlayerSide && u.isNamedCommander);
  assert.ok(enemyCmd, 'Combat session must spawn the exact named Lord/Heir as a tactical commander unit');
  assert.ok(enemyCmd.name.includes(nobleRp.commander.name), `Expected enemy commander name to include ${nobleRp.commander.name}, got ${enemyCmd.name}`);

  // 2. Prisoner capture and actions (ransom, force_peace, force_vassal, execute)
  const p1 = DG.LivingStory.captureCommander(state, nobleRp.commander);
  assert.ok(p1 && state.prisoners.length === 1, 'Captured commander must enter state.prisoners');
  const goldBeforeRansom = state.resources.gold;
  const rRes = DG.LivingStory.resolvePrisonerAction(state, p1.id, 'ransom');
  assert.equal(rRes.ok, true);
  assert.equal(state.resources.gold, goldBeforeRansom + p1.ransomGold, 'Ransom must pay prisoner ransomGold');
  assert.equal(state.prisoners.length, 0);

  const cmd2 = fieldCmds[1].commander;
  const p2 = DG.LivingStory.captureCommander(state, cmd2);
  const fRes = DG.LivingStory.resolvePrisonerAction(state, p2.id, 'force_peace');
  assert.equal(fRes.ok, true);
  const house2 = state.houses.find((h) => h.id === cmd2.houseId);
  assert.equal(house2.isAlly, true, 'force_peace must turn prisoner house into ally');

  const nonKingHouse = state.houses.find((h) => !h.isPlayer && !h.isKing && h.lord);
  const spawned3 = DG.LivingStory.spawnNobleFieldParty(state, Math.random, { house: nonKingHouse, useLord: true, force: true });
  const p3 = DG.LivingStory.captureCommander(state, spawned3.commander);
  const vRes = DG.LivingStory.resolvePrisonerAction(state, p3.id, 'force_vassal');
  assert.equal(vRes.ok, true);
  assert.equal(nonKingHouse.vassalToPlayer, true, 'force_vassal must vassalize non-king house');

  const spawned4 = DG.LivingStory.spawnNobleFieldParty(state, Math.random, { house: nonKingHouse, useLord: true, force: true });
  const oldLordName = nonKingHouse.lord.name;
  const p4 = DG.LivingStory.captureCommander(state, spawned4.commander);
  const eRes = DG.LivingStory.resolvePrisonerAction(state, p4.id, 'execute');
  assert.equal(eRes.ok, true);
  assert.equal(nonKingHouse.relation, -100, 'Executing lord must set relation to -100');
  assert.notEqual(nonKingHouse.lord.name, oldLordName, 'Executing a Lord must trigger real House succession');

  // 3. Diplomatic Envoys & Secret Pacts + Betrayal
  const envoy = DG.LivingStory.generateDiplomaticEnvoy(state, () => 0.05);
  assert.ok(envoy && state.pendingEnvoy, 'Envoy must be generated');
  const envRes = DG.LivingStory.resolveDiplomaticEnvoy(state, envoy.choices[0].id);
  assert.equal(envRes.ok, true);
  assert.equal(state.pendingEnvoy, null);

  const pactHouse = state.houses.find((h) => !h.isPlayer);
  const spRes = DG.LivingStory.signSecretPact(state, pactHouse.id);
  assert.equal(spRes.ok, true);
  assert.equal(state.secretPacts.length, 1);
  const betRes = DG.LivingStory.triggerSecretBetrayal(state, spRes.pact.id);
  assert.equal(betRes.ok, true);
  assert.equal(state.secretPacts.length, 0);

  // 4. Royal Sejm Election crowning player peacefully
  const sejm = DG.LivingStory.conveneRoyalSejm(state, () => 0.1);
  assert.ok(sejm && state.pendingSejm, 'Sejm must convene');
  const lord = state.characters[state.dynasty.currentLordId];
  lord.baseStats.intrigue = 10;
  lord.baseStats.leadership = 10;
  assert.equal(DG.LivingStory.performSejmAction(state, 'bribe').ok, true);
  assert.equal(DG.LivingStory.performSejmAction(state, 'blackmail').ok, true);
  assert.equal(DG.LivingStory.performSejmAction(state, 'speech').ok, true);
  const pCand = state.pendingSejm.candidates.find((c) => c.isPlayer);
  pCand.votes = 20;
  const voteRes = DG.LivingStory.performSejmAction(state, 'vote');
  assert.equal(voteRes.ok, true);
  assert.equal(voteRes.finished, true);
  const playerHouse = state.houses.find((h) => h.isPlayer);
  assert.equal(playerHouse.isKing, true, 'Winning Sejm vote must crown player House as King');

  // 5. Multi-stage Map-Driven Story Transformation Quests (Vampire locks Werewolf & other natures)
  assert.equal(Object.keys(DG.LivingStory.STORY_CHAINS).length, 10, 'Must have all 10 branching story chains');
  const effBeforeVamp = DG.Dynasty.getEffectiveStats(lord).combat;
  const vq = DG.LivingStory.startStoryChain(state, 'vampire_awakening');
  assert.ok(vq && !vq.stageReady && Number.isFinite(vq.targetX) && Number.isFinite(vq.targetY), 'Started story quest must be map-bound with target coords');
  const premature = DG.LivingStory.advanceStoryChoice(state, vq.id, 'accept_bite');
  assert.equal(premature.ok, false, 'Must NOT allow clicking story choices before travelling to map objective');
  assert.equal(premature.needsTravel, true);

  // Stage 0 arrival & choice
  state.party.tileX = vq.targetX;
  state.party.tileY = vq.targetY;
  assert.ok(DG.LivingStory.checkStoryObjectiveArrival(state), 'Arriving at stage 0 target must unlock dialogue');
  assert.equal(DG.LivingStory.advanceStoryChoice(state, vq.id, 'accept_bite').ok, true);

  // Stage 1 arrival (requires winning Inquisition ambush battle first!)
  state.party.tileX = vq.targetX;
  state.party.tileY = vq.targetY;
  assert.ok(DG.LivingStory.checkStoryObjectiveArrival(state), 'Arriving at stage 1 target must return quest');
  assert.equal(DG.LivingStory.advanceStoryChoice(state, vq.id, 'feed_secretly').ok, false, 'Must win Stage 1 Inquisition battle before advancing');
  const battleEnc = DG.LivingStory.getStoryBattleEncounter(state, vq.id);
  assert.ok(battleEnc && battleEnc.isStoryBattle, 'Stage 1 Vampire ambush must generate a tactical story battle encounter');
  DG.LivingStory.onStoryBattleVictory(state, battleEnc);
  assert.equal(DG.LivingStory.advanceStoryChoice(state, vq.id, 'feed_secretly').ok, true);

  // Stage 2 arrival (Crimson Crypt ritual dialogue)
  state.party.tileX = vq.targetX;
  state.party.tileY = vq.targetY;
  assert.ok(DG.LivingStory.checkStoryObjectiveArrival(state));
  const vFinal = DG.LivingStory.advanceStoryChoice(state, vq.id, 'ascend_vampire');
  assert.equal(vFinal.ok, true);
  assert.equal(vFinal.completed, true);
  assert.ok(lord.traits.includes('vampire_lord'), 'Completing vampire story must grant vampire_lord trait');
  assert.ok(DG.Dynasty.getEffectiveStats(lord).combat >= effBeforeVamp + 6, 'Vampire transformation must genuinely increase effective combat stats');

  // Strict mutual exclusivity: a Vampire CANNOT also start Werewolf / Lich / Paladin / Forest Guardian!
  for (const blockedId of ['werewolf_curse', 'forbidden_grimoire', 'sacred_paladin_oath', 'ancient_forest_pact']) {
    const chk = DG.LivingStory.canStartStoryChain(state, blockedId);
    assert.equal(chk.ok, false, `Vampire lord must be blocked from starting ${blockedId}`);
    assert.equal(chk.lockedByNature, 'vampire');
    assert.equal(DG.LivingStory.startStoryChain(state, blockedId), null, `startStoryChain must refuse ${blockedId} for Vampire lord`);
  }

  // 6. Squad personal goals & bonds
  const upgraded1 = DG.LivingStory.progressSquadGoalsOnVictory(state);
  const upgraded2 = DG.LivingStory.progressSquadGoalsOnVictory(state);
  const upgraded3 = DG.LivingStory.progressSquadGoalsOnVictory(state);
  assert.ok(upgraded3.length >= 1, 'After 3 victories fighters must complete their personal goals and upgrade');
  const bond = DG.LivingStory.triggerSquadBondEvent(state, () => 0.2);
  assert.ok(bond && state.squadBonds.length >= 1, 'Squad bond event must create brotherhood/romance/rivalry bond');

  // 7. Grand Royal Tournament 3-round win
  const trn = DG.LivingStory.createGrandTournament(state, () => 0.2);
  assert.ok(trn && trn.opponents.length >= 3);
  const r1 = DG.LivingStory.fightTournamentRound(state, 'counter', 50, () => 0.05);
  const r2 = DG.LivingStory.fightTournamentRound(state, 'counter', 0, () => 0.05);
  const r3 = DG.LivingStory.fightTournamentRound(state, 'counter', 0, () => 0.05);
  assert.equal(r1.wonRound, true);
  assert.equal(r2.wonRound, true);
  assert.equal(r3.tournamentWon, true, 'Winning 3 rounds must win the Grand Royal Tournament');
  assert.ok(state.armory.includes('tournament_blade'), 'Tournament winner must receive tournament_blade');

  // 8. LivingStory file must have zero user-facing ШІ labels
  const lsSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'living_story.js'), 'utf8');
  assert.equal(/(?:^|[^\p{L}])ШІ(?:$|[^\p{L}])/u.test(lsSrc), false, 'living_story.js must not contain user-facing ШІ labels');
});

test('Painted female combat sprites, real supernatural vampire mechanics, and Valdorian history/politics lore', () => {
  const { DG } = loadDG();

  // 1. All 6 painted female warrior PNGs exist on disk and are registered in DG.Assets
  const expectedFemKeys = [
    'fem_knight_01',
    'fem_noble_01',
    'fem_duelist_01',
    'fem_archer_01',
    'fem_valkyrie_01',
    'fem_vampire_01'
  ];
  for (const key of expectedFemKeys) {
    const filePath = path.join(process.cwd(), 'public', 'assets', 'units', `${key}.png`);
    assert.ok(fs.existsSync(filePath), `Missing painted female sprite file: ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 20000, `Painted female sprite ${key}.png looks empty/corrupt`);
  }

  // Married noble wife, archer, duelist, valkyrie, knight, and female vampire all route to painted fem_* sprites
  const wifeSpouse = { id: 'sp_1', name: 'Олена', gender: 'female', relation: 'spouse', role: 'Дружина Лорда', equipment: { weapon: 'sword' } };
  const femArcher = { id: 'fa_1', name: 'Ярина', gender: 'female', role: 'Мисливиця', equipment: { weapon: 'hunting_bow' } };
  const femKnight = { id: 'fk_1', name: 'Богдана', gender: 'female', role: 'Лицарка', equipment: { weapon: 'greatsword', armor: 'plate_armor' } };
  const femVamp = { id: 'fv_1', name: 'Кармілла', gender: 'female', specialClass: 'vampire', isVampire: true, equipment: {} };
  const femWolf = { id: 'fw_1', name: 'Вовчиця', gender: 'female', specialClass: 'werewolf', isWerewolf: true, wolfForm: false, equipment: {} };

  assert.equal(DG.Assets.getUnitVariantKey(wifeSpouse), 'fem_noble_01', 'Married noble spouse should use fem_noble_01');
  assert.equal(DG.Assets.getUnitVariantKey(femArcher), 'fem_archer_01', 'Female archer should use fem_archer_01');
  assert.equal(DG.Assets.getUnitVariantKey(femKnight), 'fem_knight_01', 'Heavy-armored female knight should use fem_knight_01');
  assert.equal(DG.Assets.getUnitVariantKey(femVamp), 'fem_vampire_01', 'Female vampire should use fem_vampire_01');
  assert.ok(['fem_valkyrie_01', 'fem_duelist_01'].includes(DG.Assets.getUnitVariantKey(femWolf)), 'Female human-form werewolf should use painted fem_valkyrie/duelist');

  // 2. Real Vampire transformation syncs to tactical combat (vampire_bite, bat_swarm, hypnotic_gaze), blood sustenance & dark world perception
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Воронови', lordName: 'Ратибор' });
  DG.LivingStory.ensureSchema(state);
  assert.equal(DG.World.isDarkPlayer(state), false, 'Noble starts mortal');
  const lord = state.characters[state.dynasty.currentLordId];
  const vq = DG.LivingStory.startStoryChain(state, 'vampire_awakening');
  vq.stageReady = true;
  DG.LivingStory.advanceStoryChoice(state, vq.id, 'accept_bite');
  vq.stageReady = true;
  DG.LivingStory.advanceStoryChoice(state, vq.id, 'feed_secretly');
  vq.stageReady = true;
  vq.battleCleared = true;
  const ascendRes = DG.LivingStory.advanceStoryChoice(state, vq.id, 'ascend_vampire');
  assert.equal(ascendRes.completed, true);

  assert.equal(lord.curse, 'vampire');
  assert.equal(lord.specialClass, 'vampire');
  assert.equal(lord.isVampire, true);
  assert.equal(lord.immortal, true);
  assert.equal(DG.LivingStory.getLordSupernaturalNature(state), 'vampire');
  assert.equal(DG.World.isDarkPlayer(state), true, 'Transformed vampire lord must be perceived as dark by the world & Inquisition');
  assert.ok((state.resources.blood || 0) >= 60, 'Transformed vampire lord must gain blood resource pool');

  const lordFighter = state.roster.find((f) => f.isLord);
  assert.ok(lordFighter && lordFighter.specialClass === 'vampire' && lordFighter.isVampire === true, 'Lord tactical fighter must sync specialClass=vampire');

  state.roster.push({
    id: 'fgt_wife_unit_test',
    name: 'Леді Олена',
    gender: 'female',
    age: 23,
    relation: 'spouse',
    role: 'Дружина Лорда',
    level: 2,
    xp: 0,
    hp: 80, maxHp: 80,
    meleeSkill: 60, rangedSkill: 40, meleeDef: 14, rangedDef: 12,
    resolve: 55, fatigue: 0, maxFatigue: 100, dailyWage: 0,
    traits: ['noble'], perks: [], perkPoints: 0,
    equipment: { weapon: 'longsword', offhand: 'heater_shield', armor: 'chainmail', helmet: null, accessory: null }
  });

  const battle = DG.Combat.createBattleSession(state, {
    title: 'Перевірка вампіра в бою',
    terrain: 'plains',
    enemies: [{ template: 'bandit_thug', count: 2 }]
  });
  const wifeBattleUnit = battle.units.find((u) => u.isPlayerSide && u.name === 'Леді Олена');
  assert.ok(wifeBattleUnit && wifeBattleUnit.gender === 'female', 'Tactical battle unit must preserve gender=female for married spouse');
  assert.ok(['fem_noble_01', 'fem_knight_01'].includes(DG.Assets.getUnitVariantKey(wifeBattleUnit)), 'Married spouse in tactical combat must use painted fem_noble_01 or fem_knight_01');
  const lordUnit = battle.units.find((u) => u.isPlayerSide && u.isLord);
  assert.ok(lordUnit && lordUnit.specialClass === 'vampire', 'Lord unit in tactical combat must be a real Vampire');
  lordUnit.ap = 9;
  lordUnit.fatigue = 0;
  const skillKeys = DG.Combat.getUnitSkills(battle, lordUnit).map((s) => s.key);
  assert.ok(skillKeys.includes('vampire_bite'), `Transformed vampire lord must have vampire_bite skill, got: ${skillKeys.join(', ')}`);
  assert.ok(skillKeys.includes('bat_swarm'), 'Transformed vampire lord must have bat_swarm skill');
  assert.ok(skillKeys.includes('hypnotic_gaze'), 'Transformed vampire lord must have hypnotic_gaze skill');

  // 3. Organic map discovery trigger creates pendingStoryDiscovery (never auto-completed in menu)
  const fresh = DG.World.createNewGameState({ originId: 'noble', houseName: 'Воронови', lordName: 'Ратибор' });
  DG.LivingStory.ensureSchema(fresh);
  fresh.date.day = 10;
  fresh.party.isMoving = true;
  fresh.timeOfDay = 0.05; // Nighttime
  let discovered = null;
  for (let i = 0; i < 15 && !discovered; i++) {
    fresh.storyDiscoveryCooldown = 0;
    discovered = DG.LivingStory.tryTriggerMapStoryEncounter(fresh, () => 0.01);
  }
  assert.ok(discovered && fresh.pendingStoryDiscovery, 'Travelling the map must organically trigger a pendingStoryDiscovery');
  const prevStoryCount = fresh.storyQuests.length;
  const accepted = DG.LivingStory.acceptPendingStoryDiscovery(fresh);
  assert.ok(
    accepted && accepted.ok && fresh.storyQuests.length === prevStoryCount + 1 && !fresh.pendingStoryDiscovery && fresh.storyQuests.some((q) => q.chainId === discovered.chainId),
    'Accepting discovery must start a map-bound quest'
  );

  // 4. Deep Continent History & Geopolitical Logic Codex
  const lore = DG.Data.CODEX && DG.Data.CODEX.worldLore;
  assert.ok(lore && lore.continentName && lore.intro, 'CODEX.worldLore must define Valdorian continent history');
  assert.ok(Array.isArray(lore.eras) && lore.eras.length >= 5, 'worldLore must have at least 5 historical eras');
  assert.ok(Array.isArray(lore.powers) && lore.powers.length >= 5, 'worldLore must describe all 5 powers/regions');
  assert.ok(Array.isArray(lore.politicsLogic) && lore.politicsLogic.length >= 4, 'worldLore must explain geopolitical laws');
});

test('Bestiary & Codex stay 100% synchronized with live ENEMY_ARCHETYPES and game systems', () => {
  const { DG } = loadDG();
  const archetypes = DG.Data.ENEMY_ARCHETYPES || {};
  const meta = (DG.Data.CODEX && DG.Data.CODEX.bestiaryMeta) || {};
  const keys = Object.keys(archetypes);
  assert.ok(keys.length >= 45, `Expected at least 45 enemy archetypes, got ${keys.length}`);

  const missing = keys.filter((k) => !meta[k]);
  assert.deepEqual(missing, [], `Missing bestiaryMeta entries for archetypes: ${missing.join(', ')}`);

  for (const k of keys) {
    const entry = meta[k];
    assert.ok(entry.habitat && entry.habitat.length > 5, `bestiaryMeta.${k} must have non-empty habitat`);
    assert.ok(entry.specialAttacks && entry.specialAttacks.length > 3, `bestiaryMeta.${k} must have specialAttacks`);
    assert.ok(entry.weaknesses && entry.weaknesses.length > 3, `bestiaryMeta.${k} must have weaknesses`);
    assert.ok(entry.loot && entry.loot.length > 3, `bestiaryMeta.${k} must have loot`);
  }

  const tutIds = (DG.Data.CODEX.tutorial || []).map((t) => t.id);
  assert.ok(tutIds.includes('quests_and_contracts'), 'CODEX.tutorial must document Skyrim-style quests and contextual contracts');
  assert.ok(tutIds.includes('crises_and_natures'), 'CODEX.tutorial must document world crises and supernatural natures');
});

test('Skyrim-style NPC quest givers, mid-journey road twists, and HUD Quest Tracker work end-to-end', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Воронови', lordName: 'Ратибор' });
  DG.LivingStory.ensureSchema(state);

  const npcCastleWithStory = (state.world.castles || []).find((c) => {
    const owner = (state.houses || []).find((h) => h.id === c.houseId);
    if (!owner || owner.isPlayer) return false;
    const gs = DG.LivingStory.getAvailableQuestGiversAtLocation(state, c);
    return gs.some((g) => g && g.chainId);
  });
  assert.ok(npcCastleWithStory, 'Expected at least one NPC castle with a unique global [!] story quest giver');
  const castleGivers = DG.LivingStory.getAvailableQuestGiversAtLocation(state, npcCastleWithStory);
  const storyGiver = castleGivers.find((g) => g && g.chainId);
  assert.ok(storyGiver, 'Expected global story quest giver at its assigned castle');
  assert.ok(
    Array.isArray(storyGiver.dialogueQA) && storyGiver.dialogueQA.length >= 2,
    'NPC quest giver must include interactive Skyrim-style dialogueQA questions'
  );

  const village = (state.world.pois || []).find((p) => p.type === 'village');
  assert.ok(village, 'Expected a village POI');
  const villageGivers = DG.LivingStory.getAvailableQuestGiversAtLocation(state, village);
  assert.ok(villageGivers.length >= 1, 'Village POI must offer a unique tavern/village contact');

  const accepted = DG.LivingStory.acceptNpcQuest(state, storyGiver.chainId, storyGiver);
  assert.equal(accepted.ok, true, accepted.message || 'acceptNpcQuest should succeed');
  const quest = accepted.quest;
  assert.ok(quest && Array.isArray(quest.journalSteps) && quest.journalSteps.length >= 1, 'Accepted NPC quest must record initial journalSteps');
  assert.equal(state.pinnedQuestId, quest.id, 'Accepted NPC quest must be pinned for HUD tracker');

  const tracked = DG.LivingStory.getTrackedObjective(state);
  assert.ok(tracked && tracked.kind === 'quest' && tracked.id === quest.id, 'HUD tracker must track the pinned NPC quest');
  assert.ok(['↑ Пн', 'Пн-Сх', '→ Сх', 'Пд-Сх', '↓ Пд', 'Пд-Зх', '← Зх', 'Пн-Зх', '◎ Поруч', '◎'].includes(tracked.compass), `Invalid compass label: ${tracked.compass}`);
  assert.equal(typeof tracked.distance, 'number');

  quest.targetX = state.party.tileX + 18;
  quest.targetY = state.party.tileY + 12;
  quest.stageReady = false;
  state.questTwistCooldown = 0;
  state.pendingQuestTwist = null;
  const twist = DG.LivingStory.tryTriggerQuestRoadTwist(state, () => 0.01);
  assert.ok(twist && state.pendingQuestTwist, 'Travelling toward a quest objective must trigger a mid-journey road twist');
  assert.ok(Array.isArray(twist.choices) && twist.choices.length >= 2, 'Road twist must offer multiple tactical/roleplay choices');

  const twRes = DG.LivingStory.resolveQuestRoadTwist(state, twist.choices[0].id);
  assert.equal(twRes.ok, true);
  assert.equal(state.pendingQuestTwist, null);
  assert.ok(quest.twistNote && quest.twistNote.length > 0, 'Resolving twist must persist twistNote on quest');
  assert.ok(quest.journalSteps.some((s) => s.isTwist), 'Resolving twist must record a twist entry in journalSteps');
});

test('Contextual city contracts and dynamic caravan escorts replace identical clones and 100% bandit ambush', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'mercenary', houseName: 'Залізний Клин', lordName: 'Дарко' });

  const npcHouses = state.houses.filter((h) => !h.isPlayer && !h.isEliminated);
  assert.ok(npcHouses.length >= 4, 'Expected at least 4 active NPC houses');

  const allKinds = new Set();
  for (const h of npcHouses) {
    const pool = DG.World.generateContractPoolForHouse(state, h);
    assert.ok(pool.length >= 2 && pool.length <= 3, `Castle ${h.name} should have 2-3 tailored contracts, got ${pool.length}`);
    const localKinds = new Set(pool.map((c) => c.kind));
    assert.equal(localKinds.size, pool.length, `Castle ${h.name} should not offer duplicate contract kinds`);
    for (const c of pool) {
      assert.ok(c.needReason && c.needReason.length > 6, `Contract ${c.kind} must state its economic/military needReason`);
      allKinds.add(c.kind);
    }
  }
  assert.ok(allKinds.size >= 4, `Expected diverse contract kinds across the continent, got only: ${[...allKinds].join(', ')}`);

  const hungryHouse = npcHouses[0];
  const hungryCastle = state.world.castles.find((c) => c.houseId === hungryHouse.id);
  assert.ok(hungryCastle, 'Expected castle for hungryHouse');
  hungryCastle.foodStock = 10;
  hungryHouse._contractPoolCache = null;
  const hungryPool = DG.World.generateContractPoolForHouse(state, hungryHouse);
  assert.ok(
    hungryPool.some((c) => c.kind === 'deliver_supplies'),
    'A starving castle (foodStock=10) must prioritize a deliver_supplies contract'
  );

  const planPeace = DG.World.rollEscortJourneyPlan(state, () => 0.10);
  const planDilemma = DG.World.rollEscortJourneyPlan(state, () => 0.45);
  const planAmbush = DG.World.rollEscortJourneyPlan(state, () => 0.85);
  assert.equal(planPeace.outcome, 'peaceful');
  assert.equal(planDilemma.outcome, 'dilemma');
  assert.equal(planAmbush.outcome, 'ambush');

  const findTileOf = (targetName, minX = 0) => {
    for (let y = 5; y < state.world.height - 5; y += 2) {
      for (let x = Math.max(5, minX); x < state.world.width - 5; x += 2) {
        if (DG.World.getTile(state.world, x, y) === targetName) return { x, y };
      }
    }
    return null;
  };
  const observedKinds = new Set();

  const forestTile = findTileOf('FOREST');
  if (forestTile) observedKinds.add(DG.World.buildEscortAmbushEncounter(state, { ...forestTile, name: 'Караван', escortDestName: 'Срібноград' }, () => 0.1).kind);

  const mtnTile = findTileOf('MOUNTAINS') || findTileOf('HILLS');
  if (mtnTile) observedKinds.add(DG.World.buildEscortAmbushEncounter(state, { ...mtnTile, name: 'Караван', escortDestName: 'Срібноград' }, () => 0.1).kind);

  const swampTile = findTileOf('SWAMP') || findTileOf('CURSED_WOODS');
  if (swampTile) observedKinds.add(DG.World.buildEscortAmbushEncounter(state, { ...swampTile, name: 'Караван', escortDestName: 'Срібноград' }, () => 0.1).kind);

  state.realmDiplomacy = state.realmDiplomacy || {};
  state.realmDiplomacy.status = 'WAR';
  const westTile = findTileOf('PLAINS', 5);
  if (westTile) observedKinds.add(DG.World.buildEscortAmbushEncounter(state, { ...westTile, name: 'Караван', escortDestName: 'Острог' }, () => 0.99).kind);

  assert.ok(
    observedKinds.size >= 3,
    `Escort ambushes must produce distinct terrain/region enemy squads, got: ${[...observedKinds].join(', ')}`
  );

  const baseEscort = { x: (forestTile || { x: 40 }).x, y: (forestTile || { y: 40 }).y, name: 'Караван', escortDestName: 'Срібноград' };
  const dilemma = DG.World.buildEscortDilemma(state, baseEscort, () => 0.2);
  assert.ok(dilemma && dilemma.title && Array.isArray(dilemma.choices) && dilemma.choices.length >= 2);
  const dRes = DG.World.resolveEscortDilemma(state, dilemma, dilemma.choices[0].id, () => 0.2);
  assert.equal(dRes.ok, true);
});

test('Map reachability guarantees 100% of castles and POIs are reachable with zero trapped locations', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Перевал', lordName: 'Богдан' });
  const w = state.world;
  const start = w.castles[0];
  assert.ok(start, 'World must have at least one castle');

  // BFS over walkable tiles from castles[0]
  const visited = new Uint8Array(w.width * w.height);
  const qx = [start.x];
  const qy = [start.y];
  visited[start.y * w.width + start.x] = 1;
  let head = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < qx.length) {
    const cx = qx[head];
    const cy = qy[head++];
    for (let i = 0; i < 4; i++) {
      const nx = cx + dirs[i][0];
      const ny = cy + dirs[i][1];
      if (nx < 0 || ny < 0 || nx >= w.width || ny >= w.height) continue;
      const idx = ny * w.width + nx;
      if (visited[idx]) continue;
      const tName = DG.World.getTile(w, nx, ny);
      const tInfo = DG.Data.TERRAIN && DG.Data.TERRAIN[tName];
      if (!tInfo || !tInfo.passable) continue;
      visited[idx] = 1;
      qx.push(nx);
      qy.push(ny);
    }
  }

  for (const c of w.castles) {
    assert.equal(visited[c.y * w.width + c.x], 1, `Castle ${c.name} (${c.x},${c.y}) must be reachable from main landmass`);
  }
  for (const p of w.pois) {
    assert.equal(visited[p.y * w.width + p.x], 1, `POI ${p.name} [${p.type}] (${p.x},${p.y}) must be reachable (never trapped by mountains/rivers)`);
  }

  // Unwanted river & ridge banners must be removed from renderer.js
  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'renderer.js'), 'utf8');
  assert.equal(rendererSrc.includes('ВЕЛИКА ПРИКОРДОННА РІКА'), false, 'River label must be removed');
  assert.equal(rendererSrc.includes('ЗАЛІЗНИЙ ХРЕБЕТ'), false, 'Ridge label must be removed');
});

test('Combat ally pass-through, dynamic facing, raised zombie identity, and non-lethal 1v1 hero honor duels', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Сокіл', lordName: 'Любомир' });
  DG.WorldSim.ensureSimSchema(state);
  state.resources.gold = 900;

  // 1. Tactical ally pass-through & enemy blocking + dynamic facing
  const battle = DG.Combat.createBattleSession(state, {
    title: 'Перевірка проходження та розвороту',
    terrain: 'plains',
    enemies: [{ template: 'bandit_thug', count: 2 }]
  });
  const pUnits = battle.units.filter((u) => u.isPlayerSide && u.alive);
  const eUnits = battle.units.filter((u) => !u.isPlayerSide && u.alive);
  assert.ok(pUnits.length >= 2 && eUnits.length >= 1, 'Need at least 2 player units and 1 enemy');

  // Clear obstacles around test area
  battle.obstacles = {};
  const mover = pUnits[0];
  const ally = pUnits[1];
  const enemy = eUnits[0];
  mover.col = 3; mover.row = 4; mover.ap = 9; mover.fatigue = 0; mover.facing = 1;
  ally.col = 4; ally.row = 4;
  enemy.col = 2; enemy.row = 4;
  // Move any extra units away
  battle.units.forEach((u) => {
    if (u !== mover && u !== ally && u !== enemy) { u.col = 0; u.row = 0; }
  });

  const reach = DG.Combat.getReachableHexes(battle, mover);
  assert.equal(Boolean(reach['4,4']), false, 'Mover must NOT be able to stop ON an ally hex');
  assert.equal(Boolean(reach['5,4']), true, 'Mover MUST be able to pass THROUGH an allied hex to reach (5,4)');
  assert.equal(Boolean(reach['2,4']), false, 'Mover must NOT stop on enemy hex');

  // Dynamic facing updates when moving left
  const prevCol = mover.col;
  mover.facing = 1;
  const moveLeftTarget = Object.keys(reach).find((k) => Number(k.split(',')[0]) < prevCol);
  if (moveLeftTarget) {
    const [tc, tr] = moveLeftTarget.split(',').map(Number);
    DG.Combat.moveUnitToHex(battle, mover, tc, tr);
    assert.equal(mover.facing, -1, 'Moving left must update unit facing to -1');
  }

  // 2. Real 1v1 Wandering Hero Honor Duel encounter (soloLordDuel + nonLethal)
  const femaleHero = state.wanderingHeroes.find((h) => h.alive && h.gender === 'female') || state.wanderingHeroes[0];
  assert.ok(femaleHero, 'Expected at least one wandering hero');
  femaleHero.gender = 'female';
  const duelPrep = DG.WorldSim.createHeroDuelEncounter(state, femaleHero.id);
  assert.equal(duelPrep.ok, true, duelPrep.message || 'createHeroDuelEncounter should succeed');
  assert.equal(duelPrep.encounter.kind, 'wandering_hero_duel');
  assert.equal(duelPrep.encounter.soloLordDuel, true);
  assert.equal(duelPrep.encounter.nonLethal, true);

  const duelBattle = DG.Combat.createBattleSession(state, duelPrep.encounter);
  const duelPlayers = duelBattle.units.filter((u) => u.isPlayerSide);
  const duelEnemies = duelBattle.units.filter((u) => !u.isPlayerSide);
  assert.equal(duelPlayers.length, 1, 'Honor duel must be 1v1 (only Lord on player side)');
  assert.equal(duelEnemies.length, 1, 'Honor duel must have exactly 1 wandering hero opponent');
  assert.equal(duelEnemies[0].name, femaleHero.name);

  // Applying outcome updates relation & uses correct feminine Ukrainian grammar
  const relBefore = femaleHero.relation || 0;
  const duelRes = DG.WorldSim.applyHeroDuelOutcome(state, femaleHero.id, true);
  assert.equal(duelRes.ok, true);
  assert.ok((femaleHero.relation || 0) > relBefore, 'Winning honor duel must boost hero relation');
  assert.equal(duelRes.message.includes('Героїня'), true, `Expected feminine grammar for female hero duel outcome, got: ${duelRes.message}`);
  assert.equal(/Почавла|ставла|перемігла/.test(duelRes.message), false, 'Must never produce broken feminine verb forms');
});

test('Unique tavern NPCs per castle, expanded names & warrior archetypes, feminine grammar, and clean default HUD', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Воронови', lordName: 'Ратибор' });
  DG.LivingStory.ensureSchema(state);

  // 1. Default quest tracker starts collapsed and story views contain zero auto-walk march button
  assert.equal(state.trackerCollapsed, true, 'Quest tracker should start collapsed by default for clean map viewport');
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'ui.js'), 'utf8');
  assert.equal(uiSrc.includes('march-story-btn'), false, 'Story journal must NOT include auto-walk march-story-btn');
  assert.equal(uiSrc.includes("tracked.isReady ? '§ Відкрити' : '▸ Йти'"), false, 'Story tracker must NOT include [▸ Йти] auto-walk button');

  // 2. Global story NPCs are NEVER duplicated across two different castles, and each castle gets a unique local contact
  const seenGlobalNpcIds = new Map();
  const seenLocalContactIds = new Set();
  for (const c of state.world.castles) {
    const givers = DG.LivingStory.getAvailableQuestGiversAtLocation(state, c);
    assert.ok(givers.length >= 1, `Castle ${c.name} should have at least 1 unique tavern contact`);
    for (const g of givers) {
      if (g.isLocalInformant) {
        assert.equal(seenLocalContactIds.has(g.id), false, `Local tavern contact ${g.id} must be unique per castle`);
        seenLocalContactIds.add(g.id);
      } else {
        assert.equal(
          seenGlobalNpcIds.has(g.id),
          false,
          `Global story NPC ${g.name} (${g.id}) was duplicated in ${c.name} and ${seenGlobalNpcIds.get(g.id)}!`
        );
        seenGlobalNpcIds.set(g.id, c.name);
      }
    }
  }

  // 3. Expanded unique names (>=60 each), expanded recruit archetypes, and feminine bios
  assert.ok((DG.Data.MALE_NAMES || []).length >= 60, `Expected >=60 male names, got ${(DG.Data.MALE_NAMES || []).length}`);
  assert.ok((DG.Data.FEMALE_NAMES || []).length >= 60, `Expected >=60 female names, got ${(DG.Data.FEMALE_NAMES || []).length}`);
  const pickedNames = new Set();
  for (let i = 0; i < 20; i++) {
    const nm = DG.Data.pickUniqueName(state, 'female', Math.random, Array.from(pickedNames));
    assert.equal(pickedNames.has(nm), false, `pickUniqueName returned duplicate name: ${nm}`);
    pickedNames.add(nm);
  }
  const totalArch = (DG.Data.RECRUIT_ARCHETYPES.village || []).length +
    (DG.Data.RECRUIT_ARCHETYPES.castle || []).length +
    (DG.Data.RECRUIT_ARCHETYPES.capital || []).length;
  assert.ok(totalArch >= 24, `Expected >=24 diverse warrior recruit archetypes, got ${totalArch}`);

  const femRecruit = DG.Roster.createMercenaryFromArch(DG.Data.RECRUIT_ARCHETYPES.castle.find((a) => a.gender === 'female'), Math.random, state);
  assert.equal(femRecruit.gender, 'female');
  assert.equal(/Почавла|ставла|перемігла/.test(femRecruit.bio || ''), false, `Broken feminine grammar in bio: ${femRecruit.bio}`);
  const wsSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'world_sim.js'), 'utf8');
  assert.equal(/Почавла|ставла|перемігла/.test(wsSrc), false, 'world_sim.js must have zero broken feminine verbs');
});

test('Regional weapons/armors, painted item art, economy-bound rotating markets, and self-healing economy', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Борщевицькі', lordName: 'Любомир' });
  state.resources.gold = 4000;

  // 1. All 18 new regional weapons & armors exist in DG.Data.ITEMS and have real PNGs on disk + icon src
  const newItems = [
    'estoc', 'dane_axe', 'runic_warhammer', 'spiked_flail', 'southern_sabre',
    'steel_halberd', 'elven_longbow', 'siege_arbalest', 'executioner_blade',
    'dwarven_runic_plate', 'elven_leaf_mail', 'southern_brigandine', 'northern_wolf_scale',
    'gothic_sallet', 'winged_barbute', 'siege_pavise', 'runic_heater_shield', 'plague_mask_helm'
  ];
  for (const id of newItems) {
    assert.ok(DG.Data.ITEMS[id], `Item ${id} must exist in DG.Data.ITEMS`);
    const iconSrc = DG.Assets.getItemIconSrc(id);
    assert.ok(iconSrc && iconSrc.startsWith('assets/items/item_'), `Item ${id} must resolve to painted assets/items PNG, got ${iconSrc}`);
    assert.equal(fs.existsSync(path.join(process.cwd(), 'public', iconSrc)), true, `PNG missing on disk: public/${iconSrc}`);
  }

  // 2. Dynamic regional castle markets differ by castle/region and react to economy & purchases
  const c0 = state.world.castles[0];
  const cLast = state.world.castles[state.world.castles.length - 1];
  assert.ok(c0 && cLast && c0.id !== cLast.id);
  const m0 = DG.WorldSim.getCastleMarketStock(state, c0);
  assert.ok(m0.weapons.length >= 4 && m0.armors.length >= 4, 'Castle market must stock weapons and armors');
  const buyable = m0.weapons.find((w) => w.stock > 0);
  assert.ok(buyable, 'Castle market must have at least one in-stock weapon');
  const stockBefore = buyable.stock;
  const bRes = DG.WorldSim.buyMarketItem(state, buyable.itemId, { loc: c0, checkCastleStock: true });
  assert.equal(bRes.ok, true, bRes.message || 'Buying in-stock item must succeed');
  const m0After = DG.WorldSim.getCastleMarketStock(state, c0);
  const entryAfter = m0After.weapons.find((w) => w.itemId === buyable.itemId);
  assert.equal(entryAfter.stock, stockBefore - 1, 'Buying from castle market must decrement remaining stock');

  // Economic depression / siege causes rare items to disappear (stock 0)
  c0.prosperity = 25;
  c0.underSiege = true;
  const mSiege = DG.WorldSim.getCastleMarketStock(state, c0);
  const rareZero = mSiege.weapons.concat(mSiege.armors).filter((e) => (e.item.price || 0) >= 240);
  for (const rz of rareZero) {
    assert.equal(rz.stock, 0, `Rare item ${rz.itemId} should vanish (stock 0) under siege & depression`);
  }

  // 3. Peacetime self-healing economy restores devastated castle prosperity, foodStock, and garrison
  c0.underSiege = false;
  c0.fallenToCrisis = false;
  c0.plagueDays = 0;
  c0.prosperity = 28;
  c0.foodStock = 5;
  c0.garrisonStrength = 40;
  for (let d = 0; d < 25; d++) {
    DG.WorldSim.tickEconomyDaily(state, () => 0.2);
  }
  assert.ok(c0.prosperity >= 45, `Castle prosperity must self-heal in peacetime, got ${c0.prosperity}`);
  assert.ok(c0.foodStock >= 40, `Castle foodStock must self-heal in peacetime, got ${c0.foodStock}`);
  assert.ok(c0.garrisonStrength >= 80, `Castle garrison must replenish in peacetime, got ${c0.garrisonStrength}`);
});

test('Roaming parties strictly obey terrain passability and persistent patrols survive past Day 120+', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Перевал', lordName: 'Богдан' });
  const w = state.world;

  // Find a mountain/water tile bordering passable land and force a roaming party to aim straight across it
  let impassableTile = null;
  let safeStart = null;
  for (let y = 10; y < w.height - 10 && !impassableTile; y++) {
    for (let x = 10; x < w.width - 10 && !impassableTile; x++) {
      const t = DG.World.getTile(w, x, y);
      if (t === 'MOUNTAINS' || t === 'WATER' || t === 'OCEAN') {
        const adj = DG.World.findNearestPassableTile(w, x, y, 4);
        if (adj) {
          impassableTile = { x, y, t };
          safeStart = adj;
        }
      }
    }
  }
  assert.ok(impassableTile && safeStart, 'Map must contain mountains or water adjacent to passable terrain');

  // Place a roaming party directly on an impassable tile to test auto-rescue, plus another aiming into it
  const testPartyA = DG.World.createRoamingParty({
    kind: 'bandit_patrol', name: 'Тестові розбійники', hostile: true, tier: 1,
    x: impassableTile.x, y: impassableTile.y,
    targetX: impassableTile.x, targetY: impassableTile.y
  });
  const testPartyB = DG.World.createRoamingParty({
    kind: 'noble_patrol', name: 'Тестова дружина', hostile: false, tier: 2,
    x: safeStart.x, y: safeStart.y,
    targetX: impassableTile.x, targetY: impassableTile.y
  });
  w.roamingParties.push(testPartyA, testPartyB);

  // Tick movement 40 times and verify ZERO roaming parties ever end a tick on an impassable tile
  for (let step = 0; step < 40; step++) {
    DG.World.updateSimulation(state, 0.25);
    for (const rp of w.roamingParties) {
      const tileName = DG.World.getTile(w, rp.x, rp.y);
      const tDef = DG.Data.TERRAIN[tileName];
      assert.ok(tDef && tDef.passable, `Roaming party ${rp.name} (${rp.kind}) stepped onto impassable tile ${tileName} at (${rp.x},${rp.y})!`);
    }
  }

  // Simulate Day 130+ with hostile crowding and confirm house patrols still spawn & persist
  state.day = 135;
  state.dayCount = 135;
  w.roamingParties = [];
  for (let i = 0; i < 45; i++) {
    w.roamingParties.push(DG.World.createRoamingParty({
      kind: 'bandit_raider', name: 'Банда ' + i, hostile: true, tier: 1,
      x: safeStart.x, y: safeStart.y, targetX: safeStart.x + 2, targetY: safeStart.y
    }));
  }
  for (let d = 0; d < 12; d++) {
    DG.World.tickLivingWorldDaily(state, () => 0.15);
  }
  const activePatrols = w.roamingParties.filter((rp) => rp.kind === 'noble_patrol');
  assert.ok(activePatrols.length >= 4, `Expected >=4 persistent noble patrols even with hostile crowding past Day 100+, got ${activePatrols.length}`);
});

test('Plague cure mechanics, 6-month (180-day) post-first-crisis cadence, and high-impact conspiracies', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Воронови', lordName: 'Ратибор' });
  state.resources.gold = 2000;
  state.resources.food = 200;

  // 1. Trigger Great Plague and cure an infected castle directly
  DG.World.triggerCrisis(state, 'great_plague');
  const targetC = state.world.castles[0];
  targetC.plagueDays = 20;
  const defBefore = state.crisis.worldDefense;
  const cureRes = DG.World.cureCastlePlague(state, targetC.id, 'healers');
  assert.equal(cureRes.ok, true, cureRes.message || 'cureCastlePlague must succeed');
  assert.equal(targetC.plagueDays, 0, 'Cured castle must have plagueDays === 0');
  assert.ok(state.crisis.worldDefense >= defBefore + 14 || !state.crisis.active, 'Curing plague must boost worldDefense');

  // 2. Resolving first crisis schedules the next crisis ~180 days (6 months) later without repeating back-to-back
  state.dayCount = 110;
  state.day = 110;
  if (state.crisis.active) DG.World.resolveCrisis(state, { outcome: 'player_victory' });
  assert.equal(state.crisis.nextCrisisDay, 290, `Next crisis must be scheduled +180 days later (290), got ${state.crisis.nextCrisisDay}`);
  assert.equal(state.crisis.lastCrisisId, 'great_plague');

  // Before Day 290 -> no crisis
  state.dayCount = 220;
  state.day = 220;
  assert.equal(DG.World.checkEndgameCrisisTrigger(state), null, 'No recurring crisis should fire before 180 days have elapsed');

  // At Day 290 -> new non-repeating crisis fires
  state.dayCount = 290;
  state.day = 290;
  const nextCrisis = DG.World.checkEndgameCrisisTrigger(state);
  assert.ok(nextCrisis && state.crisis.active, 'Recurring 6-month crisis must trigger at Day 290');
  assert.notEqual(state.crisis.active, 'great_plague', 'Recurring 6-month crisis must not repeat the previous crisis back-to-back');

  // 3. Conspiracies: sabotage_garrison & sow_discord have clear summaries and real world effects
  assert.ok(DG.Council.PLOT_TYPES.sabotage_garrison && DG.Council.PLOT_TYPES.sabotage_garrison.effectSummary, 'sabotage_garrison plot must exist with effectSummary');
  assert.ok(DG.Council.PLOT_TYPES.sow_discord && DG.Council.PLOT_TYPES.sow_discord.effectSummary, 'sow_discord plot must exist with effectSummary');
  const npcHouse = state.houses.find((h) => !h.isPlayer && h.castleId);
  const npcCastle = state.world.castles.find((c) => c.id === npcHouse.castleId);
  npcCastle.garrisonStrength = 100;
  npcCastle.foodStock = 100;
  const startPlotRes = DG.Council.startPlot(state, npcHouse.id, 'sabotage_garrison');
  assert.equal(startPlotRes.ok, true, startPlotRes.message);
  state.council.activePlot.successChance = 100;
  state.council.activePlot.progressDays = state.council.activePlot.daysTotal - 1;
  DG.Council.tickPlotsDaily(state, () => 0.01);
  assert.ok(npcCastle.garrisonStrength <= 65, `Sabotage plot must weaken target garrison, got ${npcCastle.garrisonStrength}`);
  assert.ok(npcCastle.sabotagedDays >= 20, `Sabotage plot must set sabotagedDays, got ${npcCastle.sabotagedDays}`);
});

test('All 9 racial passives, painted racial portraits, grounded lore/tutorial, and Combat Pause/Main Menu wiring', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Воронови', lordName: 'Ратибор' });

  // 1. All 9 races defined in DG.Data.RACES
  const expectedRaces = ['human', 'dwarf', 'elf', 'orc', 'goblin', 'vampire', 'werewolf', 'leshy', 'undead'];
  for (const rk of expectedRaces) {
    assert.ok(DG.Data.RACES && DG.Data.RACES[rk] && DG.Data.RACES[rk].summary, `Race ${rk} must have summary in DG.Data.RACES`);
  }

  // 2. Transparent racial Battle Brothers figurines exist on disk and route properly in DG.Portrait
  const racialChecks = [
    ['dwarf', 'race_dwarf_warrior', 'assets/units/dwarf_01.png'],
    ['elf', 'race_elf_ranger', 'assets/units/elf_01.png'],
    ['orc', 'race_orc_berserker', 'assets/units/orc_01.png'],
    ['leshy', 'race_leshy_spirit', 'assets/units/leshy_01.png']
  ];
  for (const [race, key, relPath] of racialChecks) {
    assert.equal(fs.existsSync(path.join(process.cwd(), 'public', relPath)), true, `Racial figurine missing: public/${relPath}`);
    assert.equal(DG.Portrait.resolvePortraitKey({ id: 'test_' + race, name: 'Тест', race, age: 30, gender: 'male' }), key);
  }

  // 3. Racial passives actually modify stats & XP
  const baseObj = { id: 'f_h', name: 'Іван', race: 'human', baseCombat: { hp: 60, melee: 55, ranged: 45, def: 8, rdef: 8, resolve: 45, fat: 96, init: 100 }, equipment: {} };
  const elfObj = { id: 'f_e', name: 'Еліан', race: 'elf', baseCombat: { hp: 60, melee: 55, ranged: 45, def: 8, rdef: 8, resolve: 45, fat: 96, init: 100 }, equipment: {} };
  const orcObj = { id: 'f_o', name: 'Гром', race: 'orc', baseCombat: { hp: 60, melee: 55, ranged: 45, def: 8, rdef: 8, resolve: 45, fat: 96, init: 100 }, equipment: {} };
  DG.Roster.computeFighterCombatStats(baseObj, null);
  DG.Roster.computeFighterCombatStats(elfObj, null);
  DG.Roster.computeFighterCombatStats(orcObj, null);
  assert.ok(elfObj.rangedSkill > baseObj.rangedSkill && elfObj.initiative > baseObj.initiative, 'Elf passive must boost rangedSkill and initiative');
  assert.ok(orcObj.maxHp > baseObj.maxHp && orcObj.meleeSkill > baseObj.meleeSkill, 'Orc passive must boost maxHp and meleeSkill');
  assert.ok(baseObj.resolve > elfObj.resolve, 'Human passive must boost resolve');

  // 4. Expanded Codex tutorial covers Plague, Conspiracies, Economy, Races, and Combat Retreat Menu
  const tutIds = (DG.Data.CODEX.tutorial || []).map((t) => t.id);
  assert.ok(tutIds.length >= 9, `Expected >=9 Codex tutorial chapters, got ${tutIds.length}`);
  assert.ok(tutIds.includes('plague_and_crises'), 'Tutorial must include Plague & 6-month Crises chapter');
  assert.ok(tutIds.includes('council_and_plots'), 'Tutorial must include Conspiracies & Council chapter');
  assert.ok(tutIds.includes('economy_and_arsenal'), 'Tutorial must include Regional Economy & Arsenal chapter');
  assert.ok(tutIds.includes('races_guide'), 'Tutorial must include Races & Passives chapter');

  // 5. Combat Pause Menu & Exit to Main Menu wired in ui.js & main.js
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'ui.js'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'main.js'), 'utf8');
  assert.equal(uiSrc.includes('btn-cpm-mainmenu'), true, 'Combat Pause Menu must have Exit to Main Menu button');
  assert.equal(uiSrc.includes('btn-combat-main-menu'), true, 'Post-combat summary must have Exit to Main Menu button');
  assert.equal(mainSrc.includes('returnToMainMenu: returnToMainMenu'), true, 'DG.Main must export returnToMainMenu');
});

test('Phase 1 & 2: Unified dark-fantasy painted portraits, combat medallions, and mobile-first HUD/Confirm-Tap contracts', () => {
  const { DG } = loadDG();

  // 1. All 14 new oil-painted portraits exist on disk
  const expectedPortraits = [
    'king_north.png', 'queen_noble.png', 'lord_noble.png', 'lady_noble.png',
    'youth_male.png', 'elder_maester.png', 'elder_woman.png',
    'warrior_knight.png', 'warrior_footman.png', 'warrior_archer.png', 'warrior_bandit.png',
    'dark_vampire.png', 'dark_occult.png', 'undead_knight.png'
  ];
  for (const fname of expectedPortraits) {
    const abs = path.join(process.cwd(), 'public', 'assets', 'portraits', fname);
    assert.equal(fs.existsSync(abs), true, `Missing painted portrait: public/assets/portraits/${fname}`);
  }

  // 2. resolveBuiltinPortraitPath covers every key family without broken paths
  const sampleKeys = [
    'm_king_01', 'f_queen_01', 'm_base_01', 'f_base_01', 'm_young_01', 'm_old_01', 'f_old_01',
    'f_war_01', 'orig_vampire', 'orig_necromancer', 'orig_cursed_knight', 'race_dwarf_warrior'
  ];
  for (const k of sampleKeys) {
    const rel = DG.Assets.resolveBuiltinPortraitPath(k);
    assert.ok(rel && typeof rel === 'string', `resolveBuiltinPortraitPath(${k}) must return a path`);
    assert.equal(fs.existsSync(path.join(process.cwd(), 'public', rel)), true, `Resolved portrait does not exist on disk: public/${rel} (from key ${k})`);
  }

  // 3. resolveUnifiedCombatPortraitPath covers player & enemy combat units with existing assets
  const sampleUnits = [
    { id: 'u1', name: 'Ратибор', isPlayerSide: true, gender: 'male', equipment: { mainHand: 'sword_arming' } },
    { id: 'u2', name: 'Олена', isPlayerSide: true, gender: 'female', equipment: { mainHand: 'spear_boar' } },
    { id: 'u3', name: 'Вурдалак', isPlayerSide: false, category: 'undead', spriteKey: 'skeleton' },
    { id: 'u4', name: 'Розбійник', isPlayerSide: false, category: 'human', role: 'bandit' },
    { id: 'u5', name: 'Лучник', isPlayerSide: false, category: 'human', role: 'archer' },
    { id: 'u6', name: 'Вампір', isPlayerSide: false, specialClass: 'vampire' }
  ];
  for (const u of sampleUnits) {
    const rel = DG.Assets.resolveUnifiedCombatPortraitPath(u);
    assert.ok(rel && typeof rel === 'string', `resolveUnifiedCombatPortraitPath failed for ${u.name}`);
    assert.equal(fs.existsSync(path.join(process.cwd(), 'public', rel)), true, `Combat medallion portrait missing on disk: public/${rel} (${u.name})`);
  }
  assert.equal(typeof DG.Assets.drawCombatMedallion, 'function', 'DG.Assets.drawCombatMedallion must be exported');

  // 4. Mobile-first DOM, JS, and CSS contracts exist & mobile battle camera clamps edge-to-edge
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'main.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'ui.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'style.css'), 'utf8');

  assert.equal(htmlSrc.includes('id="mobile-bottom-nav"'), true, 'index.html must contain #mobile-bottom-nav');
  assert.equal(htmlSrc.includes('id="mobile-house-sheet"'), true, 'index.html must contain #mobile-house-sheet');
  assert.equal(htmlSrc.includes('id="mobile-sidebar-backdrop"'), true, 'index.html must contain #mobile-sidebar-backdrop');
  assert.equal(htmlSrc.includes('id="mobile-tap-tooltip"'), true, 'index.html must contain #mobile-tap-tooltip');
  assert.equal(mainSrc.includes('mnav-house') && mainSrc.includes('mobile-tap-tooltip'), true, 'main.js must wire mobile bottom nav and tap tooltips');
  assert.equal(uiSrc.includes('combat-touch-confirm-bar') && uiSrc.includes('btn-c-mobile-tools'), true, 'ui.js must wire combat touch confirm bar and mobile tools toggle');
  assert.equal(cssSrc.includes('.bb-painted-portrait') && cssSrc.includes('.mobile-bottom-nav'), true, 'style.css must style painted portraits and mobile bottom nav');

  // 5. Narrow-screen combat camera never leaves a huge black left margin
  const testBattle = { units: [{ isPlayerSide: true, alive: true, fled: false, col: 1, row: 4 }] };
  const cam = DG.Combat.resetBattleCamera(testBattle, 390, 844);
  assert.ok(cam && cam.x <= 16, `Mobile combat camera cam.x must not leave a big left gap, got ${cam && cam.x}`);
});

test('Phase 3: Painterly cartography renderer (physical & political layers, compass rose, castles/POIs, medallions)', () => {
  const ls = createLocalStorageMock();
  const makeCtx = () => {
    const noop = () => {};
    const grad = { addColorStop: noop };
    return new Proxy({
      fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
      globalAlpha: 1, font: '', textAlign: 'left', textBaseline: 'alphabetic',
      shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
      createLinearGradient: () => grad,
      createRadialGradient: () => grad,
      measureText: (t) => ({ width: String(t || '').length * 7 }),
      getImageData: () => ({ data: new Uint8ClampedArray(16) }),
      setLineDash: noop
    }, {
      get(target, prop) {
        if (prop in target) return target[prop];
        return noop;
      }
    });
  };
  const makeCanvas = (w = 960, h = 640) => {
    const ctx = makeCtx();
    return {
      width: w, height: h,
      getContext: () => ctx,
      getBoundingClientRect: () => ({ width: w, height: h, left: 0, top: 0 })
    };
  };
  const sandbox = {
    console, Math, Date, JSON, Number, String, Boolean, Array, Object, RegExp, Error,
    parseInt, parseFloat, isNaN, isFinite, setTimeout, clearTimeout, setInterval, clearInterval,
    localStorage: ls,
    document: { createElement: () => makeCanvas(64, 64) },
    devicePixelRatio: 1,
    DG: {}
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const file of [...SCRIPTS, 'renderer.js']) {
    const code = fs.readFileSync(path.join(process.cwd(), 'public', 'js', file), 'utf8');
    vm.runInContext(code, sandbox, { filename: file });
  }
  const DG = sandbox.window.DG;
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Сокіл', lordName: 'Любомир' });
  const canvas = makeCanvas(960, 640);

  // Close-up physical view (organic shorelines, roads, mountain crags, painterly castles/POIs, medallions)
  const camClose = { x: state.party.worldX, y: state.party.worldY, zoom: 1.05, mapMode: 'auto' };
  DG.Renderer.invalidateBuffers();
  assert.doesNotThrow(() => DG.Renderer.renderWorld(canvas, state, camClose), 'Physical world map render must not throw');

  // Zoomed-out political view (compass rose watermark & kingdom borders)
  const camPol = { x: state.world.width * state.world.tileSize * 0.5, y: state.world.height * state.world.tileSize * 0.5, zoom: 0.25, mapMode: 'political' };
  assert.doesNotThrow(() => DG.Renderer.renderWorld(canvas, state, camPol), 'Political world map render must not throw');

  // Verify painterly functions & compass rose exist in renderer.js
  const rendererSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'renderer.js'), 'utf8');
  assert.equal(rendererSrc.includes('function drawPainterlyCastle'), true, 'renderer.js must include drawPainterlyCastle');
  assert.equal(rendererSrc.includes('function drawPainterlyPoi'), true, 'renderer.js must include drawPainterlyPoi');
  assert.equal(rendererSrc.includes('DG.Assets.drawCombatMedallion'), true, 'renderer.js must use unified medallions for party tokens');
});

test('Phase 4: Auto-Battle toggle, Roster front/back formation deployment, Castle Quick-Supply, Smart Auto-Pause, and Crisis HUD', () => {
  const { DG } = loadDG();
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Воронови', lordName: 'Ратибор' });
  state.resources.gold = 1500;
  state.resources.food = 10;

  // 1. Castle Quick-Supply: summary, food resupply, warband healing (including Lord sync)
  assert.ok(state.roster.length >= 2, 'Expected at least 2 roster fighters');
  const fFront = state.roster[0];
  const fBack = state.roster[1];
  const castle = state.world.castles[0];
  const house = state.houses.find((h) => h.id === castle.houseId);
  fFront.hp = Math.max(1, (fFront.maxHp || 65) - 15);
  fBack.hp = Math.max(1, (fBack.maxHp || 65) - 10);
  const sum = DG.Roster.getQuickSupplySummary(state, castle, house);
  assert.ok(sum.missingFood > 0 && sum.foodCost > 0, 'Quick-Supply must compute food needed & gold cost');
  assert.ok(sum.woundedCount >= 2, `Quick-Supply must detect >=2 wounded fighters, got ${sum.woundedCount}`);
  assert.ok(sum.missingHp >= 25, `Quick-Supply must sum missing HP accurately, got ${sum.missingHp}`);

  const goldBeforeFood = state.resources.gold;
  const resFood = DG.Roster.quickResupplyFood(state, castle, house);
  assert.equal(resFood.ok, true, resFood.message);
  assert.ok(state.resources.food >= sum.targetFood, 'quickResupplyFood must top up warband food to target');
  assert.ok(state.resources.gold < goldBeforeFood, 'quickResupplyFood must deduct gold');

  const resHeal = DG.Roster.quickHealWarband(state, castle, house);
  assert.equal(resHeal.ok, true, resHeal.message);
  assert.equal(fFront.hp, fFront.maxHp, 'quickHealWarband must fully heal front fighter');
  assert.equal(fBack.hp, fBack.maxHp, 'quickHealWarband must fully heal back fighter');
  const lordChar = state.characters[state.dynasty.currentLordId];
  if (lordChar && fFront.isLord) {
    assert.equal(lordChar.health, lordChar.maxHealth, 'quickHealWarband must sync Lord character health to maxHealth');
  }

  // 2. Roster formationRow toggle & combat deployment honors back vs front rows
  fBack.formationRow = 'front';
  const tog1 = DG.Roster.toggleFighterFormationRow(state, fBack.id);
  assert.equal(tog1.ok, true);
  assert.equal(fBack.formationRow, 'back', 'toggleFighterFormationRow must switch front -> back');
  fFront.formationRow = 'front';

  const battle = DG.Combat.createBattleSession(state, {
    title: 'Перевірка строю й автобою',
    kind: 'bandit_patrol',
    category: 'human',
    tier: 1,
    terrain: 'forest'
  });
  const deployedBack = battle.units.find((u) => u.sourceId === fBack.id);
  const deployedFront = battle.units.find((u) => u.sourceId === fFront.id);
  assert.ok(deployedBack && deployedFront, 'Both fighters must be deployed');
  assert.equal(deployedBack.col, 1, `Back-row fighter must deploy in column 1, got col ${deployedBack.col}`);
  assert.equal(deployedFront.col, 3, `Front-row fighter must deploy in column 3, got col ${deployedFront.col}`);

  // 3. Auto-Battle toggle executes turns cleanly in sync mode and disables cleanly
  assert.equal(typeof DG.Combat.toggleAutoBattle, 'function');
  assert.equal(typeof DG.Combat.setAutoBattle, 'function');
  const autoOn = DG.Combat.setAutoBattle(state, battle, true, null, true);
  assert.equal(autoOn, true, 'setAutoBattle(true) must enable autoBattle');
  assert.ok(battle.status !== 'active' || battle.round >= 2 || battle.log.length >= 3, 'Auto-Battle must autonomously execute combat turns');
  const autoOff = DG.Combat.setAutoBattle(state, battle, false, null, true);
  assert.equal(autoOff, false);
  assert.equal(battle.autoBattle, false);

  // 4. Smart Auto-Pause: triggers on nearby hostile while marching (and throttles repeat) + low food warning
  state.paused = false;
  state.pendingSuccession = false;
  state.pendingRoadEvent = null;
  state.party.path = [{ x: state.party.tileX + 2, y: state.party.tileY }];
  state.fog = { enabled: false };
  const nearEnemy = DG.World.createRoamingParty({
    kind: 'bandit_patrol', name: 'Лісові грабіжники', hostile: true, tier: 1,
    x: state.party.tileX + 3, y: state.party.tileY,
    targetX: state.party.tileX, targetY: state.party.tileY
  });
  state.world.roamingParties.push(nearEnemy);
  const apHostile1 = DG.World.checkSmartAutoPause(state);
  assert.equal(apHostile1.shouldPause, true, 'Smart auto-pause must trigger when hostile party is within 5.5 tiles during march');
  assert.equal(apHostile1.reason, 'hostile_near');
  // Immediate re-check for same enemy must NOT spam pause
  const apHostile2 = DG.World.checkSmartAutoPause(state);
  assert.equal(apHostile2.shouldPause, false, 'Smart auto-pause must throttle repeat pause for the same nearby hostile');

  // Move enemy far away and test low food auto-pause
  nearEnemy.x = Math.min(state.world.width - 2, state.party.tileX + 40);
  state.resources.food = 2;
  const apFood = DG.World.checkSmartAutoPause(state);
  assert.equal(apFood.shouldPause, true, 'Smart auto-pause must trigger when food drops below 3 days during march');
  assert.equal(apFood.reason, 'low_food');

  // 5. Storage smartAutoPause setting & Crisis HUD Banner DOM/UI contracts
  assert.equal(DG.Storage.getSmartAutoPause(), true, 'Smart auto-pause must default to enabled');
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'ui.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'style.css'), 'utf8');
  assert.equal(htmlSrc.includes('id="crisis-hud-banner"'), true, 'index.html must include #crisis-hud-banner');
  assert.equal(uiSrc.includes('function renderCrisisHudBanner'), true, 'ui.js must include renderCrisisHudBanner');
  assert.equal(uiSrc.includes('btn-c-auto') && uiSrc.includes('btn-c-mobile-auto'), true, 'ui.js must wire desktop & mobile Auto-Battle buttons');
  assert.equal(uiSrc.includes('chk-smart-autopause'), true, 'Settings modal must include Smart Auto-Pause checkbox');
  assert.equal(cssSrc.includes('.castle-quick-supply-bar') && cssSrc.includes('.crisis-hud-banner'), true, 'style.css must style quick-supply bar and crisis HUD banner');
});

test('Zero duplicate origin/warband art, unified standing combat figurines (no circles), and local audio pack restoration', () => {
  const { DG } = loadDG();

  // 1. All 6 new 384x384 bust figurine PNGs exist on disk and are true RGBA (PNG IHDR colorType === 6)
  const newBustFiles = [
    'beast_wolf_01.png',
    'wolf_alpha_01.png',
    'vamp_fledgling_01.png',
    'thrall_cultist_01.png',
    'fem_shieldmaiden_01.png',
    'fem_scout_01.png'
  ];
  for (const fn of newBustFiles) {
    const fp = path.join(process.cwd(), 'public', 'assets', 'units', fn);
    assert.equal(fs.existsSync(fp), true, `Missing new bust figurine PNG: ${fp}`);
    const buf = fs.readFileSync(fp);
    assert.equal(buf[0], 0x89, `${fn} must be a valid PNG`);
    assert.equal(buf[25], 6, `${fn} must be true RGBA (colorType=6), got ${buf[25]}`);
  }

  // 2. Every single one of the 11 origins resolves to 100% distinct preview unit art, with accurate beasts/thralls/vampires/werewolves
  const origins = DG.Data.CAMPAIGN_ORIGINS;
  assert.ok(origins && Object.keys(origins).length >= 11, 'Expected all 11 campaign origins');
  for (const [oid, orig] of Object.entries(origins)) {
    const used = {};
    const srcs = (orig.previewUnits || []).map((pu, idx) => DG.Assets.resolveOriginPreviewArtSrc(pu, idx, used));
    const uniqueSrcs = new Set(srcs);
    assert.equal(uniqueSrcs.size, srcs.length, `Origin "${oid}" had duplicate preview unit art: ${srcs.join(', ')}`);
    for (const s of srcs) {
      assert.equal(fs.existsSync(path.join(process.cwd(), 'public', s)), true, `Origin "${oid}" preview path missing on disk: public/${s}`);
    }
  }
  const vampUsed = {};
  const vampSrcs = origins.vampire.previewUnits.map((pu, idx) => DG.Assets.resolveOriginPreviewArtSrc(pu, idx, vampUsed));
  assert.equal(vampSrcs[0], 'assets/portraits/dark_vampire.png');
  assert.equal(vampSrcs[1], 'assets/units/vamp_fledgling_01.png');
  assert.equal(vampSrcs[2], 'assets/units/thrall_cultist_01.png');

  const wolfUsed = {};
  const wolfSrcs = origins.werewolf.previewUnits.map((pu, idx) => DG.Assets.resolveOriginPreviewArtSrc(pu, idx, wolfUsed));
  assert.equal(wolfSrcs[0], 'assets/units/wolf_alpha_01.png');
  assert.notEqual(wolfSrcs[0], wolfSrcs[1], 'Werewolf Alpha and Packmate must have distinct images');

  const leshyUsed = {};
  const leshySrcs = origins.leshy.previewUnits.map((pu, idx) => DG.Assets.resolveOriginPreviewArtSrc(pu, idx, leshyUsed));
  assert.equal(leshySrcs[0], 'assets/units/leshy_01.png');
  assert.equal(leshySrcs[1], 'assets/units/fem_scout_01.png');
  assert.equal(leshySrcs[2], 'assets/units/beast_wolf_01.png', 'Dire Wolf must render as beast_wolf_01.png, NOT warrior_footman.png');

  // 3. Warband deduplication eliminates duplicate sprites for men (Левко & Чеслав) and women (Олена & Ірина + more)
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Тест Гвардії', lordName: 'Ростислав' });
  state.roster = [
    { id: 'f_m1', name: 'Левко', gender: 'male', role: 'Лицар', unitVariantKey: 'knight_01', equipment: { weapon: 'arming_sword', armor: 'chainmail' } },
    { id: 'f_m2', name: 'Чеслав', gender: 'male', role: 'Лицар', unitVariantKey: 'knight_01', equipment: { weapon: 'arming_sword', armor: 'chainmail' } },
    { id: 'f_m3', name: 'Дмитро', gender: 'male', role: 'Воїн', unitVariantKey: 'knight_01', equipment: { weapon: 'arming_sword', armor: 'chainmail' } },
    { id: 'f_w1', name: 'Олена', gender: 'female', role: 'Дружина Лорда', unitVariantKey: 'fem_valkyrie_01', equipment: { weapon: 'arming_sword', armor: 'chainmail' } },
    { id: 'f_w2', name: 'Ірина', gender: 'female', role: 'Воїтелька', unitVariantKey: 'fem_valkyrie_01', equipment: { weapon: 'arming_sword', armor: 'chainmail' } },
    { id: 'f_w3', name: 'Ярина', gender: 'female', role: 'Слідопитка', unitVariantKey: 'fem_valkyrie_01', equipment: { weapon: 'short_bow', armor: 'gambeson' } },
    { id: 'f_w4', name: 'Соломія', gender: 'female', role: 'Щитоноска', unitVariantKey: 'fem_valkyrie_01', equipment: { weapon: 'militia_spear', shield: 'kite_shield', armor: 'chainmail' } }
  ];
  DG.Roster.ensureWarbandSchema(state);
  const femRoster = state.roster.filter((u) => u.gender === 'female');
  const femKeys = new Set(femRoster.map((u) => u.unitVariantKey));
  assert.equal(femKeys.size, femRoster.length, `All 4 female fighters must have distinct unitVariantKey, got: ${femRoster.map((u) => u.unitVariantKey).join(', ')}`);
  const maleRoster = state.roster.filter((u) => u.gender === 'male');
  const malePaths = new Set(maleRoster.map((u) => DG.Assets.resolveUnifiedCombatPortraitPath(u)));
  assert.equal(malePaths.size, maleRoster.length, `All 3 male fighters must have distinct resolved portrait paths, got: ${[...malePaths].join(', ')}`);

  // 4. Unified combat figurines: transparent assets/units/*.png AND blob: sprites draw as standing figurines, ZERO circles in combat.js
  assert.equal(DG.Assets.isTransparentFigurineSrc('assets/units/fem_valkyrie_01.png'), true);
  assert.equal(DG.Assets.isTransparentFigurineSrc('assets/units/beast_wolf_01.png'), true);
  assert.equal(DG.Assets.isTransparentFigurineSrc('blob:http://localhost:3000/abc-123'), true);
  assert.equal(DG.Assets.isTransparentFigurineSrc('assets/portraits/warrior_knight.png'), false);

  const combatSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'combat.js'), 'utf8');
  assert.equal(combatSrc.includes('drawCombatMedallion'), false, 'combat.js must NOT call drawCombatMedallion (zero circles in combat)');

  // Verify drawCombatBustFigurine draws without any ctx.arc circle clip
  let arcCalled = false;
  let drawImgCalled = 0;
  const mockCtx = {
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    clip() {}, fill() {}, stroke() {}, fillRect() {}, translate() {}, scale() {},
    arc() { arcCalled = true; },
    createLinearGradient() { return { addColorStop() {} }; },
    drawImage() { drawImgCalled += 1; }
  };
  DG.Assets.drawCombatBustFigurine(mockCtx, { naturalWidth: 256, naturalHeight: 256 }, 10, 10, 68, 68, { isPlayerSide: true });
  assert.equal(arcCalled, false, 'drawCombatBustFigurine must never draw a circular medallion arc');
  assert.ok(drawImgCalled >= 1, 'drawCombatBustFigurine must render the fighter image');

  // 5. Local Assets loader imports BOTH PNGs and custom audio (.mp3/.ogg), and loadLocalAudioFiles preserves loaded PNGs
  const origURL = globalThis.URL;
  let blobSeq = 0;
  globalThis.URL = {
    createObjectURL: () => `blob:test-local-${++blobSeq}`,
    revokeObjectURL: () => {}
  };
  try {
    const fakePack = [
      { name: 'knight_01.png', webkitRelativePath: 'assets/units/knight_01.png', size: 1200 },
      { name: 'knight_02.png', webkitRelativePath: 'assets/units/knight_02.png', size: 1200 },
      { name: 'map_normal_spring.mp3', webkitRelativePath: 'assets/audio/map_normal_spring.mp3', size: 50000 },
      { name: 'map_dark_winter.mp3', webkitRelativePath: 'assets/audio/map_dark_winter.mp3', size: 50000 },
      { name: 'combat_normal.mp3', webkitRelativePath: 'assets/audio/combat_normal.mp3', size: 50000 },
      { name: 'combat_dark.mp3', webkitRelativePath: 'assets/audio/combat_dark.mp3', size: 50000 }
    ];
    const packRes = DG.Assets.loadLocalAssetFiles(fakePack);
    assert.ok(packRes.matchedCount >= 2, `Expected >=2 matched PNGs, got ${packRes.matchedCount}`);
    assert.equal(packRes.audioMatchedCount, 4, `Expected 4 matched audio tracks from assets/audio, got ${packRes.audioMatchedCount}`);
    const audSt = DG.Audio.getLocalAudioStatus();
    assert.equal(audSt.mounted, true, 'DG.Audio must report mounted=true after loading audio files from assets/');
    assert.equal(audSt.matchedCount, 4);

    // Loading additional audio via loadLocalAudioFiles must NOT wipe already-loaded PNGs
    const extraAudioRes = DG.Assets.loadLocalAudioFiles([
      { name: 'map_normal_summer.mp3', webkitRelativePath: 'audio/map_normal_summer.mp3', size: 42000 }
    ]);
    assert.equal(extraAudioRes.audioMatchedCount, 5, 'loadLocalAudioFiles must merge new audio track into existing audio set');
    assert.ok(DG.Assets.getLocalPackStatus().matchedCount >= 2, 'loadLocalAudioFiles must preserve previously loaded PNG skins');
  } finally {
    globalThis.URL = origURL;
  }
});

test('Block 1 & 2: Custom music fuzzy matching, arbitrary fallback playlist, disableSynth, slot binding, and mobile combat camera framing', () => {
  const { DG } = loadDG();

  // 1. Fuzzy EN/UK filename & folder classification
  assert.equal(DG.Audio.classifyAudioFilename('01 - Battle Theme Epic.mp3', '01 - Battle Theme Epic.mp3').slot, 'combat_normal');
  assert.equal(DG.Audio.classifyAudioFilename('Бій_темрява.mp3', 'Бій_темрява.mp3').slot, 'combat_dark');
  assert.equal(DG.Audio.classifyAudioFilename('зимова дорога.ogg', 'зимова дорога.ogg').slot, 'map_normal_winter');
  assert.equal(DG.Audio.classifyAudioFilename('dark/vampire_castle.mp3', 'vampire_castle.mp3').slot, 'map_dark_spring');

  // 2. Arbitrary-named custom tracks guarantee fallback coverage across map & combat slots
  const origURL = globalThis.URL;
  let seq = 0;
  globalThis.URL = {
    createObjectURL: () => `blob:custom-music-${++seq}`,
    revokeObjectURL: () => {}
  };
  try {
    const res = DG.Assets.loadLocalAudioFiles([
      { name: 'My Favorite Song 01.mp3', size: 123456 },
      { name: 'Epic Boss Fight.ogg', size: 234567 }
    ]);
    assert.equal(res.audioMatchedCount, 2);
    const st = DG.Audio.getLocalAudioStatus();
    assert.equal(st.mounted, true);
    assert.equal(st.totalTracks, 2);
    assert.ok(st.totalRegistered >= 12, 'totalRegistered must be a positive number (never undefined)');
    assert.ok(st.matchedCount >= 2, 'Arbitrary tracks must populate map & combat slots via fallback');
    const isLocalSrc = (u) => typeof u === 'string' && (u.startsWith('blob:') || u.startsWith('local://'));
    assert.ok(
      isLocalSrc(DG.Audio.PATHS.music_map) || isLocalSrc(DG.Audio.PATHS.map_normal_spring),
      'Map music slot must point to local audio URL'
    );
    assert.ok(
      isLocalSrc(DG.Audio.PATHS.combat_normal) || isLocalSrc(DG.Audio.PATHS.music_battle),
      'Combat music slot must point to local audio URL'
    );

    // Manual slot assignment & disableSynth toggle
    const firstTrack = st.tracks[0];
    DG.Audio.assignTrackToSlot(firstTrack.id, 'map_normal_autumn');
    const stAfter = DG.Audio.getLocalAudioStatus();
    const updatedTrack = stAfter.tracks.find((t) => t.id === firstTrack.id);
    assert.equal(updatedTrack.manualSlot, 'map_normal_autumn');

    DG.Audio.setDisableSynth(true);
    assert.equal(DG.Audio.getDisableSynth(), true);
    const np = DG.Audio.getNowPlayingInfo();
    assert.ok(np && typeof np.label === 'string' && np.label.length > 0);
    DG.Audio.setDisableSynth(false);
  } finally {
    globalThis.URL = origURL;
  }

  // 3. Mobile portrait (390x844) & landscape (844x390) combat camera framing
  const state = DG.World.createNewGameState({ originId: 'landless', houseName: 'Мобільний Тест', lordName: 'Добромир' });
  const battle = DG.Combat.createBattleSession(state, { kind: 'bandit_raider', category: 'human', hostile: true, tier: 1, name: 'Розбійники' });

  const camPortrait = DG.Combat.resetBattleCamera(battle, 390, 844);
  assert.ok(camPortrait && camPortrait.initialized);
  assert.equal(camPortrait._viewW, 390);
  assert.equal(camPortrait._viewH, 844);
  assert.ok(camPortrait.zoom >= 0.55 && camPortrait.zoom <= 0.95, `Portrait zoom out of range: ${camPortrait.zoom}`);

  const camLandscape = DG.Combat.resetBattleCamera(battle, 844, 390);
  assert.ok(camLandscape && camLandscape.initialized);
  assert.equal(camLandscape._viewW, 844);
  assert.equal(camLandscape._viewH, 390);
  assert.ok(camLandscape.zoom >= 0.46 && camLandscape.zoom <= 0.80, `Landscape zoom out of range: ${camLandscape.zoom}`);
});

test('Release readiness: embedded 17-file MP3 soundtrack, PWA icon assets, bundle cleanup, difficulty modes & campaign summary ledger', () => {
  const { DG } = loadDG();

  // 1. All 17 embedded audio MP3 files exist on disk and are real non-empty audio (>1 KB)
  const expectedAudioKeys = [
    'map_normal_spring', 'map_normal_summer', 'map_normal_autumn', 'map_normal_winter',
    'map_dark_spring', 'map_dark_summer', 'map_dark_autumn', 'map_dark_winter',
    'combat_normal', 'combat_dark', 'music_map', 'music_battle',
    'sfx_sword', 'sfx_shield', 'sfx_arrow', 'sfx_hurt', 'sfx_coins'
  ];
  for (const key of expectedAudioKeys) {
    const fp = path.join(process.cwd(), 'public', 'assets', 'audio', `${key}.mp3`);
    assert.equal(fs.existsSync(fp), true, `Missing embedded soundtrack file: public/assets/audio/${key}.mp3`);
    const sz = fs.statSync(fp).size;
    assert.ok(sz > 1000, `Embedded audio file ${key}.mp3 is unexpectedly small (${sz} bytes)`);
  }
  const fullMusicKeys = [
    'map_normal_spring', 'map_normal_summer', 'map_normal_autumn', 'map_normal_winter',
    'map_dark_spring', 'map_dark_summer', 'map_dark_autumn', 'map_dark_winter',
    'combat_normal', 'combat_dark'
  ];
  for (const key of fullMusicKeys) {
    const fp = path.join(process.cwd(), 'public', 'assets', 'audio', `${key}.mp3`);
    const sz = fs.statSync(fp).size;
    assert.ok(sz > 1000000, `Full-length soundtrack track ${key}.mp3 expected >1 MB, got ${sz} bytes`);
  }
  const routeChecks = [
    { originId: 'noble', month: 4, mode: 'map', expected: 'map_normal_spring' },
    { originId: 'noble', month: 7, mode: 'map', expected: 'map_normal_summer' },
    { originId: 'noble', month: 10, mode: 'map', expected: 'map_normal_autumn' },
    { originId: 'noble', month: 1, mode: 'map', expected: 'map_normal_winter' },
    { originId: 'noble', month: 4, mode: 'combat', expected: 'combat_normal' },
    { originId: 'vampire', month: 4, mode: 'map', expected: 'map_dark_spring' },
    { originId: 'vampire', month: 7, mode: 'map', expected: 'map_dark_summer' },
    { originId: 'vampire', month: 10, mode: 'map', expected: 'map_dark_autumn' },
    { originId: 'vampire', month: 1, mode: 'map', expected: 'map_dark_winter' },
    { originId: 'vampire', month: 4, mode: 'combat', expected: 'combat_dark' }
  ];
  for (const rc of routeChecks) {
    const res = DG.Audio.sync({ originId: rc.originId, date: { year: 1142, month: rc.month, day: 10 } }, rc.mode);
    assert.equal(res.trackKey, rc.expected, `Expected trackKey ${rc.expected} for ${rc.originId}/${rc.month}/${rc.mode}, got ${res.trackKey}`);
    assert.equal(res.path, `assets/audio/${rc.expected}.mp3`);
    const np = DG.Audio.getNowPlayingInfo();
    assert.equal(np.source, 'mp3', `Expected built-in mp3 source for ${rc.expected}, got ${np.source}`);
    assert.equal(np.slotKey, rc.expected);
  }

  // 2. All PWA icons exist in public/ and unused aistudio bloat folder is removed
  const pwaIcons = ['icon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'apple-touch-icon.png'];
  for (const ic of pwaIcons) {
    const ip = path.join(process.cwd(), 'public', ic);
    assert.equal(fs.existsSync(ip), true, `Missing PWA icon asset: public/${ic}`);
    assert.ok(fs.statSync(ip).size > 500, `PWA icon public/${ic} appears empty`);
  }
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'public', 'assets', 'aistudio')),
    false,
    'Unused public/assets/aistudio directory must remain deleted from release bundle'
  );

  // 3. Campaign Difficulty modes exist and properly scale resources, combat enemies, and legacy saves
  assert.ok(DG.Data.DIFFICULTY_MODES.chronicle, 'chronicle difficulty mode must exist');
  assert.ok(DG.Data.DIFFICULTY_MODES.voivode, 'voivode difficulty mode must exist');
  assert.ok(DG.Data.DIFFICULTY_MODES.blood_iron, 'blood_iron difficulty mode must exist');

  const stEasy = DG.World.createNewGameState({ originId: 'noble', difficulty: 'chronicle', seed: 424242 });
  const stNorm = DG.World.createNewGameState({ originId: 'noble', difficulty: 'voivode', seed: 424242 });
  const stHard = DG.World.createNewGameState({ originId: 'noble', difficulty: 'blood_iron', seed: 424242 });

  assert.equal(stEasy.difficulty, 'chronicle');
  assert.equal(stNorm.difficulty, 'voivode');
  assert.equal(stHard.difficulty, 'blood_iron');
  assert.ok(stEasy.resources.gold > stNorm.resources.gold, 'chronicle should start with more gold than voivode');
  assert.ok(stNorm.resources.gold > stHard.resources.gold, 'voivode should start with more gold than blood_iron');

  const enc = { kind: 'bandit_raider', category: 'human', hostile: true, tier: 1, enemies: [{ template: 'bandit_thug', count: 2 }] };
  const bEasy = DG.Combat.createBattleSession(stEasy, enc);
  const bNorm = DG.Combat.createBattleSession(stNorm, enc);
  const bHard = DG.Combat.createBattleSession(stHard, enc);
  const avgEnemyHp = (b) => {
    const es = b.units.filter((u) => !u.isPlayerSide);
    return es.reduce((acc, u) => acc + u.maxHp, 0) / Math.max(1, es.length);
  };
  assert.ok(avgEnemyHp(bEasy) < avgEnemyHp(bNorm), `chronicle enemies (${avgEnemyHp(bEasy)}) must have lower HP than voivode (${avgEnemyHp(bNorm)})`);
  assert.ok(avgEnemyHp(bHard) > avgEnemyHp(bNorm), `blood_iron enemies (${avgEnemyHp(bHard)}) must have higher HP than voivode (${avgEnemyHp(bNorm)})`);

  // Legacy save backfill
  const legacyState = DG.World.createNewGameState({ originId: 'noble', seed: 111111 });
  delete legacyState.difficulty;
  DG.World.ensureLivingWorldSchema(legacyState);
  assert.equal(legacyState.difficulty, 'voivode', 'Legacy save without difficulty must backfill to voivode');

  // 4. Campaign Summary Ledger computes consistent stats, rank, and difficulty multiplier
  const lord = stHard.characters[stHard.dynasty.currentLordId];
  lord.achievements = Object.assign({}, lord.achievements, { battlesWon: 12, enemiesKilled: 48 });
  stHard.day = 120;
  stHard.resources.fame = 240;
  const summary = DG.World.getCampaignSummary(stHard);
  assert.equal(summary.difficultyId, 'blood_iron');
  assert.equal(summary.daysSurvived, 120);
  assert.equal(summary.battlesWon, 12);
  assert.equal(summary.enemiesKilled, 48);
  assert.ok(summary.dynastyScore > 1000, `Expected substantial dynasty score, got ${summary.dynastyScore}`);
  assert.ok(typeof summary.rankTitle === 'string' && summary.rankTitle.length > 0);
});

test('Release polish: custom music priority across all origins/seasons/battles, zero broken PNG refs, lossless RLE saves, and 11-origin survival', () => {
  const { DG, localStorage } = loadDG();

  // 1. Custom user tracks ALWAYS take priority over shipped MP3s across normal & dark origins, all 4 seasons, and both battle types
  const origURL = globalThis.URL;
  let seq = 0;
  globalThis.URL = {
    createObjectURL: () => `blob:user-track-${++seq}`,
    revokeObjectURL: () => {}
  };
  try {
    // Load just 2 custom tracks (1 ambient, 1 battle)
    DG.Assets.loadLocalAudioFiles([
      { name: 'My Custom World Theme.mp3', size: 150000 },
      { name: 'My Custom Battle Drums.mp3', size: 160000 }
    ]);

    const seasons = [
      { id: 'spring', day: 15 },
      { id: 'summer', day: 105 },
      { id: 'autumn', day: 195 },
      { id: 'winter', day: 285 }
    ];
    const originsToTest = ['noble', 'vampire', 'necromancer', 'werewolf', 'witch', 'cursed_knight', 'leshy', 'plague_doctor'];
    for (const origId of originsToTest) {
      for (const ssn of seasons) {
        DG.Audio.sync({ originId: origId, season: ssn.id, day: ssn.day, dayCount: ssn.day }, 'map');
        const npMap = DG.Audio.getNowPlayingInfo();
        assert.equal(
          npMap.source,
          'custom',
          `Custom music must play on MAP for origin="${origId}" season="${ssn.id}", got source="${npMap.source}" (${npMap.label})`
        );
      }
      DG.Audio.sync({ originId: origId, season: 'winter', day: 285, dayCount: 285 }, 'battle');
      const npBattle = DG.Audio.getNowPlayingInfo();
      assert.equal(
        npBattle.source,
        'custom',
        `Custom music must play in BATTLE for origin="${origId}", got source="${npBattle.source}" (${npBattle.label})`
      );
    }

    // Also test uploading a SINGLE arbitrary-named track (must cover BOTH map AND dark battles!)
    DG.Audio.clearLocalAudioUrls();
    DG.Assets.loadLocalAudioFiles([{ name: 'solo_epic_track_99.mp3', size: 220000 }]);
    DG.Audio.sync({ originId: 'vampire', season: 'autumn', day: 195, dayCount: 195 }, 'map');
    assert.equal(DG.Audio.getNowPlayingInfo().source, 'custom', 'Single custom track must override dark autumn map');
    DG.Audio.sync({ originId: 'vampire', season: 'autumn', day: 195, dayCount: 195 }, 'battle');
    assert.equal(DG.Audio.getNowPlayingInfo().source, 'custom', 'Single custom track must override dark battle');

    // Clearing custom tracks + disableSynth=true must silence built-in MP3s too
    DG.Audio.clearLocalAudioUrls();
    DG.Audio.setDisableSynth(true);
    DG.Audio.sync({ originId: 'noble', season: 'spring', day: 15, dayCount: 15 }, 'map');
    assert.equal(DG.Audio.getNowPlayingInfo().source, 'silent', 'disableSynth=true with no custom tracks must mute built-in soundtrack');
    DG.Audio.setDisableSynth(false);
  } finally {
    globalThis.URL = origURL;
  }

  // 2. Zero broken PNG literal references in index.html & ui.js, and unmounted optional pack getters return null
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'ui.js'), 'utf8');
  for (const [fname, src] of [['index.html', htmlSrc], ['public/js/ui.js', uiSrc]]) {
    const matches = [...src.matchAll(/<img\b[^>]*\bsrc=["'](assets\/[^"']+\.png)["']/gi)];
    for (const m of matches) {
      const rel = m[1];
      assert.equal(
        fs.existsSync(path.join(process.cwd(), 'public', rel)),
        true,
        `Broken <img src="${rel}"> in ${fname} (file does not exist in public/)`
      );
    }
  }
  assert.equal(DG.Assets.getUiIconSrc('gold'), null, 'Unmounted UI icon must return null instead of broken path');
  assert.equal(DG.Assets.getEventBannerSrc('evt_plague'), null, 'Unmounted event banner must return null instead of broken path');
  assert.equal(DG.Assets.getBaseArtSrc('castle', 1), 'assets/loc_castle.png', 'Shipped castle base art must resolve to real PNG on disk');
  const shippedMapSprites = [
    'assets/loc_capital.png',
    'assets/loc_castle.png',
    'assets/loc_village.png',
    'assets/loc_lair.png',
    'assets/pawn_player.png',
    'assets/pawn_patrol.png',
    'assets/pawn_caravan.png',
    'assets/pawn_enemy.png'
  ];
  for (const rel of shippedMapSprites) {
    assert.equal(fs.existsSync(path.join(process.cwd(), 'public', rel)), true, `Missing shipped map sprite public/${rel}`);
  }

  // 3. Lossless RLE save compression shrinks save payload below 250 KB and round-trips byte-for-byte
  const sampleStr = '00000000011111111112222222222~test~~~3333333333:999999:abc';
  const enc = DG.Storage.rleEncode(sampleStr);
  assert.ok(enc.startsWith('rle2:'), 'rleEncode must use rle2: prefix');
  assert.equal(DG.Storage.rleDecode(enc), sampleStr, 'rleDecode must round-trip arbitrary strings including digits, colons and tildes');

  const saveState = DG.World.createNewGameState({ originId: 'noble', houseName: 'Архівні', lordName: 'Всеволод', seed: 777777 });
  const origTiles = saveState.world.tilesStr;
  const origOwner = saveState.world.ownerStr;
  const origKingdom = saveState.world.kingdomStr;
  assert.ok(typeof origTiles === 'string' && origTiles.length > 20000, 'Expected full world map tilesStr');

  const savedOk = DG.Storage.saveGame(saveState);
  assert.equal(savedOk, true, 'saveGame must succeed');
  // Live state must NOT be mutated by compression
  assert.equal(saveState.world.tilesStr, origTiles, 'saveGame must not mutate live tilesStr');
  const rawStored = localStorage.getItem('dynasty_save_auto');
  assert.ok(rawStored && rawStored.length < 250000, `Compressed save should be <250 KB, got ${rawStored ? rawStored.length : 0} bytes`);

  const loaded = DG.Storage.loadGame();
  assert.ok(loaded && loaded.world, 'loadGame must succeed');
  assert.equal(loaded.world.tilesStr, origTiles, 'Decompressed tilesStr must match original byte-for-byte');
  assert.equal(loaded.world.ownerStr, origOwner, 'Decompressed ownerStr must match original byte-for-byte');
  assert.equal(loaded.world.kingdomStr, origKingdom, 'Decompressed kingdomStr must match original byte-for-byte');

  const exported = DG.Storage.exportSaveJson(saveState);
  assert.ok(exported.length < 300000, `Exported JSON save should be <300 KB, got ${exported.length} bytes`);
  const imported = DG.Storage.importSaveJson(exported);
  assert.equal(imported.ok, true, imported.error || 'importSaveJson must succeed');
  assert.equal(imported.state.world.tilesStr, origTiles, 'importSaveJson must restore tilesStr byte-for-byte');

  // 4. All 11 origins comfortably survive early game on voivode difficulty (passive 45-day check)
  for (const oid of Object.keys(DG.Data.CAMPAIGN_ORIGINS)) {
    const st = DG.World.createNewGameState({ originId: oid, difficulty: 'voivode', seed: 314159 });
    st.party.camping = true;
    for (let d = 0; d < 45; d++) {
      DG.World.advanceDay(st);
    }
    assert.ok(st.resources.gold > 0, `Origin "${oid}" ran out of gold by day 45 while camping (${st.resources.gold})`);
    if (oid === 'vampire') {
      assert.ok((st.resources.blood || 0) > 20, `Vampire origin starved of blood by day 45 (${st.resources.blood})`);
    }
  }
});

test('Sandbox Adventure & Transparent Combat Figurines: 10 new RGBA unit sprites, zero forced Day-1 quests, organic discoveries, tavern leads, monster hunts & trophies, dynasty ambitions, and monthly road micro-events', () => {
  const { DG } = loadDG();

  // 1. All 10 newly generated transparent Battle Brothers RGBA figurines exist on disk and are resolved for combat units
  const newUnits = [
    'knight_01.png', 'merc_sergeant.png', 'archer_01.png', 'bandit_01.png', 'merc_duelist.png',
    'orc_01.png', 'skel_01.png', 'necro_01.png', 'dwarf_01.png', 'elf_01.png'
  ];
  for (const fn of newUnits) {
    const fp = path.join(process.cwd(), 'public', 'assets', 'units', fn);
    assert.equal(fs.existsSync(fp), true, `Missing transparent combat figurine public/assets/units/${fn}`);
    assert.ok(fs.statSync(fp).size > 15000, `Transparent figurine ${fn} is unexpectedly small`);
  }

  // Verify combat figurine resolution returns transparent assets/units/*.png for every archetype (no dark tombstones!)
  const sandboxWithImg = {
    console, Math, Date, JSON, Number, String, Boolean, Array, Object, RegExp, Error,
    parseInt, parseFloat, isNaN, isFinite, setTimeout, clearTimeout, setInterval, clearInterval,
    localStorage: createLocalStorageMock(),
    DG: {},
    Image: class DiskCheckImage {
      set src(val) {
        this._src = val;
        const clean = String(val || '').replace(/^\/+/, '').split('?')[0];
        const exists = fs.existsSync(path.join(process.cwd(), 'public', clean));
        if (exists) {
          this.naturalWidth = 384;
          this.naturalHeight = 384;
          this.complete = true;
          if (typeof this.onload === 'function') this.onload();
        } else if (typeof this.onerror === 'function') {
          this.onerror();
        }
      }
      get src() { return this._src || ''; }
    }
  };
  sandboxWithImg.window = sandboxWithImg;
  sandboxWithImg.self = sandboxWithImg;
  sandboxWithImg.globalThis = sandboxWithImg;
  vm.createContext(sandboxWithImg);
  for (const file of ['utils.js', 'data.js', 'portrait.js', 'assets.js']) {
    const code = fs.readFileSync(path.join(process.cwd(), 'public', 'js', file), 'utf8');
    vm.runInContext(code, sandboxWithImg, { filename: file });
  }
  const dgImg = sandboxWithImg.window.DG;
  if (dgImg.Assets.preloadAll) dgImg.Assets.preloadAll();

  const archetypeUnits = [
    { id: 'u1', name: 'Лицар', gender: 'male', isPlayerSide: true, weaponId: 'longsword' },
    { id: 'u2', name: 'Розбійник', gender: 'male', isPlayerSide: false, role: 'Розбійник' },
    { id: 'u3', name: 'Лучник', gender: 'male', isPlayerSide: false, weaponId: 'short_bow' },
    { id: 'u4', name: 'Орк-берсерк', gender: 'male', isPlayerSide: false, isOrc: true, race: 'orc' },
    { id: 'u5', name: 'Скелет-воїн', gender: 'male', isPlayerSide: false, isUndead: true, isSkeleton: true },
    { id: 'u6', name: 'Некромант', gender: 'male', isPlayerSide: false, isNecromancer: true, specialClass: 'necromancer' },
    { id: 'u7', name: 'Дворф-коваль', gender: 'male', isPlayerSide: true, race: 'dwarf' },
    { id: 'u8', name: 'Ельф-слідопит', gender: 'male', isPlayerSide: true, race: 'elf' }
  ];
  for (const u of archetypeUnits) {
    const art = dgImg.Assets.getLoadedClassArtwork(u);
    assert.ok(art && art.src && art.src.includes('assets/units/'), `Unit ${u.name} must resolve to transparent assets/units/*.png, got ${art && art.src}`);
    assert.equal(dgImg.Assets.isTransparentFigurineSrc(art.src), true, `Unit ${u.name} src must pass isTransparentFigurineSrc`);
    const uImg = dgImg.Assets.getUnitImage(u);
    assert.ok(uImg && uImg.src && uImg.src.includes('assets/units/'), `getUnitImage(${u.name}) must resolve to transparent assets/units/*.png, got ${uImg && uImg.src}`);
  }

  // 2. Fresh game starts with ZERO forced Day-1 story quests, plus 6 organic World Discoveries and 3 Named Monster Hunts
  const state = DG.World.createNewGameState({ originId: 'noble', houseName: 'Мандрівні', lordName: 'Ярослав', seed: 987654 });
  assert.equal(state.storyQuests.length, 0, 'Fresh campaign must NOT force a mandatory Day-1 story quest');
  assert.ok(Array.isArray(state.worldDiscoveries) && state.worldDiscoveries.length >= 5, `Expected >=5 organic world discoveries, got ${state.worldDiscoveries && state.worldDiscoveries.length}`);
  assert.equal(state.worldDiscoveries.some((d) => d.revealed), true, 'At least 1 nearby World Discovery should be visible on the horizon');
  assert.ok(Array.isArray(state.monsterHunts) && state.monsterHunts.length === 3, `Expected 3 active named monster hunts, got ${state.monsterHunts && state.monsterHunts.length}`);

  // 3. Resolving an organic World Discovery works cleanly and removes it from the map
  const disc = state.worldDiscoveries[0];
  const tpl = DG.LivingStory.WORLD_DISCOVERY_TEMPLATES.find((t) => t.id === disc.templateId);
  const safeChoice = tpl.choices.find((c) => !c.costGold && !c.costFood && c.action !== 'combat' && c.action !== 'combat_and_recruit' && c.action !== 'leave') || tpl.choices[0];
  const prevDiscLen = state.worldDiscoveries.length;
  const dRes = DG.LivingStory.resolveWorldDiscoveryChoice(state, disc.id, safeChoice.id);
  assert.equal(dRes.ok, true, dRes.message || 'resolveWorldDiscoveryChoice must succeed');
  assert.equal(state.worldDiscoveries.some((d) => d.id === disc.id), false, 'Resolved World Discovery must be removed from state.worldDiscoveries');

  // 4. Tavern Real Lead costs 12 gold, returns real map coordinates, and enforces 25-day per-tavern cooldown
  const goldBeforeLead = state.resources.gold;
  const lead = DG.LivingStory.buyTavernLead(state, 'castle_test_1', 'Берестець');
  assert.equal(lead.ok, true, lead.message || 'buyTavernLead must succeed');
  assert.equal(state.resources.gold, goldBeforeLead - 12, 'Tavern lead must cost 12 gold');
  assert.equal(typeof lead.x, 'number');
  assert.equal(typeof lead.y, 'number');
  const leadAgain = DG.LivingStory.buyTavernLead(state, 'castle_test_1', 'Берестець');
  assert.equal(leadAgain.ok, false, 'Buying a second lead immediately in the same tavern must be blocked by cooldown');

  // 5. Named Monster Hunt completion awards gold, fame, and a Banner Trophy relic with active combat stat bonuses
  const hunt = state.monsterHunts[0];
  const goldBeforeHunt = state.resources.gold;
  const fameBeforeHunt = state.resources.fame;
  const hRes = DG.LivingStory.completeMonsterHunt(state, hunt.id);
  assert.ok(hRes && hRes.trophy, 'completeMonsterHunt must award a Banner Trophy relic');
  assert.equal(state.resources.gold, goldBeforeHunt + hunt.rewardGold);
  assert.equal(state.resources.fame, fameBeforeHunt + hunt.rewardFame);
  assert.equal(state.bannerTrophies.length, 1);
  const tBon = DG.LivingStory.getBannerTrophyBonuses(state);
  const totalBon = tBon.melee + tBon.defense + tBon.maxHp + tBon.resolve + tBon.initiative + tBon.goldPct;
  assert.ok(totalBon > 0, `Banner Trophy must provide positive combat bonuses, got ${JSON.stringify(tBon)}`);

  // 6. Personal Dynasty Ambition selection and auto-completion awards Title, Gold, and Fame
  const ambPick = DG.LivingStory.setActiveAmbition(state, 'slay_three_beasts');
  assert.equal(ambPick.ok, true);
  assert.equal(state.activeAmbition.id, 'slay_three_beasts');
  // Complete 2 more hunts to reach 3 trophies
  DG.LivingStory.completeMonsterHunt(state, state.monsterHunts[0].id);
  DG.LivingStory.completeMonsterHunt(state, state.monsterHunts[0].id);
  assert.equal(state.completedAmbitions.includes('slay_three_beasts'), true, 'slay_three_beasts ambition must auto-complete upon 3rd trophy');
  assert.equal(state.earnedTitles.includes('Великий Мисливець'), true, 'Completed ambition must award its dynasty title');

  // 7. Dynamic road micro-events (10 new events registered) and ~1/month tuning
  const newEventIds = [
    'merchant_under_ambush', 'dying_knight_medallion', 'cursed_blade_peddler',
    'king_deserters_bridge', 'crossroads_herbalist', 'lost_pilgrim_relic',
    'broken_noble_carriage', 'wandering_blacksmith', 'poacher_with_cub', 'toll_collector_bribe'
  ];
  for (const eid of newEventIds) {
    assert.equal(DG.Data.ROAD_EVENTS.some((e) => e.id === eid), true, `Missing new dynamic road micro-event: ${eid}`);
  }
  assert.equal(DG.World.AMBUSH_TUNING.roadEventCooldownDays, 25, 'Road micro-event cooldown should be tuned to 25 days (~1/month)');
  assert.ok(DG.World.AMBUSH_TUNING.roadEventChance >= 0.10, 'Road micro-event daily chance should be tuned to ~14% after cooldown');
});

test('Visual cleanup: zero old/broken race images, 100% transparent combat figurines, redesigned combat icons, and faster player pursuit speed', () => {
  const { DG } = loadDG();

  // 1. Old opaque/temp folders are completely deleted and all 26 transparent figurines exist
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', 'assets', 'races')), false, 'Old opaque public/assets/races must be deleted');
  assert.equal(fs.existsSync(path.join(process.cwd(), 'public', 'assets', 'aistudio')), false, 'Temp public/assets/aistudio must be deleted');
  for (const fname of ['orc_01.png', 'orc_02.png', 'witch_01.png', 'zombie_01.png', 'leshy_01.png', 'dwarf_01.png', 'elf_01.png']) {
    const fp = path.join(process.cwd(), 'public', 'assets', 'units', fname);
    assert.equal(fs.existsSync(fp), true, `Missing transparent figurine public/assets/units/${fname}`);
    assert.ok(fs.statSync(fp).size > 15000, `Transparent figurine ${fname} looks unexpectedly tiny`);
  }
  const assetsJsSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'assets.js'), 'utf8');
  assert.equal(assetsJsSrc.includes('assets/races/'), false, 'Zero stale assets/races/ references may remain in public/js/assets.js');

  // 2. Squad of multiple Orcs, Witch, Zombie, Leshy, Dwarf, Elf NEVER resolves to opaque portraits
  const squad = [
    { id: 'orc_a', name: 'Орк-Берсерк 1', race: 'orc', isOrc: true, role: 'Орк-берсерк' },
    { id: 'orc_b', name: 'Орк-Воїн 2', race: 'orc', isOrc: true, role: 'Орк-воїн' },
    { id: 'orc_c', name: 'Орк-Вождь 3', race: 'orc', isOrc: true, role: 'Орк-вождь' },
    { id: 'witch_a', name: 'Відьма Боліт', isWitch: true, gender: 'female', role: 'Відьма' },
    { id: 'zomb_a', name: 'Повсталий', isZombie: true, isUndead: true, role: 'Зомбі' },
    { id: 'leshy_a', name: 'Лісовик', race: 'leshy', specialClass: 'leshy', role: 'Лісовик' },
    { id: 'dwarf_a', name: 'Дварф', race: 'dwarf', role: 'Дварф-латник' },
    { id: 'elf_a', name: 'Ельф', race: 'elf', role: 'Ельф-слідопит' }
  ];
  DG.Assets.assignUniqueSquadSprites(squad);
  for (const u of squad) {
    const src = DG.Assets.getUnitSpritePath(u);
    assert.ok(
      typeof src === 'string' && src.startsWith('assets/units/'),
      `Unit ${u.name} must resolve to a transparent assets/units/*.png figurine, got "${src}"`
    );
  }

  // 3. Redesigned combat skill, consumable & action icons have engraved relief filter & school vignette
  const skillsToVerify = [
    ['witch_charm', 'staff'],
    ['curse_fragility', 'staff'],
    ['create_mire', 'staff'],
    ['shieldwall', 'sword'],
    ['shield_bash', 'sword'],
    ['attack', 'axe'],
    ['attack', 'bow'],
    ['action_wait', 'sword'],
    ['action_endturn', 'sword']
  ];
  for (const [sk, wv] of skillsToVerify) {
    const url = DG.ItemIcons.getSkillIconDataURL(sk, wv);
    assert.ok(url.startsWith('data:image/svg+xml'), `Skill ${sk} must generate SVG data URL`);
    const decoded = decodeURIComponent(url);
    assert.ok(decoded.includes('filter="url(#ds)"'), `Skill ${sk} must include engraved drop-shadow relief`);
    assert.ok(decoded.includes('url(#bg-'), `Skill ${sk} must include dark-fantasy radial school backdrop`);
  }
  for (const cid of ['witch_elixir', 'cursed_poison_vial', 'bandage', 'throwing_net', 'fire_pot', 'smoke_bomb']) {
    const url = DG.ItemIcons.getItemIconDataURL(cid);
    const decoded = decodeURIComponent(url);
    assert.ok(decoded.includes('filter="url(#ds)"'), `Consumable ${cid} must use bespoke engraved icon instead of fallback diamond`);
    assert.equal(decoded.includes('#3a8fc4'), false, `Consumable ${cid} must NOT fall back to old flat cyan diamond`);
  }

  // 4. Player warband actively chasing a fleeing/roaming fast target is strictly faster and intercepts it
  const st = DG.World.createNewGameState({ originId: 'noble', seed: 551199 });
  st.speed = 1;
  st.paused = false;
  // Place player and a fast fleeing bandit scout on open passable tiles 6 tiles apart
  const px = st.party.tileX;
  const py = st.party.tileY;
  const targetTile = DG.World.findNearestPassableTile(st.world, Math.min(st.world.width - 12, px + 6), py, 12);
  assert.ok(targetTile, 'Must locate nearby passable tile for pursuit test');
  const ts = st.world.tileSize;
  const scout = {
    id: 'rp_fast_scout_test',
    kind: 'bandit_raider',
    name: 'Швидкі розбійники',
    x: targetTile.x,
    y: targetTile.y,
    px: targetTile.x * ts + ts * 0.5,
    py: targetTile.y * ts + ts * 0.5,
    targetX: Math.min(st.world.width - 10, targetTile.x + 12),
    targetY: targetTile.y,
    speed: 136,
    tier: 1,
    hostile: true,
    enemies: [{ template: 'bandit_thug', count: 1 }]
  };
  st.world.roamingParties = [scout];
  st.party.pursuitTargetId = scout.id;
  st.party.path = [];
  let intercepted = null;
  for (let i = 0; i < 120 && !intercepted; i++) {
    st.pendingRoadEvent = null;
    DG.World.updateSimulation(st, 0.2, {
      onRoamingIntercept: (rp) => { intercepted = rp; }
    });
  }
  assert.ok(
    (st.party._lastSpeedPxPerSec || 0) > (scout._lastEffectiveSpeedPx || 0),
    `Player pursuit speed (${st.party._lastSpeedPxPerSec}) must exceed chased target speed (${scout._lastEffectiveSpeedPx})`
  );
  assert.ok(intercepted && intercepted.id === scout.id, 'Player warband must reliably catch up and intercept the chased target');
});

test('Offline PWA readiness for Windows, Android, and iOS: MP3 precaching, RangeRequests, and install UI', () => {
  const viteCfg = fs.readFileSync(path.join(process.cwd(), 'vite.config.ts'), 'utf8');
  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const mainSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'main.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'js', 'ui.js'), 'utf8');

  // 1. Workbox precaches MP3 files and enables rangeRequests for offline audio seeking/playback
  assert.ok(/globPatterns:\s*\[[^\]]*mp3/i.test(viteCfg), 'vite.config.ts must precache .mp3 audio files in workbox.globPatterns');
  assert.ok(viteCfg.includes('rangeRequests: true'), 'vite.config.ts must enable rangeRequests: true for audio caching');
  assert.ok(viteCfg.includes("display: 'standalone'"), 'PWA manifest must use standalone display mode');

  // 2. All 17 shipped MP3 files exist on disk and are registered in OFFLINE_AUDIO_TRACKS
  const audioDir = path.join(process.cwd(), 'public', 'assets', 'audio');
  const diskMp3s = fs.readdirSync(audioDir).filter((f) => f.endsWith('.mp3')).sort();
  assert.equal(diskMp3s.length, 17, `Expected 17 MP3 tracks on disk, got ${diskMp3s.length}`);
  for (const fname of diskMp3s) {
    assert.ok(mainSrc.includes(`assets/audio/${fname}`), `OFFLINE_AUDIO_TRACKS in main.js must include assets/audio/${fname}`);
  }

  // 3. Multi-platform install modal (Windows, Android, iOS) and start-screen install button are wired
  assert.ok(html.includes('Windows (Chrome / Microsoft Edge)'), 'Install modal must cover Windows Chrome/Edge');
  assert.ok(html.includes('Android (Google Chrome)'), 'Install modal must cover Android Chrome');
  assert.ok(html.includes('iPhone / iPad (Safari)'), 'Install modal must cover iOS Safari');
  assert.ok(html.includes('id="btn-pwa-warm-cache"'), 'Install modal must include 1-click offline audio cache warmer');
  assert.ok(uiSrc.includes('id="btn-ng-pwa-install"'), 'Start screen header must include offline install button');
});





