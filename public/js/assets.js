(function (DG) {
  'use strict';

  var PATHS = {
    hero_militia: 'assets/hero_militia.png',
    hero_knight: 'assets/hero_knight.png',
    hero_archer: 'assets/hero_archer.png',
    enemy_bandit: 'assets/enemy_bandit.png',
    enemy_orc: 'assets/enemy_orc.png',
    enemy_skeleton: 'assets/enemy_skeleton.png',
    enemy_beast: 'assets/enemy_beast.png',
    prop_tree: 'assets/prop_tree.png',
    prop_rock: 'assets/prop_rock.png',
    ground_grass: 'assets/ground_grass.png',
    map_grass: 'assets/map_grass.png',
    map_forest: 'assets/map_forest.png',
    map_mountain: 'assets/map_mountain.png',
    loc_capital: 'assets/loc_capital.png',
    loc_castle: 'assets/loc_castle.png',
    loc_village: 'assets/loc_village.png',
    loc_lair: 'assets/loc_lair.png',
    pawn_player: 'assets/pawn_player.png',
    pawn_caravan: 'assets/pawn_caravan.png',
    pawn_patrol: 'assets/pawn_patrol.png',
    pawn_enemy: 'assets/pawn_enemy.png',
    item_sword: 'assets/item_sword.png',
    item_axe: 'assets/item_axe.png',
    item_bow: 'assets/item_bow.png',
    item_shield: 'assets/item_shield.png',
    item_helmet: 'assets/item_helmet.png',
    item_armor: 'assets/item_armor.png',
    skill_slash: 'assets/skill_slash.png',
    skill_shieldwall: 'assets/skill_shieldwall.png',
    skill_aimed_shot: 'assets/skill_aimed_shot.png',
    skill_heavy: 'assets/skill_heavy.png',
    perk_colossus: 'assets/perk_colossus.png',
    perk_dodge: 'assets/perk_dodge.png',
    perk_berserk: 'assets/perk_berserk.png',
    perk_leader: 'assets/perk_leader.png',
    perk_student: 'assets/perk_student.png',
    perk_shield: 'assets/perk_shield.png',
    perk_archer: 'assets/perk_archer.png',
    perk_armor: 'assets/perk_armor.png',
    perk_skull: 'assets/perk_skull.png'
  };

  // Режим «Спосіб А»: інвентар відповідає лише за статистику, шари екіпірування (LAYER_PATHS) не накладаються поверх цілісних PNG-артів
  var STATIC_EQUIPMENT_ART = true;

  var LAYER_PATHS = {
    body_base: 'assets/body_base.png',
    armor_leather: 'assets/armor_leather.png',
    armor_chainmail: 'assets/armor_chainmail.png',
    armor_plate: 'assets/armor_plate.png',
    armor_robe: 'assets/armor_robe.png',
    helm_hood: 'assets/helm_hood.png',
    helm_nasal: 'assets/helm_nasal.png',
    helm_great: 'assets/helm_great.png',
    wep_sword: 'assets/wep_sword.png',
    wep_spear: 'assets/wep_spear.png',
    wep_axe: 'assets/wep_axe.png',
    wep_hammer: 'assets/wep_hammer.png',
    wep_bow: 'assets/wep_bow.png',
    wep_crossbow: 'assets/wep_crossbow.png',
    wep_gun: 'assets/wep_gun.png',
    shield_wood: 'assets/shield_wood.png',
    shield_kite: 'assets/shield_kite.png',
    shield_tower: 'assets/shield_tower.png'
  };

  var EXTRA_PATHS = {
    enemy_vampire: 'assets/enemy_vampire.png',
    enemy_feral_vampire: 'assets/enemy_feral_vampire.png',
    enemy_thrall: 'assets/enemy_thrall.png',
    enemy_necromancer: 'assets/enemy_necromancer.png',
    enemy_werewolf: 'assets/enemy_werewolf.png',
    enemy_witch: 'assets/enemy_witch.png',
    loc_graveyard: 'assets/loc_graveyard.png',
    loc_crypt: 'assets/loc_crypt.png',
    war_hound: 'assets/units/beast_hound_01.png',
    war_mastiff: 'assets/comp_war_mastiff.png',
    war_falcon: 'assets/comp_war_falcon.png',
    war_boar: 'assets/comp_war_boar.png',
    death_hound: 'assets/comp_death_hound.png',
    vampire_bat: 'assets/comp_vampire_bat.png',
    swamp_toad: 'assets/comp_swamp_toad.png',
    silver_hound: 'assets/comp_silver_hound.png'
  };

  // Резервні слоти під майбутню авторську рисовку унікальних класів (як тільки PNG з'явиться в assets/, підхопиться автоматично)
  var CLASS_ART_SLOTS = {
    werewolf_beast: 'assets/enemy_werewolf.png',
    zombie: 'assets/enemy_zombie.png',
    vampire: 'assets/enemy_vampire.png',
    necromancer: 'assets/enemy_necromancer.png',
    witch: 'assets/enemy_witch.png',
    dhampir: 'assets/class_dhampir.png',
    cursed_knight: 'assets/class_cursed_knight.png',
    leshy: 'assets/class_leshy.png',
    plague_doctor: 'assets/class_plague_doctor.png',
    ulfhednar: 'assets/class_ulfhednar.png'
  };

  // Унікальні слоти під усі 46 предметів спорядження, зілля та талісмани
  var ITEM_ART_SLOTS = {
    rondel_dagger: 'assets/item_rondel_dagger.png',
    assassin_dagger: 'assets/item_assassin_dagger.png',
    rusty_sword: 'assets/item_rusty_sword.png',
    wood_axe: 'assets/item_wood_axe.png',
    militia_spear: 'assets/item_militia_spear.png',
    war_spear: 'assets/item_war_spear.png',
    arming_sword: 'assets/item_arming_sword.png',
    war_axe: 'assets/item_war_axe.png',
    war_mace: 'assets/item_war_mace.png',
    war_hammer: 'assets/item_war_hammer.png',
    halberd: 'assets/item_halberd.png',
    pike_lance: 'assets/item_pike_lance.png',
    greatsword: 'assets/item_greatsword.png',
    greataxe: 'assets/item_greataxe.png',
    tournament_blade: 'assets/item_tournament_blade.png',
    silver_sword: 'assets/item_silver_sword.png',
    battering_ram_head: 'assets/item_battering_ram_head.png',
    short_bow: 'assets/item_short_bow.png',
    war_bow: 'assets/item_war_bow.png',
    light_crossbow: 'assets/item_light_crossbow.png',
    heavy_crossbow: 'assets/item_heavy_crossbow.png',
    silver_crossbow: 'assets/item_silver_crossbow.png',
    handgonne: 'assets/item_handgonne.png',
    buckler: 'assets/item_buckler.png',
    kite_shield: 'assets/item_kite_shield.png',
    tower_shield: 'assets/item_tower_shield.png',
    battle_standard: 'assets/item_battle_standard.png',
    padded_cap: 'assets/item_padded_cap.png',
    iron_nasal_helm: 'assets/item_iron_nasal_helm.png',
    kettle_helm: 'assets/item_kettle_helm.png',
    barbute_helm: 'assets/item_barbute_helm.png',
    sallet_helm: 'assets/item_sallet_helm.png',
    great_helm: 'assets/item_great_helm.png',
    gambeson: 'assets/item_gambeson.png',
    padded_surcoat: 'assets/item_padded_surcoat.png',
    leather_lamellar: 'assets/item_leather_lamellar.png',
    chainmail: 'assets/item_chainmail.png',
    brigandine: 'assets/item_brigandine.png',
    scale_hauberk: 'assets/item_scale_hauberk.png',
    half_plate: 'assets/item_half_plate.png',
    full_plate: 'assets/item_full_plate.png',
    oath_shield: 'assets/item_oath_shield.png',
    lucky_charm: 'assets/item_lucky_charm.png',
    war_horn: 'assets/item_war_horn.png',
    iron_medallion: 'assets/item_iron_medallion.png',
    banner_talisman: 'assets/item_banner_talisman.png',
    throwing_net: 'assets/item_throwing_net.png',
    bandage: 'assets/item_bandage.png',
    fire_pot: 'assets/item_fire_pot.png',
    smoke_bomb: 'assets/item_smoke_bomb.png',
    witch_elixir: 'assets/item_witch_elixir.png',
    cursed_poison_vial: 'assets/item_cursed_poison_vial.png',
    alchemical_stim: 'assets/item_alchemical_stim.png',
    plague_vial: 'assets/item_plague_vial.png',
    dire_wolf_fangs: 'assets/item_dire_wolf_fangs.png',
    wolf_pelt: 'assets/item_trophy_wolf_pelt.png',
    cursed_bone: 'assets/item_trophy_cursed_bone.png',
    monster_fang: 'assets/item_trophy_orc_tusk.png',
    vampire_ichor: 'assets/item_trophy_vampire_ichor.png',
    dwarven_ingot: 'assets/item_trophy_dwarven_ingot.png',
    war_hound: 'assets/units/beast_hound_01.png',
    war_mastiff: 'assets/item_war_mastiff.png',
    war_falcon: 'assets/item_war_falcon.png',
    war_boar: 'assets/item_war_boar.png',
    death_hound: 'assets/item_death_hound.png',
    vampire_bat: 'assets/item_vampire_bat.png',
    swamp_toad: 'assets/item_swamp_toad.png',
    silver_hound: 'assets/item_silver_hound.png',
    // Вбудовані живописні регіональні предмети (18 унікальних PNG)
    estoc: 'assets/items/item_estoc.png',
    dane_axe: 'assets/items/item_dane_axe.png',
    runic_warhammer: 'assets/items/item_runic_warhammer.png',
    spiked_flail: 'assets/items/item_spiked_flail.png',
    southern_sabre: 'assets/items/item_southern_sabre.png',
    steel_halberd: 'assets/items/item_steel_halberd.png',
    elven_longbow: 'assets/items/item_elven_longbow.png',
    siege_arbalest: 'assets/items/item_siege_arbalest.png',
    executioner_blade: 'assets/items/item_executioner_blade.png',
    dwarven_runic_plate: 'assets/items/item_dwarven_runic_plate.png',
    elven_leaf_mail: 'assets/items/item_elven_leaf_mail.png',
    southern_brigandine: 'assets/items/item_southern_brigandine.png',
    northern_wolf_scale: 'assets/items/item_northern_wolf_scale.png',
    gothic_sallet: 'assets/items/item_gothic_sallet.png',
    winged_barbute: 'assets/items/item_winged_barbute.png',
    plague_mask_helm: 'assets/items/item_plague_mask_helm.png',
    siege_pavise: 'assets/items/item_siege_pavise.png',
    runic_heater_shield: 'assets/items/item_runic_heater_shield.png'
  };

  // Резервні живописні іконки для базових класів предметів (якщо локальний пак не підключено)
  var BUILTIN_ITEM_ART_FALLBACK = {
    arming_sword: 'assets/items/item_estoc.png',
    silver_sword: 'assets/items/item_estoc.png',
    tournament_blade: 'assets/items/item_southern_sabre.png',
    war_axe: 'assets/items/item_dane_axe.png',
    greataxe: 'assets/items/item_dane_axe.png',
    war_hammer: 'assets/items/item_runic_warhammer.png',
    war_mace: 'assets/items/item_spiked_flail.png',
    halberd: 'assets/items/item_steel_halberd.png',
    war_bow: 'assets/items/item_elven_longbow.png',
    short_bow: 'assets/items/item_elven_longbow.png',
    heavy_crossbow: 'assets/items/item_siege_arbalest.png',
    silver_crossbow: 'assets/items/item_siege_arbalest.png',
    greatsword: 'assets/items/item_executioner_blade.png',
    full_plate: 'assets/items/item_dwarven_runic_plate.png',
    half_plate: 'assets/items/item_dwarven_runic_plate.png',
    brigandine: 'assets/items/item_southern_brigandine.png',
    scale_hauberk: 'assets/items/item_northern_wolf_scale.png',
    leather_lamellar: 'assets/items/item_elven_leaf_mail.png',
    sallet_helm: 'assets/items/item_gothic_sallet.png',
    barbute_helm: 'assets/items/item_winged_barbute.png',
    great_helm: 'assets/items/item_gothic_sallet.png',
    tower_shield: 'assets/items/item_siege_pavise.png',
    kite_shield: 'assets/items/item_runic_heater_shield.png'
  };

  // Унікальні слоти під усі 91 перк (28 базових + 63 унікальні класові)
  var PERK_ART_SLOTS = {
    colossus: 'assets/perk_colossus.png',
    fast_hands: 'assets/perk_fast_hands.png',
    student: 'assets/perk_student.png',
    pathfinder: 'assets/perk_pathfinder.png',
    nine_lives: 'assets/perk_nine_lives.png',
    dodge: 'assets/perk_dodge.png',
    fortified_mind: 'assets/perk_fortified_mind.png',
    resilient_body: 'assets/perk_resilient_body.png',
    gifted: 'assets/perk_gifted.png',
    shield_expert: 'assets/perk_shield_expert.png',
    brawny: 'assets/perk_brawny.png',
    recover: 'assets/perk_recover.png',
    anticipation: 'assets/perk_anticipation.png',
    sharpshooter: 'assets/perk_sharpshooter.png',
    backstabber: 'assets/perk_backstabber.png',
    steel_brow: 'assets/perk_steel_brow.png',
    rotation: 'assets/perk_rotation.png',
    underdog: 'assets/perk_underdog.png',
    weapon_mastery: 'assets/perk_weapon_mastery.png',
    lone_wolf: 'assets/perk_lone_wolf.png',
    footwork: 'assets/perk_footwork.png',
    nimble: 'assets/perk_nimble.png',
    battle_forged: 'assets/perk_battle_forged.png',
    berserk: 'assets/perk_berserk.png',
    fearsome: 'assets/perk_fearsome.png',
    killing_frenzy: 'assets/perk_killing_frenzy.png',
    dynasty_leader: 'assets/perk_dynasty_leader.png',
    indomitable: 'assets/perk_indomitable.png',
    necro_flesh_craft: 'assets/perk_necro_flesh_craft.png',
    necro_bone_armor: 'assets/perk_necro_bone_armor.png',
    necro_dark_horde: 'assets/perk_necro_dark_horde.png',
    necro_grave_chill: 'assets/perk_necro_grave_chill.png',
    necro_soul_harvest: 'assets/perk_necro_soul_harvest.png',
    necro_corpse_explosion: 'assets/perk_necro_corpse_explosion.png',
    necro_phylactery: 'assets/perk_necro_phylactery.png',
    vamp_blood_lord: 'assets/perk_vamp_blood_lord.png',
    vamp_crimson_thirst: 'assets/perk_vamp_crimson_thirst.png',
    vamp_night_wings: 'assets/perk_vamp_night_wings.png',
    vamp_predator_reflex: 'assets/perk_vamp_predator_reflex.png',
    vamp_mesmerize: 'assets/perk_vamp_mesmerize.png',
    vamp_noble_blood: 'assets/perk_vamp_noble_blood.png',
    vamp_daywalker: 'assets/perk_vamp_daywalker.png',
    wolf_thick_hide: 'assets/perk_wolf_thick_hide.png',
    wolf_feral_agility: 'assets/perk_wolf_feral_agility.png',
    wolf_blood_frenzy: 'assets/perk_wolf_blood_frenzy.png',
    wolf_savage_leap: 'assets/perk_wolf_savage_leap.png',
    wolf_rending_claws: 'assets/perk_wolf_rending_claws.png',
    wolf_moon_vitality: 'assets/perk_wolf_moon_vitality.png',
    wolf_pack_alpha: 'assets/perk_wolf_pack_alpha.png',
    witch_hex_master: 'assets/perk_witch_hex_master.png',
    witch_mire_veil: 'assets/perk_witch_mire_veil.png',
    witch_bog_heart: 'assets/perk_witch_bog_heart.png',
    witch_cursed_fetish: 'assets/perk_witch_cursed_fetish.png',
    witch_puppet_master: 'assets/perk_witch_puppet_master.png',
    witch_rot_touch: 'assets/perk_witch_rot_touch.png',
    witch_blood_brew: 'assets/perk_witch_blood_brew.png',
    dhampir_silver_oath: 'assets/perk_dhampir_silver_oath.png',
    dhampir_quick_bolt: 'assets/perk_dhampir_quick_bolt.png',
    dhampir_witch_hunter: 'assets/perk_dhampir_witch_hunter.png',
    dhampir_inquisitor_eye: 'assets/perk_dhampir_inquisitor_eye.png',
    dhampir_iron_grip: 'assets/perk_dhampir_iron_grip.png',
    dhampir_stake_finisher: 'assets/perk_dhampir_stake_finisher.png',
    dhampir_cold_blood: 'assets/perk_dhampir_cold_blood.png',
    ck_living_plate: 'assets/perk_ck_living_plate.png',
    ck_heavy_stride: 'assets/perk_ck_heavy_stride.png',
    ck_terror_presence: 'assets/perk_ck_terror_presence.png',
    ck_blood_iron: 'assets/perk_ck_blood_iron.png',
    ck_undying_wrath: 'assets/perk_ck_undying_wrath.png',
    ck_dark_bastion: 'assets/perk_ck_dark_bastion.png',
    ck_hellfire_blade: 'assets/perk_ck_hellfire_blade.png',
    leshy_ironbark: 'assets/perk_leshy_ironbark.png',
    leshy_moss_skin: 'assets/perk_leshy_moss_skin.png',
    leshy_deep_roots: 'assets/perk_leshy_deep_roots.png',
    leshy_thorn_bark: 'assets/perk_leshy_thorn_bark.png',
    leshy_forest_ghost: 'assets/perk_leshy_forest_ghost.png',
    leshy_strangler: 'assets/perk_leshy_strangler.png',
    leshy_nature_mend: 'assets/perk_leshy_nature_mend.png',
    pd_pure_serum: 'assets/perk_pd_pure_serum.png',
    pd_masked_resilience: 'assets/perk_pd_masked_resilience.png',
    pd_virulent_cloud: 'assets/perk_pd_virulent_cloud.png',
    pd_potent_toxin: 'assets/perk_pd_potent_toxin.png',
    pd_master_surgeon: 'assets/perk_pd_master_surgeon.png',
    pd_adrenaline_rush: 'assets/perk_pd_adrenaline_rush.png',
    pd_alchemical_belt: 'assets/perk_pd_alchemical_belt.png',
    ulf_wolf_skin: 'assets/perk_ulf_wolf_skin.png',
    ulf_wild_rush: 'assets/perk_ulf_wild_rush.png',
    ulf_blood_rage: 'assets/perk_ulf_blood_rage.png',
    ulf_pain_fuel: 'assets/perk_ulf_pain_fuel.png',
    ulf_howl_north: 'assets/perk_ulf_howl_north.png',
    ulf_beast_heart: 'assets/perk_ulf_beast_heart.png',
    ulf_unbreakable: 'assets/perk_ulf_unbreakable.png'
  };

  // Унікальні слоти під усі 34 бойові скіли
  var SKILL_ART_SLOTS = {
    claw_swipe: 'assets/skill_claw_swipe.png',
    throat_bite: 'assets/skill_throat_bite.png',
    predator_leap: 'assets/skill_predator_leap.png',
    attack: 'assets/skill_attack.png',
    spearwall: 'assets/skill_spearwall.png',
    round_swing: 'assets/skill_round_swing.png',
    puncture_stab: 'assets/skill_puncture_stab.png',
    crush_stun: 'assets/skill_crush_stun.png',
    heavy_strike: 'assets/skill_heavy_strike.png',
    aimed_shot: 'assets/skill_aimed_shot.png',
    reload: 'assets/skill_reload.png',
    raise_corpse: 'assets/skill_raise_corpse.png',
    dark_transfusion: 'assets/skill_dark_transfusion.png',
    soul_drain: 'assets/skill_soul_drain.png',
    vampire_bite: 'assets/skill_vampire_bite.png',
    bat_swarm: 'assets/skill_bat_swarm.png',
    hypnotic_gaze: 'assets/skill_hypnotic_gaze.png',
    beast_fury: 'assets/skill_beast_fury.png',
    witch_charm: 'assets/skill_witch_charm.png',
    curse_fragility: 'assets/skill_curse_fragility.png',
    create_mire: 'assets/skill_create_mire.png',
    consecrated_strike: 'assets/skill_consecrated_strike.png',
    iron_chain: 'assets/skill_iron_chain.png',
    silver_bolt_snap: 'assets/skill_silver_bolt_snap.png',
    hellfire_cleave: 'assets/skill_hellfire_cleave.png',
    dread_aura: 'assets/skill_dread_aura.png',
    root_snare: 'assets/skill_root_snare.png',
    bark_shield: 'assets/skill_bark_shield.png',
    thorn_volley: 'assets/skill_thorn_volley.png',
    rage_injection: 'assets/skill_rage_injection.png',
    plague_bomb: 'assets/skill_plague_bomb.png',
    field_surgery: 'assets/skill_field_surgery.png',
    war_cry: 'assets/skill_war_cry.png',
    wolf_frenzy_charge: 'assets/skill_wolf_frenzy_charge.png',
    rally_banner: 'assets/skill_rally_banner.png',
    shieldwall: 'assets/skill_shieldwall.png',
    shield_bash: 'assets/skill_shield_bash.png',
    footwork: 'assets/skill_footwork.png',
    footwork_step: 'assets/skill_footwork.png',
    recover: 'assets/skill_recover.png',
    rotation_swap: 'assets/skill_rotation_swap.png'
  };

  // Унікальні слоти під 11 баз походжень
  var BASE_ART_SLOTS = {
    castle: 'assets/base_castle.png',
    mercenary_camp: 'assets/base_mercenary_camp.png',
    necropolis: 'assets/base_necropolis.png',
    crimson_manor: 'assets/base_crimson_manor.png',
    wolf_sanctuary: 'assets/base_wolf_sanctuary.png',
    swamp_hut: 'assets/base_swamp_hut.png',
    dawn_bastion: 'assets/base_dawn_bastion.png',
    black_citadel: 'assets/base_black_citadel.png',
    sacred_grove: 'assets/base_sacred_grove.png',
    plague_tower: 'assets/base_plague_tower.png',
    longhouse: 'assets/base_longhouse.png'
  };

  // Унікальні слоти під босів і спец-ворогів
  var ENEMY_ART_SLOTS = {
    boss_orc_titan: 'assets/boss_orc_titan.png',
    boss_archlich: 'assets/boss_archlich.png',
    boss_cursed_king: 'assets/boss_cursed_king.png',
    boss_blood_patriarch: 'assets/boss_blood_patriarch.png',
    enemy_inquisitor: 'assets/enemy_inquisitor.png',
    enemy_battering_ram: 'assets/enemy_battering_ram.png',
    enemy_zombie: 'assets/enemy_zombie.png'
  };

  // 72 унікальні варіанти бійців та монстрів (анти-клон пул)
  var UNIT_VARIANT_PATHS = {
    vamp_01: 'assets/units/vamp_01.png', vamp_02: 'assets/units/vamp_02.png', vamp_03: 'assets/units/vamp_03.png',
    vamp_04: 'assets/units/vamp_04.png', vamp_05: 'assets/units/vamp_05.png', vamp_06: 'assets/units/vamp_06.png',
    vamp_07: 'assets/units/vamp_07.png', vamp_08: 'assets/units/vamp_08.png', vamp_09: 'assets/units/vamp_09.png',
    wolf_01: 'assets/units/wolf_01.png', wolf_02: 'assets/units/wolf_02.png', wolf_03: 'assets/units/wolf_03.png',
    wolf_04: 'assets/units/wolf_04.png', wolf_05: 'assets/units/wolf_05.png', wolf_06: 'assets/units/wolf_06.png',
    wolf_07: 'assets/units/wolf_07.png', wolf_08: 'assets/units/wolf_08.png', wolf_09: 'assets/units/wolf_09.png',
    necro_01: 'assets/units/necro_01.png', necro_02: 'assets/units/necro_02.png',
    witch_01: 'assets/units/witch_01.png', witch_02: 'assets/units/witch_02.png',
    skel_01: 'assets/units/skel_01.png', skel_02: 'assets/units/skel_02.png',
    zombie_01: 'assets/units/zombie_01.png', zombie_02: 'assets/units/zombie_02.png',
    thrall_01: 'assets/units/thrall_01.png',
    dwarf_01: 'assets/units/dwarf_01.png', dwarf_02: 'assets/units/dwarf_02.png', dwarf_03: 'assets/units/dwarf_03.png',
    dwarf_04: 'assets/units/dwarf_04.png', dwarf_05: 'assets/units/dwarf_05.png',
    elf_01: 'assets/units/elf_01.png', elf_02: 'assets/units/elf_02.png', elf_03: 'assets/units/elf_03.png', elf_04: 'assets/units/elf_04.png',
    orc_01: 'assets/units/orc_01.png', orc_02: 'assets/units/orc_02.png', orc_03: 'assets/units/orc_03.png',
    orc_04: 'assets/units/orc_04.png', orc_05: 'assets/units/orc_05.png', orc_06: 'assets/units/orc_06.png',
    goblin_01: 'assets/units/goblin_01.png', goblin_02: 'assets/units/goblin_02.png', goblin_03: 'assets/units/goblin_03.png',
    dhampir_01: 'assets/units/dhampir_01.png', dhampir_02: 'assets/units/dhampir_02.png',
    inquisitor_01: 'assets/units/inquisitor_01.png', ck_01: 'assets/units/ck_01.png',
    leshy_01: 'assets/units/leshy_01.png', leshy_02: 'assets/units/leshy_02.png',
    plague_01: 'assets/units/plague_01.png', ulf_01: 'assets/units/ulf_01.png', ulf_02: 'assets/units/ulf_02.png',
    knight_01: 'assets/units/knight_01.png', knight_02: 'assets/units/knight_02.png', militia_01: 'assets/units/militia_01.png',
    archer_01: 'assets/units/archer_01.png', crossbow_01: 'assets/units/crossbow_01.png', gladiator_01: 'assets/units/gladiator_01.png',
    bandit_01: 'assets/units/bandit_01.png', bandit_02: 'assets/units/bandit_02.png', huskarl_01: 'assets/units/huskarl_01.png',
    beast_wolf_01: 'assets/units/beast_wolf_01.png', beast_wolf_02: 'assets/units/beast_wolf_02.png',
    beast_hound_01: 'assets/units/beast_hound_01.png',
    beast_ghoul_01: 'assets/units/beast_ghoul_01.png', beast_ghoul_02: 'assets/units/beast_ghoul_02.png',
    beast_bog_01: 'assets/units/beast_bog_01.png',
    beast_troll_01: 'assets/units/beast_troll_01.png', beast_troll_02: 'assets/units/beast_troll_02.png',
    beast_wraith_01: 'assets/units/beast_wraith_01.png',
    merc_sergeant: 'assets/units/merc_sergeant.png',
    merc_halberdier: 'assets/units/merc_halberdier.png',
    merc_captain: 'assets/units/merc_captain.png',
    merc_scout: 'assets/units/merc_scout.png',
    merc_axeman: 'assets/units/merc_axeman.png',
    merc_duelist: 'assets/units/merc_duelist.png',
    merc_hammer_knight: 'assets/units/merc_hammer_knight.png',
    merc_crossbow: 'assets/units/merc_crossbow.png',
    merc_banner: 'assets/units/merc_banner.png',
    fem_knight_01: 'assets/units/fem_knight_01.png',
    fem_noble_01: 'assets/units/fem_noble_01.png',
    fem_duelist_01: 'assets/units/fem_duelist_01.png',
    fem_archer_01: 'assets/units/fem_archer_01.png',
    fem_valkyrie_01: 'assets/units/fem_valkyrie_01.png',
    fem_shieldmaiden_01: 'assets/units/fem_shieldmaiden_01.png',
    fem_scout_01: 'assets/units/fem_scout_01.png',
    fem_vampire_01: 'assets/units/fem_vampire_01.png',
    vamp_fledgling_01: 'assets/units/vamp_fledgling_01.png',
    thrall_cultist_01: 'assets/units/thrall_cultist_01.png',
    wolf_alpha_01: 'assets/units/wolf_alpha_01.png',
    race_dwarf_warrior: 'assets/units/dwarf_01.png',
    race_elf_ranger: 'assets/units/elf_01.png',
    race_orc_berserker: 'assets/units/orc_01.png',
    race_leshy_spirit: 'assets/units/leshy_01.png'
  };

  // Глобальна карта: біоми, рельєф, фракційні міста, POI, фішки армій
  var WORLD_EXTRA_PATHS = {
    map_swamp: 'assets/map_swamp.png',
    map_highland: 'assets/map_highland.png',
    map_parchment: 'assets/map_parchment.png',
    map_forest_pine: 'assets/map_forest_pine.png',
    map_forest_pine_v2: 'assets/map_forest_pine_v2.png',
    map_forest_oak: 'assets/map_forest_oak.png',
    map_forest_oak_v2: 'assets/map_forest_oak_v2.png',
    map_forest_cursed: 'assets/map_forest_cursed.png',
    map_mountain_granite: 'assets/map_mountain_granite.png',
    map_mountain_granite_v2: 'assets/map_mountain_granite_v2.png',
    map_mountain_snow: 'assets/map_mountain_snow.png',
    map_mountain_snow_v2: 'assets/map_mountain_snow_v2.png',
    map_mountain_cursed: 'assets/map_mountain_cursed.png',
    map_hills: 'assets/map_hills.png',
    map_hills_v2: 'assets/map_hills_v2.png',
    map_bridge: 'assets/map_bridge.png',
    map_signpost: 'assets/map_signpost.png',
    loc_dwarf_citadel: 'assets/loc_dwarf_citadel.png',
    loc_elven_sanctuary: 'assets/loc_elven_sanctuary.png',
    loc_orc_stronghold: 'assets/loc_orc_stronghold.png',
    loc_cursed_haven: 'assets/loc_cursed_haven.png',
    loc_inn: 'assets/loc_inn.png',
    loc_inn_v2: 'assets/loc_inn_v2.png',
    loc_ruins: 'assets/loc_ruins.png',
    loc_ruins_v2: 'assets/loc_ruins_v2.png',
    loc_camp: 'assets/loc_camp.png',
    loc_camp_v2: 'assets/loc_camp_v2.png',
    loc_bandit_camp: 'assets/loc_bandit_camp.png',
    loc_bandit_camp_v2: 'assets/loc_bandit_camp_v2.png',
    loc_orc_camp: 'assets/loc_orc_camp.png',
    loc_orc_camp_v2: 'assets/loc_orc_camp_v2.png',
    loc_wolf_shrine: 'assets/loc_wolf_shrine.png',
    loc_wolf_shrine_v2: 'assets/loc_wolf_shrine_v2.png',
    loc_black_mire: 'assets/loc_black_mire.png',
    loc_black_mire_v2: 'assets/loc_black_mire_v2.png',
    loc_legendary_lair: 'assets/loc_legendary_lair.png',
    loc_legendary_lair_v2: 'assets/loc_legendary_lair_v2.png',
    loc_outpost: 'assets/loc_outpost.png',
    loc_outpost_v2: 'assets/loc_outpost_v2.png',
    pawn_inquisitor: 'assets/pawn_inquisitor.png',
    pawn_bandit: 'assets/pawn_bandit.png',
    pawn_orc: 'assets/pawn_orc.png',
    pawn_werewolves: 'assets/pawn_werewolves.png',
    pawn_wolves: 'assets/pawn_wolves.png',
    pawn_undead: 'assets/pawn_undead.png',
    pawn_undead_v2: 'assets/pawn_undead_v2.png',
    pawn_bounty: 'assets/pawn_bounty.png'
  };

  // Живописні портрети CK3 (100+ унікальних осіб для знаті, поколінь, Ради, походжень і фракцій)
  var PORTRAIT_PATHS = {
    m_base_01: 'assets/portraits/m_base_01.png', m_base_02: 'assets/portraits/m_base_02.png',
    m_base_04: 'assets/portraits/m_base_04.png', m_base_05: 'assets/portraits/m_base_05.png',
    m_base_07: 'assets/portraits/m_base_07.png', m_base_08: 'assets/portraits/m_base_08.png',
    m_base_09: 'assets/portraits/m_base_09.png', m_base_10: 'assets/portraits/m_base_10.png',
    m_base_11: 'assets/portraits/m_base_11.png', m_base_12: 'assets/portraits/m_base_12.png',
    m_base_13: 'assets/portraits/m_base_13.png', m_base_14: 'assets/portraits/m_base_14.png',
    m_base_15: 'assets/portraits/m_base_15.png', m_base_16: 'assets/portraits/m_base_16.png',
    m_base_17: 'assets/portraits/m_base_17.png', m_base_18: 'assets/portraits/m_base_18.png',
    m_s_01: 'assets/portraits/m_s_01.png',
    m_n_cruel: 'assets/portraits/m_n_cruel.png', m_n_just: 'assets/portraits/m_n_just.png',
    m_n_greedy: 'assets/portraits/m_n_greedy.png', m_n_zealous: 'assets/portraits/m_n_zealous.png',
    m_n_paranoid: 'assets/portraits/m_n_paranoid.png', m_n_giant: 'assets/portraits/m_n_giant.png',
    m_n_scholar: 'assets/portraits/m_n_scholar.png', m_n_sickly: 'assets/portraits/m_n_sickly.png',
    m_n_charismatic: 'assets/portraits/m_n_charismatic.png',
    m_s_emperor: 'assets/portraits/m_s_emperor.png', m_s_viper: 'assets/portraits/m_s_viper.png',
    m_s_merchant: 'assets/portraits/m_s_merchant.png', m_s_general: 'assets/portraits/m_s_general.png',
    m_s_arrogant: 'assets/portraits/m_s_arrogant.png', m_s_stoic: 'assets/portraits/m_s_stoic.png',
    m_s_hedonist: 'assets/portraits/m_s_hedonist.png', m_s_chivalrous: 'assets/portraits/m_s_chivalrous.png',
    m_s_exile: 'assets/portraits/m_s_exile.png',
    f_base_01: 'assets/portraits/f_base_01.png', f_base_02: 'assets/portraits/f_base_02.png',
    f_base_03: 'assets/portraits/f_base_03.png', f_base_05: 'assets/portraits/f_base_05.png',
    f_base_07: 'assets/portraits/f_base_07.png', f_base_08: 'assets/portraits/f_base_08.png',
    f_base_09: 'assets/portraits/f_base_09.png', f_base_10: 'assets/portraits/f_base_10.png',
    f_s_01: 'assets/portraits/f_s_01.png', f_s_02: 'assets/portraits/f_s_02.png',
    f_p_cruel: 'assets/portraits/f_p_cruel.png', f_p_pious: 'assets/portraits/f_p_pious.png',
    f_p_scholar: 'assets/portraits/f_p_scholar.png', f_s_empress: 'assets/portraits/f_s_empress.png',
    f_p_valkyrie: 'assets/portraits/f_p_valkyrie.png', f_p_ambitious: 'assets/portraits/f_p_ambitious.png',
    f_p_mystic: 'assets/portraits/f_p_mystic.png', f_p_sickly: 'assets/portraits/f_p_sickly.png',
    f_p_charismatic: 'assets/portraits/f_p_charismatic.png',
    elder_m_king_north: 'assets/portraits/elder_m_king_north.png',
    elder_f_queen: 'assets/portraits/elder_f_queen.png',
    elder_m_01: 'assets/portraits/elder_m_01.png', elder_m_02: 'assets/portraits/elder_m_02.png',
    elder_m_03: 'assets/portraits/elder_m_03.png', elder_m_04: 'assets/portraits/elder_m_04.png',
    elder_m_05: 'assets/portraits/elder_m_05.png',
    elder_f_01: 'assets/portraits/elder_f_01.png', elder_f_02: 'assets/portraits/elder_f_02.png',
    elder_f_03: 'assets/portraits/elder_f_03.png', elder_f_04: 'assets/portraits/elder_f_04.png',
    child_m_toddler: 'assets/portraits/child_m_toddler.png', child_f_toddler: 'assets/portraits/child_f_toddler.png',
    child_dark_toddler: 'assets/portraits/child_dark_toddler.png',
    child_m_01: 'assets/portraits/child_m_01.png', child_f_01: 'assets/portraits/child_f_01.png',
    child_m_02: 'assets/portraits/child_m_02.png',
    teen_m_01: 'assets/portraits/teen_m_01.png', teen_m_02: 'assets/portraits/teen_m_02.png',
    teen_m_03: 'assets/portraits/teen_m_03.png', teen_m_04: 'assets/portraits/teen_m_04.png',
    teen_m_south: 'assets/portraits/teen_m_south.png', teen_m_brooding: 'assets/portraits/teen_m_brooding.png',
    teen_f_01: 'assets/portraits/teen_f_01.png', teen_f_02: 'assets/portraits/teen_f_02.png',
    teen_f_03: 'assets/portraits/teen_f_03.png',
    c_maester: 'assets/portraits/c_maester.png', c_maester_2: 'assets/portraits/c_maester_2.png',
    c_steward: 'assets/portraits/c_steward.png', c_steward_2: 'assets/portraits/c_steward_2.png',
    c_spymaster: 'assets/portraits/c_spymaster.png', c_spymaster_2: 'assets/portraits/c_spymaster_2.png',
    c_chancellor: 'assets/portraits/c_chancellor.png', c_chancellor_2: 'assets/portraits/c_chancellor_2.png',
    c_marshal: 'assets/portraits/c_marshal.png', c_marshal_2: 'assets/portraits/c_marshal_2.png',
    c_monk: 'assets/portraits/c_monk.png', c_monk_2: 'assets/portraits/c_monk_2.png',
    orig_cursed_knight: 'assets/portraits/orig_cursed_knight.png', orig_cursed_knight_2: 'assets/portraits/orig_cursed_knight_2.png',
    orig_vampire: 'assets/portraits/orig_vampire.png', orig_vampire_2: 'assets/portraits/orig_vampire_2.png',
    orig_necromancer: 'assets/portraits/orig_necromancer.png', orig_necromancer_lich: 'assets/portraits/orig_necromancer_lich.png',
    orig_werewolf: 'assets/portraits/orig_werewolf.png', orig_werewolf_beast: 'assets/portraits/orig_werewolf_beast.png',
    orig_witch_elder: 'assets/portraits/orig_witch_elder.png', orig_witch_young: 'assets/portraits/orig_witch_young.png',
    orig_dhampir: 'assets/portraits/orig_dhampir.png', orig_dhampir_2: 'assets/portraits/orig_dhampir_2.png',
    orig_leshy: 'assets/portraits/orig_leshy.png', orig_leshy_2: 'assets/portraits/orig_leshy_2.png',
    orig_plague_doctor: 'assets/portraits/orig_plague_doctor.png', orig_plague_doctor_2: 'assets/portraits/orig_plague_doctor_2.png',
    orig_ulfhednar: 'assets/portraits/orig_ulfhednar.png', orig_ulfhednar_2: 'assets/portraits/orig_ulfhednar_2.png',
    npc_dwarf_king: 'assets/portraits/npc_dwarf_king.png', npc_dwarf_smith: 'assets/portraits/npc_dwarf_smith.png',
    npc_elf_lord: 'assets/portraits/npc_elf_lord.png', npc_elf_lady: 'assets/portraits/npc_elf_lady.png',
    npc_orc_warchief: 'assets/portraits/npc_orc_warchief.png', npc_cursed_regent: 'assets/portraits/npc_cursed_regent.png',
    npc_innkeeper: 'assets/portraits/npc_innkeeper.png', npc_smuggler: 'assets/portraits/npc_smuggler.png',
    npc_herald: 'assets/portraits/npc_herald.png',
    race_dwarf_warrior: 'assets/units/dwarf_01.png',
    race_elf_ranger: 'assets/units/elf_01.png',
    race_orc_berserker: 'assets/units/orc_01.png',
    race_leshy_spirit: 'assets/units/leshy_01.png'
  };

  var EVENT_BANNER_PATHS = {
    camp_1: 'assets/events/event_camp.png',
    camp_2: 'assets/events/event_camp_2.png',
    road_1: 'assets/events/event_road.png',
    road_2: 'assets/events/event_road_2.png',
    castle_1: 'assets/events/event_castle.png',
    castle_2: 'assets/events/event_castle_2.png',
    battle_1: 'assets/events/event_battle.png',
    battle_2: 'assets/events/event_battle_2.png'
  };

  var HERALDRY_PATHS = {
    raven: 'assets/heraldry/herald_raven.png',
    crown: 'assets/heraldry/herald_crown.png',
    griffin: 'assets/heraldry/herald_griffin.png',
    wolf: 'assets/heraldry/herald_wolf.png',
    direwolf: 'assets/heraldry/herald_direwolf.png',
    bull: 'assets/heraldry/herald_bull.png',
    bear: 'assets/heraldry/herald_bear.png',
    stag: 'assets/heraldry/herald_stag.png',
    lion: 'assets/heraldry/herald_lion.png',
    dragon: 'assets/heraldry/herald_dragon.png',
    dragon_2: 'assets/heraldry/herald_dragon_2.png',
    daggers: 'assets/heraldry/herald_daggers.png',
    sword: 'assets/heraldry/herald_sword.png',
    tower: 'assets/heraldry/herald_tower.png',
    skull: 'assets/heraldry/herald_skull.png',
    chalice: 'assets/heraldry/herald_chalice.png',
    chalice_2: 'assets/heraldry/herald_chalice_2.png',
    eagle: 'assets/heraldry/herald_eagle.png',
    sun: 'assets/heraldry/herald_sun.png',
    crescent: 'assets/heraldry/herald_crescent.png',
    oak: 'assets/heraldry/herald_oak.png',
    axe: 'assets/heraldry/herald_axe.png',
    raven_2: 'assets/heraldry/herald_raven_2.png',
    axe_2: 'assets/heraldry/herald_axe_2.png'
  };

  var UI_ICON_PATHS = {
    bld_smithy: 'assets/ui/bld_smithy.png',
    bld_training: 'assets/ui/bld_training.png',
    bld_maester: 'assets/ui/bld_maester.png',
    bld_crypt: 'assets/ui/bld_crypt.png',
    inj_missing_eye: 'assets/ui/inj_missing_eye.png',
    inj_broken_nose: 'assets/ui/inj_broken_nose.png',
    inj_maimed_hand: 'assets/ui/inj_maimed_hand.png',
    inj_crushed_knee: 'assets/ui/inj_crushed_knee.png',
    inj_pierced_lung: 'assets/ui/inj_pierced_lung.png',
    inj_traumatized: 'assets/ui/inj_traumatized.png',
    status_morale_high: 'assets/ui/status_morale_high.png',
    status_morale_flee: 'assets/ui/status_morale_flee.png',
    status_shield: 'assets/ui/status_shield.png',
    status_morale_waver: 'assets/ui/status_morale_waver.png',
    status_bleed: 'assets/ui/status_bleed.png',
    status_poison: 'assets/ui/status_poison.png',
    status_stun: 'assets/ui/status_stun.png',
    status_net: 'assets/ui/status_net.png',
    ui_scroll: 'assets/ui/ui_scroll.png',
    ui_chest: 'assets/ui/ui_chest.png',
    ui_dispatch: 'assets/ui/ui_dispatch.png',
    ui_pouch: 'assets/ui/ui_pouch.png',
    ui_wagon: 'assets/ui/ui_wagon.png',
    ui_camp_tent: 'assets/ui/ui_camp_tent.png',
    ui_crown: 'assets/ui/ui_crown.png',
    ui_astrolabe: 'assets/ui/ui_astrolabe.png',
    ui_roster_emblem: 'assets/ui/ui_roster_emblem.png',
    ui_talent_star: 'assets/ui/ui_talent_star.png',
    inj_deep_scar: 'assets/ui/inj_deep_scar.png',
    trait_strong: 'assets/ui/trait_strong.png',
    trait_genius: 'assets/ui/trait_genius.png',
    trait_resilient: 'assets/ui/trait_resilient.png',
    trait_cunning: 'assets/ui/trait_cunning.png',
    trait_noble: 'assets/ui/trait_noble.png',
    trait_eloquent: 'assets/ui/trait_eloquent.png',
    trait_brave: 'assets/ui/trait_brave.png',
    trait_scarred: 'assets/ui/trait_scarred.png',
    trait_veteran: 'assets/ui/trait_veteran.png',
    trait_cruel: 'assets/ui/trait_cruel.png',
    trait_giant: 'assets/ui/trait_giant.png',
    trait_greedy: 'assets/ui/trait_greedy.png',
    trait_sickly: 'assets/ui/trait_sickly.png',
    trait_frail: 'assets/ui/trait_frail.png',
    sheet_trade: 'assets/ui/sheet_trade.png',
    sheet_council: 'assets/ui/sheet_council.png',
    sheet_ui: 'assets/ui/sheet_ui.png'
  };

  var BATTLE_BIOME_PATHS = {
    ground_north: 'assets/battle/ground_north.png',
    ground_swamp: 'assets/battle/ground_swamp.png',
    ground_south: 'assets/battle/ground_south.png',
    obs_barricade: 'assets/battle/obs_barricade.png',
    obs_ruin_wall: 'assets/battle/obs_ruin_wall.png',
    obs_fallen_log: 'assets/battle/obs_fallen_log.png',
    obs_bog: 'assets/battle/obs_bog.png',
    obs_gravestones: 'assets/battle/obs_gravestones.png',
    obs_brambles: 'assets/battle/obs_brambles.png'
  };

  var LAYER_LAYOUT = {
    body: { x: 0.14, y: 0.08, w: 0.72, h: 0.90 },
    armor: { x: 0.14, y: 0.36, w: 0.72, h: 0.62 },
    helmet: { x: 0.30, y: 0.03, w: 0.40, h: 0.38 },
    weapon: { x: 0.56, y: 0.14, w: 0.44, h: 0.78 },
    shield: { x: 0.00, y: 0.38, w: 0.46, h: 0.54 }
  };

  var images = {};
  var loaded = {};
  var failed = {};
  var listeners = [];

  var SHIPPED_PNG_SET = {
    'assets/loc_capital.png': true,
    'assets/loc_castle.png': true,
    'assets/loc_lair.png': true,
    'assets/loc_village.png': true,
    'assets/pawn_caravan.png': true,
    'assets/pawn_enemy.png': true,
    'assets/pawn_patrol.png': true,
    'assets/pawn_player.png': true,
    'assets/items/item_dane_axe.png': true,
    'assets/items/item_dwarven_runic_plate.png': true,
    'assets/items/item_elven_leaf_mail.png': true,
    'assets/items/item_elven_longbow.png': true,
    'assets/items/item_estoc.png': true,
    'assets/items/item_executioner_blade.png': true,
    'assets/items/item_gothic_sallet.png': true,
    'assets/items/item_northern_wolf_scale.png': true,
    'assets/items/item_plague_mask_helm.png': true,
    'assets/items/item_runic_heater_shield.png': true,
    'assets/items/item_runic_warhammer.png': true,
    'assets/items/item_siege_arbalest.png': true,
    'assets/items/item_siege_pavise.png': true,
    'assets/items/item_southern_brigandine.png': true,
    'assets/items/item_southern_sabre.png': true,
    'assets/items/item_spiked_flail.png': true,
    'assets/items/item_steel_halberd.png': true,
    'assets/items/item_winged_barbute.png': true,
    'assets/portraits/dark_occult.png': true,
    'assets/portraits/dark_vampire.png': true,
    'assets/portraits/elder_maester.png': true,
    'assets/portraits/elder_woman.png': true,
    'assets/portraits/king_north.png': true,
    'assets/portraits/lady_noble.png': true,
    'assets/portraits/lord_noble.png': true,
    'assets/portraits/queen_noble.png': true,
    'assets/portraits/undead_knight.png': true,
    'assets/portraits/warrior_archer.png': true,
    'assets/portraits/warrior_bandit.png': true,
    'assets/portraits/warrior_footman.png': true,
    'assets/portraits/warrior_knight.png': true,
    'assets/portraits/youth_male.png': true,
    'assets/units/archer_01.png': true,
    'assets/units/bandit_01.png': true,
    'assets/units/beast_wolf_01.png': true,
    'assets/units/dwarf_01.png': true,
    'assets/units/elf_01.png': true,
    'assets/units/fem_archer_01.png': true,
    'assets/units/fem_duelist_01.png': true,
    'assets/units/fem_knight_01.png': true,
    'assets/units/fem_noble_01.png': true,
    'assets/units/fem_scout_01.png': true,
    'assets/units/fem_shieldmaiden_01.png': true,
    'assets/units/fem_valkyrie_01.png': true,
    'assets/units/fem_vampire_01.png': true,
    'assets/units/knight_01.png': true,
    'assets/units/leshy_01.png': true,
    'assets/units/merc_duelist.png': true,
    'assets/units/merc_sergeant.png': true,
    'assets/units/necro_01.png': true,
    'assets/units/orc_01.png': true,
    'assets/units/orc_02.png': true,
    'assets/units/skel_01.png': true,
    'assets/units/thrall_cultist_01.png': true,
    'assets/units/vamp_fledgling_01.png': true,
    'assets/units/witch_01.png': true,
    'assets/units/wolf_alpha_01.png': true,
    'assets/units/zombie_01.png': true
  };

  function isShippedOrMountedImg(srcPath) {
    if (!srcPath || typeof srcPath !== 'string') return false;
    if (srcPath.indexOf('blob:') === 0 || srcPath.indexOf('data:') === 0) return true;
    return Boolean(SHIPPED_PNG_SET[srcPath]);
  }

  function getRegisteredPath(key) {
    return PATHS[key] || LAYER_PATHS[key] || EXTRA_PATHS[key] || CLASS_ART_SLOTS[key] ||
      ENEMY_ART_SLOTS[key] || BASE_ART_SLOTS[key] || ITEM_ART_SLOTS[key] ||
      SKILL_ART_SLOTS[key] || PERK_ART_SLOTS[key] || UNIT_VARIANT_PATHS[key] ||
      WORLD_EXTRA_PATHS[key] || PORTRAIT_PATHS[key] || EVENT_BANNER_PATHS[key] ||
      HERALDRY_PATHS[key] || UI_ICON_PATHS[key] || BATTLE_BIOME_PATHS[key] || null;
  }

  function notifyLoaded(key) {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](key);
      } catch (_err) {}
    }
  }

  function loadImageCached(cacheKey, srcPath) {
    if (!srcPath || typeof Image === 'undefined') return null;
    if (images[cacheKey]) return getImage(cacheKey);
    var img = new Image();
    img.onload = function () {
      if (images[cacheKey] !== img) return;
      loaded[cacheKey] = true;
      failed[cacheKey] = false;
      notifyLoaded(cacheKey);
    };
    img.onerror = function () {
      if (images[cacheKey] !== img) return;
      loaded[cacheKey] = false;
      failed[cacheKey] = true;
    };
    images[cacheKey] = img;
    img.src = srcPath;
    return null;
  }

  var BUILTIN_PORTRAIT_FILES = {
    king_north: 'assets/portraits/king_north.png',
    queen_noble: 'assets/portraits/queen_noble.png',
    lord_noble: 'assets/portraits/lord_noble.png',
    lady_noble: 'assets/portraits/lady_noble.png',
    youth_male: 'assets/portraits/youth_male.png',
    elder_maester: 'assets/portraits/elder_maester.png',
    elder_woman: 'assets/portraits/elder_woman.png',
    warrior_knight: 'assets/portraits/warrior_knight.png',
    warrior_footman: 'assets/portraits/warrior_footman.png',
    warrior_archer: 'assets/portraits/warrior_archer.png',
    warrior_bandit: 'assets/portraits/warrior_bandit.png',
    dark_vampire: 'assets/portraits/dark_vampire.png',
    dark_occult: 'assets/portraits/dark_occult.png',
    undead_knight: 'assets/portraits/undead_knight.png',
    fem_knight_01: 'assets/units/fem_knight_01.png',
    fem_archer_01: 'assets/units/fem_archer_01.png',
    fem_duelist_01: 'assets/units/fem_duelist_01.png',
    fem_valkyrie_01: 'assets/units/fem_valkyrie_01.png',
    fem_shieldmaiden_01: 'assets/units/fem_shieldmaiden_01.png',
    fem_scout_01: 'assets/units/fem_scout_01.png',
    fem_noble_01: 'assets/units/fem_noble_01.png',
    fem_vampire_01: 'assets/units/fem_vampire_01.png',
    vamp_fledgling_01: 'assets/units/vamp_fledgling_01.png',
    thrall_cultist_01: 'assets/units/thrall_cultist_01.png',
    wolf_alpha_01: 'assets/units/wolf_alpha_01.png',
    beast_wolf_01: 'assets/units/beast_wolf_01.png',
    race_dwarf_warrior: 'assets/units/dwarf_01.png',
    race_elf_ranger: 'assets/units/elf_01.png',
    race_orc_berserker: 'assets/units/orc_01.png',
    race_leshy_spirit: 'assets/units/leshy_01.png'
  };

  function resolveBuiltinPortraitPath(key) {
    if (!key) return BUILTIN_PORTRAIT_FILES.lord_noble;
    if (BUILTIN_PORTRAIT_FILES[key]) return BUILTIN_PORTRAIT_FILES[key];
    var k = String(key);
    // Раси та нелюдські NPC
    if (k.indexOf('dwarf') !== -1) return BUILTIN_PORTRAIT_FILES.race_dwarf_warrior;
    if (k.indexOf('elf_lady') !== -1) return BUILTIN_PORTRAIT_FILES.fem_archer_01;
    if (k.indexOf('elf') !== -1) return BUILTIN_PORTRAIT_FILES.race_elf_ranger;
    if (k.indexOf('orc') !== -1) return BUILTIN_PORTRAIT_FILES.race_orc_berserker;
    if (k.indexOf('leshy') !== -1) return BUILTIN_PORTRAIT_FILES.race_leshy_spirit;
    // Темні походження та надприродні персонажі
    if (k === 'orig_vampire_2' || k.indexOf('dhampir') !== -1) return BUILTIN_PORTRAIT_FILES.vamp_fledgling_01;
    if (k.indexOf('vampire') !== -1) return BUILTIN_PORTRAIT_FILES.dark_vampire;
    if (k.indexOf('necromancer') !== -1 || k.indexOf('plague_doctor') !== -1) return BUILTIN_PORTRAIT_FILES.dark_occult;
    if (k.indexOf('cursed_knight') !== -1 || k.indexOf('cursed_regent') !== -1) return BUILTIN_PORTRAIT_FILES.undead_knight;
    if (k === 'orig_werewolf_beast') return BUILTIN_PORTRAIT_FILES.wolf_alpha_01;
    if (k.indexOf('werewolf') !== -1 || k.indexOf('ulfhednar') !== -1) return BUILTIN_PORTRAIT_FILES.warrior_bandit;
    if (k === 'orig_witch_elder') return BUILTIN_PORTRAIT_FILES.elder_woman;
    if (k === 'orig_witch_young') return BUILTIN_PORTRAIT_FILES.fem_vampire_01;
    // Королі й королеви
    if (k === 'm_base_12' || k === 'm_s_emperor' || k === 'elder_m_king_north' || k === 'elder_m_01' || k === 'elder_m_05') {
      return BUILTIN_PORTRAIT_FILES.king_north;
    }
    if (k === 'f_s_empress' || k === 'elder_f_queen') return BUILTIN_PORTRAIT_FILES.queen_noble;
    // Старійшини
    if (k.indexOf('elder_m_') === 0) return BUILTIN_PORTRAIT_FILES.elder_maester;
    if (k.indexOf('elder_f_') === 0) return BUILTIN_PORTRAIT_FILES.elder_woman;
    // Радники
    if (k.indexOf('c_maester') === 0 || k.indexOf('c_chancellor') === 0 || k.indexOf('c_monk') === 0 || k.indexOf('c_steward') === 0) {
      return BUILTIN_PORTRAIT_FILES.elder_maester;
    }
    if (k.indexOf('c_marshal') === 0) return BUILTIN_PORTRAIT_FILES.warrior_knight;
    if (k.indexOf('c_spymaster') === 0) return BUILTIN_PORTRAIT_FILES.warrior_archer;
    // Підлітки та діти
    if (k.indexOf('teen_m_') === 0 || k.indexOf('child_m_') === 0 || k === 'child_dark_toddler') {
      return BUILTIN_PORTRAIT_FILES.youth_male;
    }
    if (k.indexOf('teen_f_') === 0 || k.indexOf('child_f_') === 0) {
      return (hashStr(k) % 2 === 0) ? BUILTIN_PORTRAIT_FILES.lady_noble : BUILTIN_PORTRAIT_FILES.fem_noble_01;
    }
    // Жінки (дорослі)
    if (k.indexOf('f_') === 0) {
      if (k === 'f_p_valkyrie' || k === 'f_base_09') return BUILTIN_PORTRAIT_FILES.fem_valkyrie_01;
      if (k === 'f_base_10' || k === 'f_p_ambitious') return BUILTIN_PORTRAIT_FILES.fem_shieldmaiden_01;
      if (k === 'f_base_07' || k === 'f_base_02') return BUILTIN_PORTRAIT_FILES.fem_knight_01;
      if (k === 'f_base_05' || k === 'f_base_08') return BUILTIN_PORTRAIT_FILES.fem_scout_01;
      if (k === 'f_p_cruel' || k === 'f_p_mystic') return BUILTIN_PORTRAIT_FILES.fem_duelist_01;
      var femPool = [
        BUILTIN_PORTRAIT_FILES.lady_noble,
        BUILTIN_PORTRAIT_FILES.fem_noble_01,
        BUILTIN_PORTRAIT_FILES.queen_noble,
        BUILTIN_PORTRAIT_FILES.fem_archer_01,
        BUILTIN_PORTRAIT_FILES.fem_duelist_01,
        BUILTIN_PORTRAIT_FILES.fem_shieldmaiden_01,
        BUILTIN_PORTRAIT_FILES.fem_scout_01
      ];
      return femPool[hashStr(k) % femPool.length];
    }
    // Чоловіки (дорослі лорди, воїни, NPC)
    if (k === 'npc_smuggler' || k === 'm_n_cruel' || k === 'm_s_exile' || k === 'm_s_viper') return BUILTIN_PORTRAIT_FILES.warrior_bandit;
    if (k === 'm_n_scholar' || k === 'm_s_merchant' || k === 'npc_innkeeper') return BUILTIN_PORTRAIT_FILES.elder_maester;
    if (k === 'm_n_giant' || k === 'm_base_01' || k === 'm_base_05' || k === 'm_s_general' || k === 'm_s_chivalrous') return BUILTIN_PORTRAIT_FILES.warrior_knight;
    if (k === 'm_base_07' || k === 'm_base_10' || k === 'm_base_16') return BUILTIN_PORTRAIT_FILES.warrior_footman;
    if (k === 'm_base_04' || k === 'm_n_paranoid' || k === 'm_base_13') return BUILTIN_PORTRAIT_FILES.warrior_archer;
    var malePool = [
      BUILTIN_PORTRAIT_FILES.lord_noble,
      BUILTIN_PORTRAIT_FILES.warrior_knight,
      BUILTIN_PORTRAIT_FILES.warrior_footman,
      BUILTIN_PORTRAIT_FILES.warrior_archer,
      BUILTIN_PORTRAIT_FILES.king_north
    ];
    return malePool[hashStr(k) % malePool.length];
  }

  function resolveUnifiedCombatPortraitPath(unit) {
    if (!unit) return BUILTIN_PORTRAIT_FILES.warrior_footman;
    var archLow = String((unit.archetype || '') + ' ' + (unit.role || '') + ' ' + (unit.name || '')).toLowerCase();

    // 0. Звірі й приручені тварюки (Лютововк, хорт тощо) — ніколи не людина у шоломі
    if (unit.isBeast || unit.isCompanion || unit.beastKind || /лютововк|вовк|хорт|пес|звір|wolf|hound/.test(archLow)) {
      if (!unit.isWerewolf && unit.specialClass !== 'werewolf' && unit.curse !== 'werewolf') {
        return BUILTIN_PORTRAIT_FILES.beast_wolf_01;
      }
    }

    // 0b. Персональний закріплений вбудований арт (анти-дубль для загону без локального паку)
    if (unit.builtinPortraitPath && !unit.isZombie && !unit.werewolfBeastMode) {
      return unit.builtinPortraitPath;
    }

    // 1. Расові портрети
    var race = unit.race || (unit.isOrc || unit.isOrcTitan ? 'orc' : '');
    if (race === 'dwarf' || unit.archetype === 'dwarf_ironbreaker') return BUILTIN_PORTRAIT_FILES.race_dwarf_warrior;
    if (race === 'elf' || unit.archetype === 'elven_ranger') return BUILTIN_PORTRAIT_FILES.race_elf_ranger;
    if (race === 'orc' || unit.isOrc || unit.isOrcTitan) return BUILTIN_PORTRAIT_FILES.race_orc_berserker;
    if (race === 'leshy' || unit.specialClass === 'leshy') return BUILTIN_PORTRAIT_FILES.race_leshy_spirit;

    // 2. Стать та жіночі бойові портрети
    var gen = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
      ? DG.Portrait.normalizeGender(unit)
      : (unit.gender === 'female' ? 'female' : 'male');

    // 3. Надприродні та ворожі архетипи
    if (unit.isThrall || /раб кров|thrall/.test(archLow)) {
      return BUILTIN_PORTRAIT_FILES.thrall_cultist_01;
    }
    if (unit.isUndead || unit.isSkeleton || unit.isArchlich || unit.isCursedKing || unit.specialClass === 'cursed_knight') {
      if (unit.isZombie && unit.raisedFrom) {
        return resolveUnifiedCombatPortraitPath(unit.raisedFrom);
      }
      return BUILTIN_PORTRAIT_FILES.undead_knight;
    }
    if (unit.isVampire || unit.isBloodPatriarch || unit.specialClass === 'vampire' || unit.curse === 'vampire') {
      if (gen === 'female') return BUILTIN_PORTRAIT_FILES.fem_vampire_01;
      if (unit.unitVariantKey === 'vamp_fledgling_01' || (!unit.isLord && !unit.isBloodPatriarch && /новооберн|молод|fledgling/.test(archLow))) {
        return BUILTIN_PORTRAIT_FILES.vamp_fledgling_01;
      }
      return BUILTIN_PORTRAIT_FILES.dark_vampire;
    }
    if (unit.isNecromancer || unit.isWitch || unit.specialClass === 'necromancer' || unit.specialClass === 'witch' || unit.specialClass === 'plague_doctor' || unit.archetype === 'cultist' || unit.archetype === 'plague_herald') {
      return gen === 'female' ? BUILTIN_PORTRAIT_FILES.elder_woman : BUILTIN_PORTRAIT_FILES.dark_occult;
    }
    if (unit.isWerewolf || unit.specialClass === 'werewolf' || unit.curse === 'werewolf') {
      if (unit.werewolfBeastMode || unit.isPlayerSide === false || /вожак|альфа|звір/.test(archLow)) {
        return BUILTIN_PORTRAIT_FILES.wolf_alpha_01;
      }
      return gen === 'female' ? BUILTIN_PORTRAIT_FILES.fem_valkyrie_01 : BUILTIN_PORTRAIT_FILES.warrior_bandit;
    }
    if (unit.specialClass === 'ulfhednar') {
      return gen === 'female' ? BUILTIN_PORTRAIT_FILES.fem_valkyrie_01 : BUILTIN_PORTRAIT_FILES.warrior_bandit;
    }

    // 4. Жінки-воїни та шляхтянки (7 унікальних бойових фігурок)
    if (gen === 'female') {
      var femVar = getUnitVariantKey(unit);
      if (femVar && BUILTIN_PORTRAIT_FILES[femVar]) return BUILTIN_PORTRAIT_FILES[femVar];
      var fWep = unit.weaponId || (unit.equipment && unit.equipment.weapon) || '';
      var fArm = unit.armorId || (unit.equipment && unit.equipment.armor) || '';
      if (/bow|crossbow|arbalest|sling/i.test(fWep) || /archer|hunter|ranger|луч|слідоп|розвід|звіролов/i.test(archLow)) {
        return (hashStr(unit.id || unit.name || 'fa') % 2 === 0) ? BUILTIN_PORTRAIT_FILES.fem_archer_01 : BUILTIN_PORTRAIT_FILES.fem_scout_01;
      }
      if (/spear|pike|shield/i.test(fWep) || unit.shieldId || /спис|щит/i.test(archLow)) return BUILTIN_PORTRAIT_FILES.fem_shieldmaiden_01;
      if (/plate|scale|mail|hauberk|brigandine/i.test(fArm) || /knight|paladin|guard|лицар|гвард/i.test(archLow)) return BUILTIN_PORTRAIT_FILES.fem_knight_01;
      if (/axe|greatsword|flail|halberd/i.test(fWep)) return BUILTIN_PORTRAIT_FILES.fem_valkyrie_01;
      if (unit.isLord || unit.isRuler) return BUILTIN_PORTRAIT_FILES.fem_noble_01;
      var femDefaultPool = [
        BUILTIN_PORTRAIT_FILES.fem_duelist_01,
        BUILTIN_PORTRAIT_FILES.fem_shieldmaiden_01,
        BUILTIN_PORTRAIT_FILES.fem_scout_01,
        BUILTIN_PORTRAIT_FILES.fem_noble_01,
        BUILTIN_PORTRAIT_FILES.fem_knight_01,
        BUILTIN_PORTRAIT_FILES.fem_valkyrie_01
      ];
      return femDefaultPool[hashStr(unit.id || unit.name || 'f') % femDefaultPool.length];
    }

    // 5. Чоловіки: лорд, лицар, стрілець, розбійник, піхотинець
    var arch = archLow;
    var wep = String(unit.weaponId || (unit.equipment && unit.equipment.weapon) || '').toLowerCase();
    var arm = String(unit.armorId || (unit.equipment && unit.equipment.armor) || '').toLowerCase();
    if (unit.isKing || /король|монарх/.test(arch)) return BUILTIN_PORTRAIT_FILES.king_north;
    if (unit.isLord || unit.isRuler || /лорд|граф|князь|воєвода|шляхтич/.test(arch)) return BUILTIN_PORTRAIT_FILES.lord_noble;
    if (/bow|crossbow|arbalest|sling/.test(wep) || /лучник|арбалет|мислив|браконьєр|стріл|звіролов|archer|poacher|ranger|hunter/.test(arch)) {
      return BUILTIN_PORTRAIT_FILES.warrior_archer;
    }
    if (/розбійн|мародер|бандит|дезертир|головоріз|налітник|bandit|raider|brigand|thug|outlaw/.test(arch) || (unit.isPlayerSide === false && !/лицар|гвард|страж|інквіз|knight|guard/.test(arch))) {
      return (hashStr(unit.uid || unit.id || unit.name || 'b') % 3 === 0) ? BUILTIN_PORTRAIT_FILES.warrior_footman : BUILTIN_PORTRAIT_FILES.warrior_bandit;
    }
    if (/plate|hauberk|mail|scale|brigandine|lamellar/.test(arm) || /лицар|гвард|інквіз|ветеран|чемпіон|knight|champion|heavy|paladin|inquisitor/.test(arch)) {
      return BUILTIN_PORTRAIT_FILES.warrior_knight;
    }
    if ((unit.age && unit.age >= 52) || /мейстер|канцлер|чернець|maester/.test(arch)) {
      return BUILTIN_PORTRAIT_FILES.elder_maester;
    }
    if (unit.age && unit.age <= 21) return BUILTIN_PORTRAIT_FILES.youth_male;
    return BUILTIN_PORTRAIT_FILES.warrior_footman;
  }

  function getUnifiedCombatImage(unit) {
    if (!unit) return null;
    var path = resolveUnifiedCombatPortraitPath(unit);
    var ck = 'builtin_port_' + path;
    if (images[ck]) return getImage(ck);
    loadImageCached(ck, path);
    return getImage(ck);
  }

  function drawCombatMedallion(ctx, drawImg, cx, cy, rad, opts) {
    if (!ctx || !drawImg) return;
    opts = opts || {};
    var isPlayer = opts.isPlayerSide !== false;
    var isActive = Boolean(opts.isActive);
    var flipX = Boolean(opts.flipX);
    var hpRatio = typeof opts.hpRatio === 'number' ? opts.hpRatio : 1;
    var armorRatio = typeof opts.armorRatio === 'number' ? opts.armorRatio : 1;

    ctx.save();
    ctx.imageSmoothingEnabled = true;

    // 1. Тінь під медальйоном
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + rad * 0.86, rad * 0.92, rad * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Портрет у круглому кліпі з фокусом на обличчі
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#141114';
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    var pSize = rad * 2.18;
    if (flipX) {
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(drawImg, Math.round(-pSize * 0.5), Math.round(cy - pSize * 0.44), Math.round(pSize), Math.round(pSize));
    } else {
      ctx.drawImage(drawImg, Math.round(cx - pSize * 0.5), Math.round(cy - pSize * 0.44), Math.round(pSize), Math.round(pSize));
    }
    // Внутрішня віньєтка для глибини
    if (typeof ctx.createRadialGradient === 'function') {
      var vig = ctx.createRadialGradient(cx, cy - rad * 0.08, rad * 0.55, cx, cy, rad);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(8,6,8,0.52)');
      ctx.fillStyle = vig;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    // Легкий багряний відблиск при пораненні (<45% HP)
    if (hpRatio < 0.45) {
      ctx.fillStyle = 'rgba(165, 24, 24, 0.22)';
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    ctx.restore();

    // 3. Подвійна кована металева рамка фракції
    ctx.beginPath();
    ctx.arc(cx, cy, rad + 1, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(12, 10, 10, 0.9)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.strokeStyle = isActive
      ? '#f8dc7c'
      : (isPlayer ? (opts.heraldryColor || '#cfa963') : '#b94848');
    ctx.lineWidth = isActive ? 2.8 : 2.1;
    ctx.stroke();

    // Внутрішній тонкий блік
    ctx.beginPath();
    ctx.arc(cx, cy, rad - 2, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Візуальна тріщина/пошкодження броні на нижньому обідку (<40% броні)
    if (armorRatio < 0.4) {
      ctx.beginPath();
      ctx.arc(cx, cy, rad, Math.PI * 0.28, Math.PI * 0.72);
      ctx.strokeStyle = '#d96b38';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function isTransparentFigurineSrc(src) {
    if (!src || typeof src !== 'string') return false;
    if (src.indexOf('blob:') === 0) return true;
    var low = src.toLowerCase();
    return low.indexOf('assets/units/') !== -1;
  }

  // Настільна фігурка-бюст (для вбудованих портретів без прозорого фону — замість круглого медальйона в бою)
  function drawCombatBustFigurine(ctx, drawImg, x, y, w, h, opts) {
    if (!ctx || !drawImg) return;
    opts = opts || {};
    var isPlayer = opts.isPlayerSide !== false;
    var isActive = Boolean(opts.isActive);
    var flipX = Boolean(opts.flipX);
    var hpRatio = typeof opts.hpRatio === 'number' ? opts.hpRatio : 1;
    var cx = x + w * 0.5;
    var baseY = y + h * 0.90;
    var topY = y + h * 0.08;
    var bw = w * 0.72;
    var bh = baseY - topY;
    var halfW = bw * 0.5;

    ctx.save();
    ctx.imageSmoothingEnabled = true;

    // 1. Силует фігурки-бюсту (звужена верхівка голови й широкі плечі, що стоять на овальній підставці)
    function traceBustPath() {
      ctx.beginPath();
      ctx.moveTo(cx - halfW * 0.86, baseY);
      ctx.quadraticCurveTo(cx - halfW * 1.02, topY + bh * 0.56, cx - halfW * 0.62, topY + bh * 0.24);
      ctx.quadraticCurveTo(cx - halfW * 0.42, topY, cx, topY);
      ctx.quadraticCurveTo(cx + halfW * 0.42, topY, cx + halfW * 0.62, topY + bh * 0.24);
      ctx.quadraticCurveTo(cx + halfW * 1.02, topY + bh * 0.56, cx + halfW * 0.86, baseY);
      ctx.quadraticCurveTo(cx, baseY + 5, cx - halfW * 0.86, baseY);
      ctx.closePath();
    }

    // 2. Тінь силуету фігурки
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    traceBustPath();
    ctx.fillStyle = '#141110';
    ctx.fill();
    ctx.restore();

    // 3. Живописне зображення бійця всередині бюстового силуету
    ctx.save();
    traceBustPath();
    ctx.clip();
    var imgW = bw * 1.18;
    var imgH = bh * 1.12;
    if (flipX) {
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(drawImg, Math.round(-imgW * 0.5), Math.round(topY - bh * 0.04), Math.round(imgW), Math.round(imgH));
    } else {
      ctx.drawImage(drawImg, Math.round(cx - imgW * 0.5), Math.round(topY - bh * 0.04), Math.round(imgW), Math.round(imgH));
    }
    // М'яке затемнення нижнього краю бюста, щоб органічно переходив у підставку Battle Brothers
    if (typeof ctx.createLinearGradient === 'function') {
      var botGrad = ctx.createLinearGradient(0, baseY - bh * 0.28, 0, baseY + 4);
      botGrad.addColorStop(0, 'rgba(12, 10, 9, 0)');
      botGrad.addColorStop(1, 'rgba(12, 10, 9, 0.76)');
      ctx.fillStyle = botGrad;
      ctx.fillRect(cx - halfW - 6, baseY - bh * 0.28, bw + 12, bh * 0.34);
    }
    if (hpRatio < 0.45) {
      ctx.fillStyle = 'rgba(155, 22, 22, 0.20)';
      ctx.fillRect(cx - halfW - 4, topY, bw + 8, bh + 6);
    }
    ctx.restore();

    // 4. Тонка темна туш-обводка силуету фігурки (без круглого медальйона!)
    traceBustPath();
    ctx.strokeStyle = isActive
      ? 'rgba(242, 212, 120, 0.92)'
      : (isPlayer ? 'rgba(28, 24, 20, 0.92)' : 'rgba(42, 18, 18, 0.92)');
    ctx.lineWidth = isActive ? 2.1 : 1.5;
    ctx.stroke();

    ctx.restore();
  }

  function preloadAll() {
    if (typeof Image === 'undefined') return;
    var mapSpecs = [
      { map: PATHS, prefix: '' },
      { map: LAYER_PATHS, prefix: '' },
      { map: EXTRA_PATHS, prefix: '' },
      { map: CLASS_ART_SLOTS, prefix: 'slot_' },
      { map: BASE_ART_SLOTS, prefix: 'base_' },
      { map: ENEMY_ART_SLOTS, prefix: 'enemy_slot_' },
      { map: ITEM_ART_SLOTS, prefix: 'item_id_' },
      { map: SKILL_ART_SLOTS, prefix: 'skill_id_' },
      { map: PERK_ART_SLOTS, prefix: 'perk_id_' },
      { map: UNIT_VARIANT_PATHS, prefix: 'uvar_' },
      { map: WORLD_EXTRA_PATHS, prefix: '' },
      { map: HERALDRY_PATHS, prefix: 'herald_' },
      { map: UI_ICON_PATHS, prefix: 'ui_' },
      { map: BATTLE_BIOME_PATHS, prefix: 'battle_' }
    ];
    for (var m = 0; m < mapSpecs.length; m++) {
      var map = mapSpecs[m].map;
      var prefix = mapSpecs[m].prefix;
      var keys = Object.keys(map);
      for (var i = 0; i < keys.length; i++) {
        (function (key, srcPath, cacheKey) {
          if (prefix === '' && key === 'perk_skull') return;
          if (!isShippedOrMountedImg(srcPath)) return;
          if (images[cacheKey]) return;
          loadImageCached(cacheKey, srcPath);
        })(keys[i], map[keys[i]], prefix + keys[i]);
      }
    }
    // Попередньо завантажуємо всі базові вбудовані живописні портрети для миттєвого рендеру
    var bpKeys = Object.keys(BUILTIN_PORTRAIT_FILES);
    for (var b = 0; b < bpKeys.length; b++) {
      var bpPath = BUILTIN_PORTRAIT_FILES[bpKeys[b]];
      if (isShippedOrMountedImg(bpPath)) {
        loadImageCached('builtin_port_' + bpPath, bpPath);
      }
    }
  }

  function getImage(key) {
    var img = images[key];
    if (loaded[key] && img && img.complete && (img.naturalWidth === undefined || img.naturalWidth > 0)) {
      return img;
    }
    return null;
  }

  function isLoaded(key) {
    return Boolean(getImage(key));
  }

  function getPath(key) {
    return getRegisteredPath(key) || PATHS.hero_militia;
  }

  function onLoad(cb) {
    if (typeof cb === 'function') listeners.push(cb);
  }

  function getUnitSpriteKey(unit) {
    if (!unit) return 'hero_militia';
    if (unit.isBatteringRam) return 'hero_knight';
    if (unit.isCompanion) {
      return (unit.companionType && EXTRA_PATHS[unit.companionType]) ? unit.companionType : 'war_hound';
    }
    if (unit.isOrc || unit.isOrcTitan) return 'enemy_orc';
    if (unit.isWerewolf) return 'enemy_werewolf';
    if (unit.isBeast) return 'enemy_beast';
    if (unit.isVampire && unit.vampireTier === 1) return 'enemy_feral_vampire';
    if (unit.isVampire || unit.isBloodPatriarch) return 'enemy_vampire';
    if (unit.isNecromancer) return 'enemy_necromancer';
    if (unit.isWitch) return 'enemy_witch';
    if (unit.isThrall) return 'enemy_thrall';
    if (unit.isUndead || unit.isArchlich || unit.isCursedKing) return 'enemy_skeleton';
    if (unit.isInquisitor) {
      return (unit.weaponId === 'silver_crossbow' || (DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[unit.weaponId] && DG.Data.ITEMS[unit.weaponId].isRanged))
        ? 'hero_archer'
        : 'hero_knight';
    }

    var eq = unit.equipment || {};
    var wpId = unit.weaponId || eq.weapon || 'rusty_sword';
    var arId = eq.armor || null;
    var hlId = eq.helmet || null;
    var items = (DG.Data && DG.Data.ITEMS) ? DG.Data.ITEMS : {};
    var wp = items[wpId] || null;
    var ar = arId ? items[arId] : null;
    var hl = hlId ? items[hlId] : null;

    var armorVis = unit.armorVisual || (ar ? ar.visual : null);
    var helmVis = unit.helmVisual !== undefined ? unit.helmVisual : (hl ? hl.visual : null);
    var roleStr = String(unit.role || '').toLowerCase();

    var isRanged = Boolean(
      (wp && wp.isRanged) ||
      roleStr.indexOf('лучник') !== -1 ||
      roleStr.indexOf('арбалет') !== -1 ||
      roleStr.indexOf('канон') !== -1 ||
      roleStr.indexOf('браконь') !== -1
    );

    var isKnight = Boolean(
      armorVis === 'plate' ||
      helmVis === 'greathelm' ||
      arId === 'half_plate' ||
      hlId === 'great_helm' ||
      wpId === 'greatsword' ||
      roleStr.indexOf('лицар') !== -1 ||
      roleStr.indexOf('гвард') !== -1 ||
      roleStr.indexOf('мечник') !== -1 ||
      (unit.isPlayerSide !== false && (unit.rank === 'veteran' || (unit.isLord && armorVis === 'chainmail')))
    );

    if (unit.isPlayerSide !== false) {
      if (isRanged) return 'hero_archer';
      if (isKnight) return 'hero_knight';
      return 'hero_militia';
    }

    if (isKnight) return 'hero_knight';
    if (isRanged) return 'hero_archer';
    if (roleStr.indexOf('ополч') !== -1 || roleStr.indexOf('селян') !== -1) {
      return 'hero_militia';
    }
    return 'enemy_bandit';
  }

  function getEnemyArtSlotKey(unit) {
    if (!unit) return null;
    if (unit.isOrcTitan) return 'boss_orc_titan';
    if (unit.isArchlich) return 'boss_archlich';
    if (unit.isCursedKing) return 'boss_cursed_king';
    if (unit.isBloodPatriarch) return 'boss_blood_patriarch';
    if (unit.isBatteringRam) return 'enemy_battering_ram';
    if (unit.isInquisitor) return 'enemy_inquisitor';
    if (unit.isZombie || unit.undeadKind === 'zombie') return 'enemy_zombie';
    return null;
  }

  function hashStr(str) {
    var s = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pickVariant(pool, unit) {
    if (!pool || !pool.length) return null;
    if (unit && typeof unit.variantIndex === 'number') {
      return pool[((unit.variantIndex % pool.length) + pool.length) % pool.length];
    }
    var seedStr = (unit && (unit.id || unit.uid || unit.charId || unit.name || unit.role || unit.archetypeId)) || '';
    var idx = hashStr(seedStr) % pool.length;
    return pool[idx];
  }

  var FEMALE_HUMAN_VARIANTS = [
    'fem_knight_01',
    'fem_valkyrie_01',
    'fem_shieldmaiden_01',
    'fem_duelist_01',
    'fem_archer_01',
    'fem_scout_01',
    'fem_noble_01'
  ];

  var MALE_HUMAN_PACK_VARIANTS = [
    'knight_01', 'knight_02', 'merc_captain', 'merc_hammer_knight',
    'merc_sergeant', 'merc_duelist', 'merc_axeman', 'merc_halberdier',
    'merc_scout', 'merc_crossbow', 'archer_01', 'crossbow_01',
    'huskarl_01', 'militia_01', 'gladiator_01', 'bandit_01', 'bandit_02', 'merc_banner'
  ];

  var MALE_BUILTIN_PORTRAIT_POOL = [
    'assets/portraits/warrior_knight.png',
    'assets/portraits/lord_noble.png',
    'assets/portraits/warrior_footman.png',
    'assets/portraits/warrior_archer.png',
    'assets/portraits/warrior_bandit.png',
    'assets/portraits/youth_male.png',
    'assets/portraits/elder_maester.png',
    'assets/portraits/king_north.png',
    'assets/units/thrall_cultist_01.png'
  ];

  function isVariantCompatibleWithUnit(varKey, unit) {
    if (!varKey || !UNIT_VARIANT_PATHS[varKey] || !unit) return false;
    var gen = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
      ? DG.Portrait.normalizeGender(unit)
      : (unit.gender === 'female' ? 'female' : 'male');
    if (unit.isZombie || unit.undeadKind === 'zombie') {
      return varKey.indexOf('zombie_') === 0;
    }
    if (unit.isSkeleton || unit.undeadKind === 'skeleton') {
      return varKey.indexOf('skel_') === 0;
    }
    if (unit.isWerewolf && unit.werewolfBeastMode) {
      return varKey.indexOf('wolf_') === 0;
    }
    if (unit.isBeast) {
      return varKey.indexOf('beast_') === 0;
    }
    if (unit.isVampire || unit.specialClass === 'vampire' || unit.curse === 'vampire') {
      if (gen === 'female') return varKey === 'fem_vampire_01' || varKey === 'vamp_04';
      return varKey.indexOf('vamp_') === 0;
    }
    if (gen === 'female') {
      return varKey.indexOf('fem_') === 0 || varKey === 'elf_03' || varKey === 'witch_01' || varKey === 'witch_02' || varKey === 'necro_02';
    }
    if (varKey.indexOf('fem_') === 0) return false;
    return true;
  }

  function getUnitVariantKey(unit) {
    if (!unit) return null;
    if (unit.isOrcTitan || unit.isArchlich || unit.isCursedKing || unit.isBloodPatriarch || unit.isBatteringRam) {
      return null;
    }

    // Якщо бійцю вже закріплено унікальний варіант і він відповідає його поточному стану/статі — використовуємо його
    if (unit.unitVariantKey && isVariantCompatibleWithUnit(unit.unitVariantKey, unit)) {
      var pinned = unit.unitVariantKey;
      if (isLoaded('uvar_' + pinned) || BUILTIN_PORTRAIT_FILES[pinned] || UNIT_VARIANT_PATHS[pinned]) {
        return pinned;
      }
    }

    var roleStr = String((unit.role || '') + ' ' + (unit.name || '') + ' ' + (unit.archetypeId || '') + ' ' + (unit.id || '')).toLowerCase();
    var sc = unit.specialClass || '';
    var race = unit.race || '';

    // Гобліни
    if (race === 'goblin' || roleStr.indexOf('гоблін') !== -1 || roleStr.indexOf('goblin') !== -1) {
      if (roleStr.indexOf('луч') !== -1 || roleStr.indexOf('арбалет') !== -1 || roleStr.indexOf('стріл') !== -1) return 'goblin_02';
      if (roleStr.indexOf('отру') !== -1 || roleStr.indexOf('алхім') !== -1) return 'goblin_03';
      return 'goblin_01';
    }

    // Дварфи
    if (race === 'dwarf' || roleStr.indexOf('дварф') !== -1 || roleStr.indexOf('гном') !== -1) {
      if (isLoaded('uvar_dwarf_01')) {
        if (roleStr.indexOf('гармаш') !== -1 || roleStr.indexOf('арбалет') !== -1) return 'dwarf_03';
        if (roleStr.indexOf('молот') !== -1 || roleStr.indexOf('рун') !== -1) return pickVariant(['dwarf_01', 'dwarf_02', 'dwarf_05'], unit);
        return pickVariant(['dwarf_01', 'dwarf_04', 'dwarf_05', 'dwarf_02'], unit);
      }
      return 'dwarf_01';
    }

    // Ельфи
    if (race === 'elf' || roleStr.indexOf('ельф') !== -1 || roleStr.indexOf('танцюрист клинк') !== -1) {
      if (unit.gender === 'female') return isLoaded('uvar_elf_03') ? 'elf_03' : 'fem_archer_01';
      if (isLoaded('uvar_elf_02') || isLoaded('uvar_elf_04')) {
        if (roleStr.indexOf('слідопит') !== -1 || roleStr.indexOf('луч') !== -1) return pickVariant(['elf_01', 'elf_03'], unit);
        if (roleStr.indexOf('спис') !== -1 || roleStr.indexOf('пік') !== -1 || roleStr.indexOf('страж') !== -1) return 'elf_04';
        return pickVariant(['elf_02', 'elf_04'], unit);
      }
      return 'elf_01';
    }

    // Орки
    if (unit.isOrc || race === 'orc' || sc === 'orc') {
      var loadedOrcs = ['orc_01', 'orc_02', 'orc_03', 'orc_04', 'orc_05', 'orc_06'].filter(function (k) { return isLoaded('uvar_' + k); });
      if (loadedOrcs.length) {
        if (roleStr.indexOf('вожд') !== -1 || roleStr.indexOf('warlord') !== -1 || roleStr.indexOf('chieftain') !== -1) return 'orc_01';
        if (roleStr.indexOf('берсерк') !== -1 || roleStr.indexOf('молод') !== -1) {
          return isLoaded('uvar_orc_02') ? 'orc_02' : loadedOrcs[0];
        }
        return pickVariant(loadedOrcs, unit);
      }
      return 'orc_01';
    }

    // Вампіри (9 локальних + вбудовані живописні вампір-фігурки)
    if (unit.isVampire || sc === 'vampire' || unit.curse === 'vampire') {
      if (unit.vampireTier === 1 || roleStr.indexOf('дикий упир') !== -1) {
        return isLoaded('uvar_vamp_05') ? 'vamp_05' : 'vamp_fledgling_01';
      }
      var vGen = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
        ? DG.Portrait.normalizeGender(unit)
        : (unit.gender === 'female' ? 'female' : 'male');
      if (vGen === 'female') {
        if (isLoaded('uvar_fem_vampire_01')) return 'fem_vampire_01';
        if (isLoaded('uvar_vamp_04')) return 'vamp_04';
        return 'fem_vampire_01';
      }
      if (isLoaded('uvar_vamp_01')) {
        return pickVariant(['vamp_01', 'vamp_02', 'vamp_03', 'vamp_06', 'vamp_07', 'vamp_08', 'vamp_09'], unit);
      }
      return 'vamp_fledgling_01';
    }

    // Вовкулаки (звіряча та людська подоби)
    if (unit.isWerewolf || sc === 'werewolf' || unit.curse === 'werewolf') {
      if (unit.werewolfBeastMode || unit.isPlayerSide === false) {
        if (isLoaded('uvar_wolf_01')) {
          return pickVariant(['wolf_01', 'wolf_02', 'wolf_03', 'wolf_04', 'wolf_05', 'wolf_06', 'wolf_07', 'wolf_08', 'wolf_09'], unit);
        }
        return 'wolf_alpha_01';
      }
      var wGen = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
        ? DG.Portrait.normalizeGender(unit)
        : (unit.gender === 'female' ? 'female' : 'male');
      if (wGen === 'female') {
        return pickVariant(['fem_valkyrie_01', 'fem_shieldmaiden_01', 'fem_duelist_01'], unit);
      }
      return pickVariant(['merc_axeman', 'huskarl_01', 'ulf_01', 'ulf_02'], unit);
    }

    // Особливі класи та темна фракція
    if (unit.isInquisitor) {
      if (roleStr.indexOf('мислив') !== -1 || roleStr.indexOf('арбалет') !== -1) return 'dhampir_02';
      return 'inquisitor_01';
    }
    if (sc === 'dhampir') {
      if (isLoaded('uvar_dhampir_01')) {
        return (roleStr.indexOf('мислив') !== -1 || roleStr.indexOf('арбалет') !== -1) ? 'dhampir_02' : 'dhampir_01';
      }
      return 'vamp_fledgling_01';
    }
    if (sc === 'cursed_knight') return isLoaded('uvar_ck_01') ? 'ck_01' : 'knight_01';
    if (sc === 'leshy' || race === 'leshy') {
      return isLoaded('uvar_leshy_02') ? pickVariant(['leshy_01', 'leshy_02'], unit) : 'leshy_01';
    }
    if (sc === 'plague_doctor') return isLoaded('uvar_plague_01') ? 'plague_01' : 'necro_01';
    if (sc === 'ulfhednar') return isLoaded('uvar_ulf_01') ? pickVariant(['ulf_01', 'ulf_02'], unit) : 'bandit_01';
    if (unit.isNecromancer || sc === 'necromancer') {
      return isLoaded('uvar_necro_02') ? (unit.gender === 'female' ? 'necro_02' : pickVariant(['necro_01', 'necro_02'], unit)) : 'necro_01';
    }
    if (unit.isWitch || sc === 'witch') {
      return isLoaded('uvar_witch_02') ? ((unit.age != null && unit.age < 38) ? 'witch_02' : pickVariant(['witch_01', 'witch_02'], unit)) : 'witch_01';
    }
    if (unit.isThrall) return isLoaded('uvar_thrall_01') ? 'thrall_01' : 'thrall_cultist_01';
    if (unit.isZombie || unit.undeadKind === 'zombie' || sc === 'zombie') {
      return isLoaded('uvar_zombie_02') ? ((unit.rank === 'veteran' || roleStr.indexOf('лицар') !== -1) ? 'zombie_02' : pickVariant(['zombie_01', 'zombie_02'], unit)) : 'zombie_01';
    }
    if (unit.isSkeleton || unit.undeadKind === 'skeleton' || unit.undeadKind === 'wight' || unit.isUndead) {
      return isLoaded('uvar_skel_02') ? ((unit.rank === 'veteran' || unit.undeadKind === 'wight' || roleStr.indexOf('князь') !== -1) ? 'skel_02' : pickVariant(['skel_01', 'skel_02'], unit)) : 'skel_01';
    }

    // Звірі й чудовиська
    if (unit.isBeast) {
      var bk = unit.beastKind || '';
      if (bk === 'hound' || roleStr.indexOf('пес') !== -1 || roleStr.indexOf('хорт') !== -1) {
        return isLoaded('uvar_beast_hound_01') ? 'beast_hound_01' : 'beast_wolf_01';
      }
      if (bk === 'ghoul' || roleStr.indexOf('упир') !== -1) return pickVariant(['beast_ghoul_01', 'beast_ghoul_02'], unit);
      if (bk === 'troll' || roleStr.indexOf('трол') !== -1) return pickVariant(['beast_troll_01', 'beast_troll_02'], unit);
      if (roleStr.indexOf('болот') !== -1 || roleStr.indexOf('трясов') !== -1) return pickVariant(['beast_bog_01', 'beast_wraith_01'], unit);
      return isLoaded('uvar_beast_wolf_02') ? pickVariant(['beast_wolf_01', 'beast_wolf_02'], unit) : 'beast_wolf_01';
    }

    // Люди: жінки-воїтельки (7 різних прозорих фігурок Battle Brothers)
    var unitGender = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
      ? DG.Portrait.normalizeGender(unit)
      : (unit.gender === 'female' ? 'female' : 'male');
    if (unitGender === 'female') {
      var wepItem = (unit.weaponId && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[unit.weaponId]) || null;
      var armItem = (unit.armorId && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[unit.armorId]) || null;
      if (roleStr.indexOf('слідоп') !== -1 || roleStr.indexOf('розвід') !== -1 || roleStr.indexOf('звіролов') !== -1) {
        return 'fem_scout_01';
      }
      if ((wepItem && wepItem.isRanged) || roleStr.indexOf('луч') !== -1 || roleStr.indexOf('арбалет') !== -1 || roleStr.indexOf('мислив') !== -1 || roleStr.indexOf('стріл') !== -1) {
        return 'fem_archer_01';
      }
      if (roleStr.indexOf('берсерк') !== -1 || roleStr.indexOf('північ') !== -1 || roleStr.indexOf('валькир') !== -1 || roleStr.indexOf('валькір') !== -1 || roleStr.indexOf('сокир') !== -1 || roleStr.indexOf('варяг') !== -1 || (wepItem && (wepItem.visual === 'axe' || wepItem.visual === 'greataxe'))) {
        return 'fem_valkyrie_01';
      }
      if (roleStr.indexOf('спис') !== -1 || roleStr.indexOf('щитонос') !== -1 || (wepItem && wepItem.weaponClass === 'spear')) {
        return 'fem_shieldmaiden_01';
      }
      if (unit.isLord || unit.isRelative || unit.isHeir || unit.relation === 'spouse' || roleStr.indexOf('дружин') !== -1 || roleStr.indexOf('леді') !== -1 || roleStr.indexOf('княг') !== -1 || roleStr.indexOf('графин') !== -1 || roleStr.indexOf('шляхт') !== -1 || roleStr.indexOf('спадкоєм') !== -1 || roleStr.indexOf('пані') !== -1) {
        if (armItem && (armItem.id === 'half_plate' || armItem.id === 'plate_armor' || armItem.id === 'royal_plate')) {
          return 'fem_knight_01';
        }
        return 'fem_noble_01';
      }
      if ((armItem && (armItem.id === 'half_plate' || armItem.id === 'plate_armor' || armItem.id === 'royal_plate')) || unit.shieldId || roleStr.indexOf('лицар') !== -1 || roleStr.indexOf('гвард') !== -1 || roleStr.indexOf('латн') !== -1 || unit.rank === 'veteran') {
        return 'fem_knight_01';
      }
      return pickVariant(FEMALE_HUMAN_VARIANTS, unit);
    }

    // Чоловіки: зовнішній вигляд визначається класом, роллю та родовою ідентичністю, без реакції на слоти інвентаря
    if (unit.isPlayerSide === false || unit.id || unit.uid || unit.role || unit.name || STATIC_EQUIPMENT_ART) {
      if (unit.isBanner || roleStr.indexOf('прапор') !== -1) return 'merc_banner';
      if (roleStr.indexOf('арбалет') !== -1 || roleStr.indexOf('гармаш') !== -1) {
        return pickVariant(['merc_crossbow', 'crossbow_01'], unit);
      }
      if (roleStr.indexOf('луч') !== -1 || roleStr.indexOf('браконь') !== -1 || roleStr.indexOf('мисливец') !== -1 || roleStr.indexOf('звіролов') !== -1 || roleStr.indexOf('слідоп') !== -1 || roleStr.indexOf('розвід') !== -1) {
        return pickVariant(['merc_scout', 'archer_01'], unit);
      }
      if (roleStr.indexOf('алебард') !== -1 || roleStr.indexOf('пікін') !== -1) {
        return 'merc_halberdier';
      }
      if (roleStr.indexOf('молот') !== -1) {
        return pickVariant(['merc_hammer_knight', 'knight_01', 'knight_02'], unit);
      }
      if (unit.isLord || roleStr.indexOf('капітан') !== -1 || roleStr.indexOf('воєвод') !== -1 || roleStr.indexOf('голова дому') !== -1) {
        return pickVariant(['merc_captain', 'knight_01', 'knight_02'], unit);
      }
      if (roleStr.indexOf('гладіат') !== -1) return 'gladiator_01';
      if (roleStr.indexOf('берсерк') !== -1 || roleStr.indexOf('північ') !== -1 || roleStr.indexOf('нальотчик') !== -1 || roleStr.indexOf('варяг') !== -1 || roleStr.indexOf('сокир') !== -1) {
        return pickVariant(['merc_axeman', 'huskarl_01'], unit);
      }
      if (roleStr.indexOf('лицар') !== -1 || roleStr.indexOf('гвард') !== -1 || roleStr.indexOf('латн') !== -1 || unit.rank === 'veteran') {
        return pickVariant(['merc_captain', 'merc_hammer_knight', 'knight_01', 'knight_02'], unit);
      }
      if (roleStr.indexOf('ополч') !== -1 || roleStr.indexOf('селян') !== -1 || roleStr.indexOf('списонос') !== -1 || roleStr.indexOf('ратник') !== -1 || roleStr.indexOf('стражник') !== -1 || roleStr.indexOf('сержант') !== -1) {
        return pickVariant(['merc_sergeant', 'militia_01'], unit);
      }
      if (roleStr.indexOf('дуелянт') !== -1 || roleStr.indexOf('мечник') !== -1 || roleStr.indexOf('дарко') !== -1) {
        return pickVariant(['merc_duelist', 'merc_sergeant', 'merc_captain'], unit);
      }
      if (unit.isPlayerSide === false) {
        return pickVariant(['bandit_01', 'bandit_02'], unit);
      }
      return pickVariant(['merc_sergeant', 'merc_duelist', 'merc_axeman', 'merc_captain', 'merc_halberdier', 'knight_01', 'militia_01'], unit);
    }

    return null;
  }

  function getVariantCandidatesForUnit(unit, preferLocalLoaded) {
    if (!unit) return [];
    var gen = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
      ? DG.Portrait.normalizeGender(unit)
      : (unit.gender === 'female' ? 'female' : 'male');
    var sc = unit.specialClass || '';
    var race = unit.race || '';
    var origPinned = unit.unitVariantKey;
    unit.unitVariantKey = null;
    var primary = getUnitVariantKey(unit);
    unit.unitVariantKey = origPinned;

    var pool = [];
    function pushUnique(k) {
      if (k && UNIT_VARIANT_PATHS[k] && pool.indexOf(k) === -1) pool.push(k);
    }
    if (origPinned && isVariantCompatibleWithUnit(origPinned, unit)) pushUnique(origPinned);
    if (primary) pushUnique(primary);

    if (unit.isZombie || unit.undeadKind === 'zombie') {
      ['zombie_01', 'zombie_02', 'skel_01'].forEach(pushUnique);
    } else if (unit.isSkeleton || unit.undeadKind === 'skeleton') {
      ['skel_01', 'skel_02'].forEach(pushUnique);
    } else if (unit.isVampire || sc === 'vampire' || unit.curse === 'vampire') {
      if (gen === 'female') {
        ['fem_vampire_01', 'vamp_04'].forEach(pushUnique);
      } else {
        ['vamp_01', 'vamp_02', 'vamp_03', 'vamp_06', 'vamp_07', 'vamp_08', 'vamp_09', 'vamp_fledgling_01'].forEach(pushUnique);
      }
    } else if (unit.isWerewolf || sc === 'werewolf' || unit.curse === 'werewolf') {
      if (unit.werewolfBeastMode) {
        ['wolf_01', 'wolf_02', 'wolf_03', 'wolf_04', 'wolf_05', 'wolf_06', 'wolf_07', 'wolf_08', 'wolf_09', 'wolf_alpha_01', 'beast_wolf_01'].forEach(pushUnique);
      } else if (gen === 'female') {
        FEMALE_HUMAN_VARIANTS.forEach(pushUnique);
      } else {
        ['merc_axeman', 'huskarl_01', 'ulf_01', 'ulf_02', 'bandit_01', 'merc_sergeant', 'merc_duelist', 'knight_01', 'knight_02'].forEach(pushUnique);
      }
    } else if (unit.isBeast) {
      ['beast_wolf_01', 'wolf_alpha_01', 'beast_wolf_02', 'beast_hound_01', 'beast_ghoul_01', 'beast_ghoul_02'].forEach(pushUnique);
    } else if (race === 'dwarf') {
      ['dwarf_01', 'dwarf_02', 'dwarf_03', 'dwarf_04', 'dwarf_05'].forEach(pushUnique);
    } else if (race === 'elf') {
      ['elf_01', 'elf_02', 'elf_03', 'elf_04'].forEach(pushUnique);
    } else if (unit.isOrc || race === 'orc') {
      ['orc_01', 'orc_02', 'orc_03', 'orc_04', 'orc_05', 'orc_06'].forEach(pushUnique);
    } else if (sc === 'plague_doctor') {
      ['plague_01', 'necro_01'].forEach(pushUnique);
    } else if (sc === 'cursed_knight') {
      ['ck_01', 'knight_01'].forEach(pushUnique);
    } else if (sc === 'leshy' || race === 'leshy') {
      ['leshy_01', 'leshy_02', 'elf_01'].forEach(pushUnique);
    } else if (unit.isNecromancer || sc === 'necromancer') {
      ['necro_01', 'necro_02'].forEach(pushUnique);
    } else if (unit.isWitch || sc === 'witch') {
      ['witch_01', 'witch_02', 'necro_01', 'fem_vampire_01'].forEach(pushUnique);
    } else if (unit.isThrall) {
      ['thrall_01', 'thrall_cultist_01'].forEach(pushUnique);
    } else if (gen === 'female') {
      FEMALE_HUMAN_VARIANTS.forEach(pushUnique);
    } else {
      var roleL = String(unit.role || unit.name || '').toLowerCase();
      var wepObj = (unit.weaponId && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[unit.weaponId]) || null;
      if ((wepObj && wepObj.isRanged) || roleL.indexOf('луч') !== -1 || roleL.indexOf('арбал') !== -1 || roleL.indexOf('стріл') !== -1 || roleL.indexOf('мислив') !== -1 || roleL.indexOf('слідоп') !== -1 || roleL.indexOf('розвід') !== -1) {
        ['archer_01', 'merc_scout', 'merc_crossbow', 'crossbow_01'].forEach(pushUnique);
      } else if (unit.isPlayerSide === false && (roleL.indexOf('розбійн') !== -1 || roleL.indexOf('бандит') !== -1 || roleL.indexOf('мародер') !== -1 || roleL.indexOf('нальот') !== -1 || roleL.indexOf('дезерт') !== -1 || roleL.indexOf('сокир') !== -1)) {
        ['bandit_01', 'bandit_02', 'merc_axeman', 'merc_sergeant'].forEach(pushUnique);
      } else if (unit.isLord || roleL.indexOf('лицар') !== -1 || roleL.indexOf('латн') !== -1 || roleL.indexOf('гвард') !== -1 || roleL.indexOf('інквіз') !== -1 || roleL.indexOf('паладин') !== -1 || unit.rank === 'veteran') {
        ['knight_01', 'merc_duelist', 'merc_sergeant'].forEach(pushUnique);
      }
      MALE_HUMAN_PACK_VARIANTS.forEach(pushUnique);
      ['knight_01', 'merc_sergeant', 'merc_duelist', 'bandit_01', 'archer_01'].forEach(pushUnique);
    }

    if (preferLocalLoaded) {
      var loadedFirst = pool.filter(function (k) {
        var p = UNIT_VARIANT_PATHS[k];
        return Boolean(p && isTransparentFigurineSrc(p) && ((p.indexOf('blob:') === 0) || isLoaded('uvar_' + k)));
      });
      if (loadedFirst.length) return loadedFirst;
    }
    return pool;
  }

  function assignUniqueSquadSprites(units, opts) {
    if (!Array.isArray(units) || !units.length) return;
    var options = opts || {};
    var packActive = Boolean(localPackStatus && localPackStatus.mounted);
    var usedKeys = {};
    var usedPaths = {};
    var usedBuiltinPaths = {};

    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      if (!u || u.isZombie || u.isOrcTitan || u.isArchlich || u.isCursedKing || u.isBloodPatriarch || u.isBatteringRam) continue;
      var gen = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
        ? DG.Portrait.normalizeGender(u)
        : (u.gender === 'female' ? 'female' : 'male');

      var candidates = getVariantCandidatesForUnit(u, true);
      var chosenKey = null;
      for (var ci = 0; ci < candidates.length; ci++) {
        var ck = candidates[ci];
        var cPath = UNIT_VARIANT_PATHS[ck] || '';
        if (!usedKeys[ck] && (!cPath || !usedPaths[cPath])) {
          chosenKey = ck;
          break;
        }
      }
      if (!chosenKey && candidates.length) {
        chosenKey = candidates[i % candidates.length];
      }
      if (chosenKey) {
        u.unitVariantKey = chosenKey;
        usedKeys[chosenKey] = true;
        if (UNIT_VARIANT_PATHS[chosenKey]) usedPaths[UNIT_VARIANT_PATHS[chosenKey]] = true;
      }

      // Анти-дубль вбудованих портретів для чоловіків, коли локальний PNG-пак НЕ підключений
      if (!packActive && gen === 'male' && (!u.race || u.race === 'human') && !getSupernaturalKind(u) && !u.isBeast && !u.isThrall) {
        var curBp = u.builtinPortraitPath;
        if (!curBp || usedBuiltinPaths[curBp]) {
          var prevBp = u.builtinPortraitPath;
          u.builtinPortraitPath = null;
          var naturalBp = resolveUnifiedCombatPortraitPath(u);
          u.builtinPortraitPath = prevBp;
          var bpCandidates = [naturalBp].concat(MALE_BUILTIN_PORTRAIT_POOL);
          var pickedBp = null;
          for (var bi = 0; bi < bpCandidates.length; bi++) {
            var bp = bpCandidates[bi];
            if (bp && !usedBuiltinPaths[bp]) {
              pickedBp = bp;
              break;
            }
          }
          u.builtinPortraitPath = pickedBp || naturalBp;
        }
        if (u.builtinPortraitPath) usedBuiltinPaths[u.builtinPortraitPath] = true;
      } else if (packActive && u.builtinPortraitPath && options.clearBuiltinOnPack) {
        delete u.builtinPortraitPath;
      }
    }
  }

  function assignUniqueWarbandSprites(state) {
    if (!state) return;
    var combined = [];
    var seenIds = {};
    function pushList(list) {
      if (!Array.isArray(list)) return;
      for (var i = 0; i < list.length; i++) {
        var f = list[i];
        if (!f) continue;
        var fid = f.id || ('idx_' + combined.length);
        if (seenIds[fid]) continue;
        seenIds[fid] = true;
        combined.push(f);
      }
    }
    pushList(state.roster);
    pushList(state.reserve);
    pushList(state.dynastyPool);
    assignUniqueSquadSprites(combined, { clearBuiltinOnPack: false });
  }

  function getUnitSpritePath(unit) {
    if (unit && unit.isCompanion) {
      var ck = (unit.companionType && EXTRA_PATHS[unit.companionType]) ? unit.companionType : 'war_hound';
      if (isLoaded(ck)) return EXTRA_PATHS[ck];
      return 'assets/units/beast_wolf_01.png';
    }
    var enemySlot = getEnemyArtSlotKey(unit);
    if (enemySlot && isLoaded('enemy_slot_' + enemySlot)) {
      return ENEMY_ART_SLOTS[enemySlot];
    }
    var varKey = getUnitVariantKey(unit);
    if (varKey && UNIT_VARIANT_PATHS[varKey]) {
      var vp = UNIT_VARIANT_PATHS[varKey];
      if (isTransparentFigurineSrc(vp) && (isLoaded('uvar_' + varKey) || isShippedOrMountedImg(vp))) {
        return vp;
      }
    }
    var candList = getVariantCandidatesForUnit(unit, false);
    for (var ci = 0; ci < candList.length; ci++) {
      var cp = UNIT_VARIANT_PATHS[candList[ci]];
      if (cp && isTransparentFigurineSrc(cp) && (isLoaded('uvar_' + candList[ci]) || isShippedOrMountedImg(cp))) {
        return cp;
      }
    }
    var key = getUnitSpriteKey(unit);
    var p = getPath(key);
    if (p && isShippedOrMountedImg(p)) return p;
    if (key === 'enemy_witch') return 'assets/units/witch_01.png';
    if (key === 'enemy_necromancer') return 'assets/units/necro_01.png';
    if (key === 'enemy_vampire' || key === 'enemy_feral_vampire') return 'assets/units/vamp_fledgling_01.png';
    if (key === 'enemy_zombie') return 'assets/units/zombie_01.png';
    if (key === 'enemy_skeleton') return 'assets/units/skel_01.png';
    if (key === 'enemy_werewolf') return 'assets/units/wolf_alpha_01.png';
    if (key === 'enemy_orc') return 'assets/units/orc_01.png';
    if (key === 'enemy_beast') return 'assets/units/beast_wolf_01.png';
    if (key === 'enemy_thrall') return 'assets/units/thrall_cultist_01.png';
    return 'assets/units/bandit_01.png';
  }

  function getUnitImage(unit) {
    if (unit && unit.isCompanion) {
      var compKey = unit.companionType || 'war_hound';
      var compImg = (EXTRA_PATHS[compKey] && getImage(compKey)) || getImage('war_hound') || getImage('uvar_beast_hound_01') || getImage('uvar_beast_wolf_01') || getImage('enemy_beast');
      if (compImg) return compImg;
    }
    var enemySlot = getEnemyArtSlotKey(unit);
    if (enemySlot && isLoaded('enemy_slot_' + enemySlot)) {
      return getImage('enemy_slot_' + enemySlot);
    }
    var varKey = getUnitVariantKey(unit);
    if (varKey && UNIT_VARIANT_PATHS[varKey] && isTransparentFigurineSrc(UNIT_VARIANT_PATHS[varKey]) && isLoaded('uvar_' + varKey)) {
      return getImage('uvar_' + varKey);
    }
    var candList = getVariantCandidatesForUnit(unit, true);
    for (var ci = 0; ci < candList.length; ci++) {
      var ck = candList[ci];
      if (UNIT_VARIANT_PATHS[ck] && isTransparentFigurineSrc(UNIT_VARIANT_PATHS[ck]) && isLoaded('uvar_' + ck)) {
        return getImage('uvar_' + ck);
      }
    }
    var key = getUnitSpriteKey(unit);
    var img = getImage(key);
    if (img) return img;
    if (key === 'enemy_witch') return getImage('uvar_witch_01') || getImage('uvar_necro_01');
    if (key === 'enemy_necromancer') return getImage('uvar_necro_01') || getImage('uvar_skel_01');
    if (key === 'enemy_vampire' || key === 'enemy_feral_vampire') return getImage('uvar_vamp_fledgling_01') || getImage('uvar_fem_vampire_01');
    if (key === 'enemy_zombie') return getImage('uvar_zombie_01') || getImage('uvar_skel_01');
    if (key === 'enemy_skeleton') return getImage('uvar_skel_01') || getImage('uvar_zombie_01');
    if (key === 'enemy_werewolf') return getImage('uvar_wolf_alpha_01') || getImage('uvar_beast_wolf_01');
    if (key === 'enemy_orc') return getImage('uvar_orc_01') || getImage('uvar_orc_02');
    if (key === 'enemy_beast') return getImage('uvar_beast_wolf_01') || getImage('uvar_wolf_alpha_01');
    if (key === 'enemy_thrall') return getImage('uvar_thrall_cultist_01') || getImage('uvar_bandit_01');
    return getImage('uvar_bandit_01') || getImage('uvar_merc_sergeant') || getImage('uvar_knight_01') || null;
  }

  function isModularFighter(unit) {
    if (!unit) return false;
    if (unit.isCompanion) return false;
    if (unit.isBatteringRam || unit.isOrc || unit.isOrcTitan || (unit.isBeast && !unit.isWerewolf)) return false;
    if (unit.isUndead || unit.isVampire || unit.isBloodPatriarch || unit.isWitch || unit.isArchlich || unit.isCursedKing || unit.isNecromancer || unit.isThrall || unit.isWerewolf) {
      return false;
    }
    return Boolean(unit.isPlayerSide !== false || unit.equipment || unit.specialClass);
  }

  function isLayeredCompositeUnit(unit) {
    if (!unit) return false;
    if (unit.isCompanion) return false;
    if (unit.isBatteringRam || unit.isOrc || unit.isOrcTitan) return false;
    if (unit.isBeast && !unit.isWerewolf && unit.specialClass !== 'werewolf' && unit.curse !== 'werewolf') return false;
    return true;
  }

  function getSupernaturalKind(unit) {
    if (!unit) return null;
    var sc = unit.specialClass || '';
    if (unit.isWerewolf || sc === 'werewolf' || unit.curse === 'werewolf') {
      return (unit.werewolfBeastMode || (unit.isWerewolf && unit.isPlayerSide === false))
        ? 'werewolf_beast'
        : 'werewolf_human';
    }
    if (unit.isVampire || unit.isBloodPatriarch || sc === 'vampire' || unit.curse === 'vampire') return 'vampire';
    if (unit.isWitch || sc === 'witch') return 'witch';
    if (unit.isNecromancer || unit.isArchlich || sc === 'necromancer') return 'necromancer';
    if (unit.isZombie || unit.isSkeleton || unit.undeadKind === 'zombie' || unit.isUndead) return 'zombie';
    if (sc === 'dhampir' || unit.isInquisitor) return 'dhampir';
    if (sc === 'cursed_knight' || unit.isCursedKing) return 'cursed_knight';
    if (sc === 'leshy') return 'leshy';
    if (sc === 'plague_doctor') return 'plague_doctor';
    if (sc === 'ulfhednar') return 'ulfhednar';
    return null;
  }

  function resolveUnitAppearance(unit) {
    var ap = (unit && unit.appearance) || {};
    var dna = (unit && unit.dna) || {};
    var kind = getSupernaturalKind(unit);
    var defaultSkin = 'light';
    if (kind === 'zombie' || kind === 'necromancer') defaultSkin = 'corpse_grey';
    else if (kind === 'vampire' || kind === 'dhampir') defaultSkin = 'pale';
    else if (kind === 'leshy') defaultSkin = 'olive';
    return {
      skinTone: ap.skinTone || defaultSkin,
      heightScale: typeof ap.heightScale === 'number' ? ap.heightScale : 1.0,
      bodyType: ap.bodyType || 'average',
      hairStyle: ap.hairStyle != null ? ap.hairStyle : (dna.hairStyle != null ? dna.hairStyle : 1),
      beardStyle: ap.beardStyle != null ? ap.beardStyle : (dna.beardStyle != null ? dna.beardStyle : 0),
      hairColor: ap.hairColor != null ? ap.hairColor : (dna.hairIdx != null ? dna.hairIdx : 0),
      scarIndex: ap.scarIndex != null ? ap.scarIndex : ((unit && Array.isArray(unit.injuries) && unit.injuries.length > 0) ? 1 : 0)
    };
  }

  function getFighterLayers(unit) {
    var eq = (unit && unit.equipment) || {};
    var items = (DG.Data && DG.Data.ITEMS) ? DG.Data.ITEMS : {};
    var hasEqArmorProp = Object.prototype.hasOwnProperty.call(eq, 'armor');
    var hasEqHelmProp = Object.prototype.hasOwnProperty.call(eq, 'helmet');
    var hasEqWepProp = Object.prototype.hasOwnProperty.call(eq, 'weapon');
    var hasEqShProp = Object.prototype.hasOwnProperty.call(eq, 'shield');

    var arId = hasEqArmorProp ? eq.armor : (unit.armorId || null);
    var hlId = hasEqHelmProp ? eq.helmet : (unit.helmetId || null);
    var wpId = hasEqWepProp ? eq.weapon : (unit.weaponId || null);
    var shId = hasEqShProp ? eq.shield : (unit.shieldId || null);

    var arItem = arId ? items[arId] : null;
    var hlItem = hlId ? items[hlId] : null;
    var wpItem = wpId ? items[wpId] : null;
    var shItem = shId ? items[shId] : null;

    var supKind = getSupernaturalKind(unit);
    var isBeast = supKind === 'werewolf_beast';

    // Шар 2: Броня (null = тільки базове тіло body_base.png)
    var armorKey = null;
    var arVis = arItem ? arItem.visual : (hasEqArmorProp ? null : (unit.armorVisual && unit.armorVisual !== 'tunic' ? unit.armorVisual : null));
    if (arId || arVis) {
      var arStr = String((arId || '') + ' ' + (arVis || '')).toLowerCase();
      if (arVis === 'robe' || arStr.indexOf('robe') !== -1 || arStr.indexOf('cultist') !== -1 || arStr.indexOf('necro') !== -1) {
        armorKey = 'armor_robe';
      } else if (arVis === 'plate' || arStr.indexOf('plate') !== -1 || (arItem && arItem.isRelic && arItem.slot === 'armor')) {
        armorKey = 'armor_plate';
      } else if (arVis === 'chainmail' || arStr.indexOf('chain') !== -1 || arStr.indexOf('mail') !== -1) {
        armorKey = 'armor_chainmail';
      } else {
        armorKey = 'armor_leather';
      }
    } else if (supKind === 'necromancer' || supKind === 'witch') {
      armorKey = 'armor_robe';
    } else if (supKind === 'cursed_knight') {
      armorKey = 'armor_plate';
    }

    // Шар 3: Шолом (null = відкрита голова, видно волосся/бороду та шрами)
    var helmKey = null;
    var hlVis = hlItem ? hlItem.visual : (hasEqHelmProp ? null : unit.helmVisual);
    if (!isBeast && (hlId || hlVis)) {
      var hlStr = String((hlId || '') + ' ' + (hlVis || '')).toLowerCase();
      if (hlVis === 'greathelm' || hlStr.indexOf('great') !== -1 || hlStr.indexOf('crown') !== -1 || hlStr.indexOf('sallet') !== -1) {
        helmKey = 'helm_great';
      } else if (hlVis === 'kettle' || hlVis === 'nasal' || hlStr.indexOf('nasal') !== -1 || hlStr.indexOf('kettle') !== -1 || hlStr.indexOf('coif') !== -1 || hlStr.indexOf('iron') !== -1) {
        helmKey = 'helm_nasal';
      } else {
        helmKey = 'helm_hood';
      }
    }

    // Шар 4a: Зброя (вовкулака у звіриній формі б'ється пазурами!)
    var wepKey = null;
    if (!isBeast && wpId && wpId !== 'fists') {
      var wCls = (wpItem && wpItem.weaponClass) || '';
      var wVis = (wpItem && wpItem.visual) || String(wpId);
      var wStr = (wCls + ' ' + wVis + ' ' + wpId).toLowerCase();
      if ((wpItem && wpItem.isFirearm) || wStr.indexOf('handgonne') !== -1 || wStr.indexOf('gun') !== -1) {
        wepKey = 'wep_gun';
      } else if (wStr.indexOf('crossbow') !== -1) {
        wepKey = 'wep_crossbow';
      } else if (wStr.indexOf('bow') !== -1) {
        wepKey = 'wep_bow';
      } else if (wStr.indexOf('hammer') !== -1 || wStr.indexOf('mace') !== -1 || wStr.indexOf('maul') !== -1 || wStr.indexOf('club') !== -1) {
        wepKey = 'wep_hammer';
      } else if (wStr.indexOf('axe') !== -1 || wStr.indexOf('halberd') !== -1) {
        wepKey = 'wep_axe';
      } else if (wStr.indexOf('spear') !== -1 || wStr.indexOf('pike') !== -1 || wStr.indexOf('pole') !== -1) {
        wepKey = 'wep_spear';
      } else {
        wepKey = 'wep_sword';
      }
    }

    // Шар 4b: Щит
    var shieldKey = null;
    if (!isBeast && shId) {
      var sVis = (shItem && shItem.visual) || String(shId);
      var sStr = (sVis + ' ' + shId).toLowerCase();
      if (sStr.indexOf('tower') !== -1 || sStr.indexOf('pavise') !== -1 || sStr.indexOf('oath') !== -1) {
        shieldKey = 'shield_tower';
      } else if (sStr.indexOf('heater') !== -1 || sStr.indexOf('kite') !== -1 || sStr.indexOf('knight') !== -1 || (shItem && shItem.isBanner)) {
        shieldKey = 'shield_kite';
      } else {
        shieldKey = 'shield_wood';
      }
    }

    return {
      body: 'body_base',
      armor: armorKey,
      helmet: helmKey,
      weapon: wepKey,
      shield: shieldKey,
      showHairAndScars: !helmKey && !isBeast,
      supernaturalKind: supKind,
      appearance: resolveUnitAppearance(unit)
    };
  }

  var HAIR_COLORS = ['#2b1d15', '#4c301c', '#744b29', '#997442', '#17151b', '#752a1b'];
  var SKIN_HEX = {
    pale: '#e5d4c8',
    light: '#d8b798',
    tanned: '#b98b62',
    olive: '#9e7c56',
    corpse_grey: '#83947a'
  };

  function drawProceduralBodyBase(ctx, unit, ap, kind, x, y, w, h) {
    var skin = SKIN_HEX[ap.skinTone] || SKIN_HEX.light;
    var cx = x + w * 0.50;
    ctx.save();
    if (kind === 'werewolf_beast') {
      // Вовча грудна клітка з темним хутром
      ctx.fillStyle = '#38302c';
      ctx.beginPath();
      ctx.ellipse(cx, y + h * 0.62, w * 0.31, h * 0.30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1715';
      ctx.lineWidth = Math.max(1.5, w * 0.024);
      ctx.stroke();
      // Світліше хутро на грудях
      ctx.fillStyle = '#574c45';
      ctx.beginPath();
      ctx.ellipse(cx, y + h * 0.60, w * 0.16, h * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'leshy') {
      ctx.fillStyle = '#4a3a26';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx - w * 0.22, y + h * 0.36, w * 0.44, h * 0.54, 6) : ctx.fillRect(cx - w * 0.22, y + h * 0.36, w * 0.44, h * 0.54);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx, y + h * 0.24, w * 0.12, h * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      var hunchY = (kind === 'zombie' || kind === 'witch') ? h * 0.04 : 0;
      // Голова + шия + тулуб (як база або легкий шкіряний відтінок)
      ctx.fillStyle = kind === 'vampire' ? '#2c1016' : (kind === 'ulfhednar' ? skin : '#c9c1b0');
      ctx.beginPath();
      ctx.ellipse(cx, y + h * 0.64 + hunchY, w * 0.24, h * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#241e19';
      ctx.lineWidth = Math.max(1.2, w * 0.02);
      ctx.stroke();

      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx, y + h * 0.24 + hunchY, w * 0.125, h * 0.135, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (kind === 'zombie') {
        // Оголені ребра та рани на трупі
        ctx.strokeStyle = '#5c2626';
        ctx.lineWidth = Math.max(1.2, w * 0.022);
        for (var rib = 0; rib < 3; rib++) {
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.11, y + h * (0.50 + rib * 0.07));
          ctx.lineTo(cx + w * 0.08, y + h * (0.52 + rib * 0.07));
          ctx.stroke();
        }
      } else if (kind === 'ulfhednar') {
        // Бойова синя фарба на торсі
        ctx.strokeStyle = '#4c7cb8';
        ctx.lineWidth = Math.max(1.5, w * 0.025);
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.14, y + h * 0.45);
        ctx.lineTo(cx + w * 0.12, y + h * 0.72);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFaceDetailsOnCanvas(ctx, unit, x, y, w, h, layers) {
    if (!unit) return;
    var ap = (layers && layers.appearance) || resolveUnitAppearance(unit);
    var kind = (layers && layers.supernaturalKind) || getSupernaturalKind(unit);
    var hairCol = ((unit.age || 25) >= 55) ? '#9aa0a8' : HAIR_COLORS[ap.hairColor % HAIR_COLORS.length];
    var cx = x + w * 0.50;
    var hy = y + h * 0.14 + ((kind === 'zombie' || kind === 'witch') ? h * 0.04 : 0);
    var hw = w * 0.22;
    var hh = h * 0.22;

    ctx.save();
    // Надприродні очі / обличчя
    if (kind === 'vampire') {
      // Червоний багряний комір
      ctx.fillStyle = '#6b121c';
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.75, hy + hh * 0.75);
      ctx.lineTo(cx - hw * 0.95, hy + hh * 0.22);
      ctx.lineTo(cx, hy + hh * 1.0);
      ctx.lineTo(cx + hw * 0.95, hy + hh * 0.22);
      ctx.lineTo(cx + hw * 0.75, hy + hh * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff2838';
      ctx.fillRect(cx - hw * 0.22, hy + hh * 0.42, hw * 0.14, hh * 0.09);
      ctx.fillRect(cx + hw * 0.08, hy + hh * 0.42, hw * 0.14, hh * 0.09);
    } else if (kind === 'werewolf_human') {
      ctx.fillStyle = '#f5c238';
      ctx.fillRect(cx - hw * 0.22, hy + hh * 0.42, hw * 0.14, hh * 0.09);
      ctx.fillRect(cx + hw * 0.08, hy + hh * 0.42, hw * 0.14, hh * 0.09);
    } else if (kind === 'zombie') {
      ctx.fillStyle = '#a8e688';
      ctx.fillRect(cx - hw * 0.22, hy + hh * 0.44, hw * 0.12, hh * 0.08);
      ctx.fillRect(cx + hw * 0.10, hy + hh * 0.44, hw * 0.12, hh * 0.08);
    } else if (kind === 'necromancer') {
      ctx.fillStyle = '#40e898';
      ctx.fillRect(cx - hw * 0.22, hy + hh * 0.42, hw * 0.13, hh * 0.08);
      ctx.fillRect(cx + hw * 0.09, hy + hh * 0.42, hw * 0.13, hh * 0.08);
    }

    // 8 стилів волосся (0 = лисий)
    var hs = ap.hairStyle % 9;
    if (layers && layers.showHairAndScars && hs > 0) {
      ctx.fillStyle = kind === 'witch' ? '#7a7e86' : hairCol;
      if (hs === 1 || hs === 2) {
        ctx.beginPath();
        ctx.ellipse(cx, hy + hh * 0.10, hw * (hs === 2 ? 0.62 : 0.54), hh * 0.26, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else if (hs === 3 || hs === 4) {
        ctx.beginPath();
        ctx.ellipse(cx, hy + hh * 0.14, hw * 0.58, hh * 0.30, 0, Math.PI * 0.85, Math.PI * 2.15);
        ctx.fill();
        ctx.fillRect(cx - hw * 0.55, hy + hh * 0.18, hw * 0.16, hh * (hs === 4 ? 0.85 : 0.52));
        ctx.fillRect(cx + hw * 0.39, hy + hh * 0.18, hw * 0.16, hh * (hs === 4 ? 0.85 : 0.52));
      } else if (hs === 5) {
        // Чуб / козацький оселедець
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.12, hy - hh * 0.05);
        ctx.quadraticCurveTo(cx + hw * 0.48, hy + hh * 0.05, cx + hw * 0.44, hy + hh * 0.46);
        ctx.lineTo(cx + hw * 0.22, hy + hh * 0.28);
        ctx.closePath();
        ctx.fill();
      } else if (hs === 6) {
        // Скуйовджене (відьма / вовкулака)
        ctx.beginPath();
        ctx.arc(cx, hy + hh * 0.16, hw * 0.56, Math.PI * 0.8, Math.PI * 2.2);
        ctx.fill();
        ctx.fillRect(cx - hw * 0.56, hy + hh * 0.20, hw * 0.18, hh * 0.95);
        ctx.fillRect(cx + hw * 0.38, hy + hh * 0.20, hw * 0.18, hh * 0.95);
      } else {
        // Коротка зачіска / проділ
        ctx.beginPath();
        ctx.ellipse(cx, hy + hh * 0.12, hw * 0.52, hh * 0.24, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7 стилів бороди (0 = гладко поголений)
    var bs = ap.beardStyle % 8;
    if (layers && layers.showHairAndScars && (bs > 0 || kind === 'werewolf_human')) {
      ctx.fillStyle = hairCol;
      if (bs === 1 || bs === 2) {
        ctx.beginPath();
        ctx.ellipse(cx, hy + hh * 0.72, hw * 0.36, hh * (bs === 2 ? 0.38 : 0.24), 0, 0, Math.PI);
        ctx.fill();
      } else if (bs === 3 || bs === 4) {
        // Густа борода клином / північна
        ctx.beginPath();
        ctx.moveTo(cx - hw * 0.42, hy + hh * 0.56);
        ctx.lineTo(cx + hw * 0.42, hy + hh * 0.56);
        ctx.lineTo(cx, hy + hh * (bs === 4 ? 1.25 : 1.02));
        ctx.closePath();
        ctx.fill();
      } else if (bs === 5 || kind === 'werewolf_human') {
        // Густі бакенбарди
        ctx.fillRect(cx - hw * 0.46, hy + hh * 0.40, hw * 0.16, hh * 0.42);
        ctx.fillRect(cx + hw * 0.30, hy + hh * 0.40, hw * 0.16, hh * 0.42);
      } else {
        // Вуса й борідка
        ctx.fillRect(cx - hw * 0.34, hy + hh * 0.54, hw * 0.68, hh * 0.10);
        ctx.beginPath();
        ctx.ellipse(cx, hy + hh * 0.78, hw * 0.22, hh * 0.22, 0, 0, Math.PI);
        ctx.fill();
      }
    }

    // 4 типи шрамів на обличчі (scarIndex 1..4)
    var sci = ap.scarIndex || 0;
    if (layers && layers.showHairAndScars && sci > 0) {
      ctx.strokeStyle = '#a32828';
      ctx.lineWidth = Math.max(1.3, w * 0.022);
      ctx.beginPath();
      if (sci === 1) {
        ctx.moveTo(cx - hw * 0.26, hy + hh * 0.30);
        ctx.lineTo(cx + hw * 0.12, hy + hh * 0.68);
      } else if (sci === 2) {
        ctx.moveTo(cx + hw * 0.18, hy + hh * 0.22);
        ctx.lineTo(cx + hw * 0.24, hy + hh * 0.72);
      } else if (sci === 3) {
        ctx.moveTo(cx - hw * 0.28, hy + hh * 0.48);
        ctx.lineTo(cx + hw * 0.26, hy + hh * 0.42);
      } else {
        ctx.moveTo(cx - hw * 0.24, hy + hh * 0.28);
        ctx.lineTo(cx + hw * 0.08, hy + hh * 0.62);
        ctx.moveTo(cx + hw * 0.08, hy + hh * 0.28);
        ctx.lineTo(cx - hw * 0.24, hy + hh * 0.62);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSupernaturalOverlays(ctx, unit, kind, layers, x, y, w, h) {
    if (!kind) return;
    var cx = x + w * 0.50;
    ctx.save();
    if (kind === 'werewolf_beast') {
      // Шар 2: порвані залишки броні на тулубі
      if (layers.armor) {
        ctx.fillStyle = '#4e3927';
        ctx.fillRect(cx - w * 0.18, y + h * 0.52, w * 0.36, h * 0.16);
      }
      // Шар 3: вовча голова, гострі вуха та паща
      ctx.fillStyle = '#332b27';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.16, y + h * 0.22);
      ctx.lineTo(cx - w * 0.21, y + h * 0.02);
      ctx.lineTo(cx - w * 0.06, y + h * 0.13);
      ctx.lineTo(cx + w * 0.06, y + h * 0.13);
      ctx.lineTo(cx + w * 0.21, y + h * 0.02);
      ctx.lineTo(cx + w * 0.16, y + h * 0.22);
      ctx.ellipse(cx, y + h * 0.24, w * 0.16, h * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Морда вперед та ікла
      ctx.fillStyle = '#473d38';
      ctx.beginPath();
      ctx.moveTo(cx, y + h * 0.22);
      ctx.lineTo(cx + w * 0.22, y + h * 0.26);
      ctx.lineTo(cx + w * 0.08, y + h * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffaa28';
      ctx.fillRect(cx - w * 0.04, y + h * 0.20, w * 0.05, h * 0.04);
      ctx.fillRect(cx + w * 0.05, y + h * 0.20, w * 0.05, h * 0.04);
      // Шар 4: криваві пазурі замість зброї
      ctx.strokeStyle = '#c8c8d0';
      ctx.lineWidth = Math.max(1.6, w * 0.026);
      for (var cl = 0; cl < 3; cl++) {
        ctx.beginPath();
        ctx.moveTo(cx + w * 0.22, y + h * (0.56 + cl * 0.05));
        ctx.lineTo(cx + w * 0.40, y + h * (0.48 + cl * 0.06));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.22, y + h * (0.58 + cl * 0.05));
        ctx.lineTo(cx - w * 0.38, y + h * (0.52 + cl * 0.06));
        ctx.stroke();
      }
    } else if (kind === 'cursed_knight') {
      // Темні руни на грудях та рогатий шолом з вогняними очима
      ctx.strokeStyle = '#d93829';
      ctx.lineWidth = Math.max(1.4, w * 0.022);
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.10, y + h * 0.50);
      ctx.lineTo(cx, y + h * 0.68);
      ctx.lineTo(cx + w * 0.10, y + h * 0.50);
      ctx.stroke();
      if (!layers.helmet) {
        ctx.fillStyle = '#242228';
        ctx.fillRect(cx - w * 0.13, y + h * 0.10, w * 0.26, h * 0.22);
      }
      ctx.fillStyle = '#ff4a2a';
      ctx.fillRect(cx - w * 0.07, y + h * 0.19, w * 0.05, h * 0.03);
      ctx.fillRect(cx + w * 0.02, y + h * 0.19, w * 0.05, h * 0.03);
    } else if (kind === 'plague_doctor') {
      // Дзьобаста маска чумного лікаря + алхімічний пояс
      ctx.fillStyle = '#1f1d1b';
      ctx.beginPath();
      ctx.ellipse(cx, y + h * 0.13, w * 0.20, h * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5c4d3e';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.05, y + h * 0.22);
      ctx.lineTo(cx + w * 0.20, y + h * 0.30);
      ctx.lineTo(cx - w * 0.02, y + h * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#75e8a2';
      ctx.beginPath();
      ctx.arc(cx + w * 0.02, y + h * 0.20, w * 0.04, 0, Math.PI * 2);
      ctx.fill();
      // Пляшечки на поясі
      ctx.fillStyle = '#4ad470';
      ctx.fillRect(cx - w * 0.14, y + h * 0.72, w * 0.06, h * 0.09);
      ctx.fillStyle = '#d98a38';
      ctx.fillRect(cx + w * 0.08, y + h * 0.72, w * 0.06, h * 0.09);
    } else if (kind === 'leshy') {
      // Оленячі роги та зелені лісові очі
      ctx.strokeStyle = '#5e462b';
      ctx.lineWidth = Math.max(1.8, w * 0.028);
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.06, y + h * 0.12);
      ctx.lineTo(cx - w * 0.20, y + h * 0.02);
      ctx.moveTo(cx + w * 0.06, y + h * 0.12);
      ctx.lineTo(cx + w * 0.20, y + h * 0.02);
      ctx.stroke();
      ctx.fillStyle = '#68f278';
      ctx.fillRect(cx - w * 0.06, y + h * 0.22, w * 0.04, h * 0.03);
      ctx.fillRect(cx + w * 0.02, y + h * 0.22, w * 0.04, h * 0.03);
    } else if (kind === 'dhampir') {
      // Широкополий капелюх мисливця + срібний хрест на грудях
      if (!layers.helmet) {
        ctx.fillStyle = '#232028';
        ctx.beginPath();
        ctx.ellipse(cx, y + h * 0.14, w * 0.22, h * 0.045, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - w * 0.11, y + h * 0.05, w * 0.22, h * 0.09);
      }
      ctx.strokeStyle = '#d6e3f0';
      ctx.lineWidth = Math.max(1.4, w * 0.022);
      ctx.beginPath();
      ctx.moveTo(cx, y + h * 0.48);
      ctx.lineTo(cx, y + h * 0.62);
      ctx.moveTo(cx - w * 0.06, y + h * 0.53);
      ctx.lineTo(cx + w * 0.06, y + h * 0.53);
      ctx.stroke();
    } else if (kind === 'ulfhednar') {
      // Вовча шкура на плечах і голові
      ctx.fillStyle = '#6e645c';
      ctx.beginPath();
      ctx.arc(cx, y + h * 0.18, w * 0.16, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.fillStyle = '#574e46';
      ctx.fillRect(cx - w * 0.24, y + h * 0.36, w * 0.48, h * 0.10);
    } else if ((kind === 'witch' || kind === 'necromancer') && !layers.weapon) {
      // Посох із черепом
      ctx.strokeStyle = '#4a3520';
      ctx.lineWidth = Math.max(2, w * 0.03);
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.28, y + h * 0.90);
      ctx.lineTo(cx + w * 0.32, y + h * 0.18);
      ctx.stroke();
      ctx.fillStyle = '#dcd4be';
      ctx.beginPath();
      ctx.arc(cx + w * 0.32, y + h * 0.16, w * 0.065, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function resolveLoadedLayerKey(key) {
    if (!key) return null;
    if (isLoaded(key)) return key;
    if (key === 'armor_plate') return isLoaded('armor_chainmail') ? 'armor_chainmail' : (isLoaded('armor_leather') ? 'armor_leather' : null);
    if (key === 'armor_robe') return isLoaded('armor_leather') ? 'armor_leather' : null;
    if (key === 'helm_hood') return isLoaded('helm_nasal') ? 'helm_nasal' : null;
    if (key === 'wep_axe' || key === 'wep_spear' || key === 'wep_hammer') return isLoaded('wep_sword') ? 'wep_sword' : null;
    if (key === 'wep_gun') return isLoaded('wep_crossbow') ? 'wep_crossbow' : null;
    return null;
  }

  function getClassArtSlotKey(unit) {
    var kind = getSupernaturalKind(unit);
    if (!kind || kind === 'werewolf_human') return null;
    if (kind === 'werewolf_beast') return 'enemy_werewolf';
    if (kind === 'zombie') return (!unit || unit.isPlayerSide === false) ? 'enemy_skeleton' : null;
    return CLASS_ART_SLOTS[kind] ? ('slot_' + kind) : null;
  }

  var zombieCanvasCache = {};

  function getZombieSpriteCanvas(sourceImg, cacheKey) {
    if (!sourceImg) return null;
    var key = 'zmb_' + (cacheKey || sourceImg.src || 'default');
    if (zombieCanvasCache[key]) return zombieCanvasCache[key];
    if (typeof document === 'undefined' || !document.createElement) return sourceImg;
    try {
      var sz = 128;
      var oc = document.createElement('canvas');
      oc.width = sz;
      oc.height = sz;
      var octx = oc.getContext('2d');
      if (!octx) return sourceImg;
      octx.imageSmoothingEnabled = true;

      // 1. Малюємо точну копію живого спрайту з трупною блідістю та попелясто-землистим тоном
      if (octx.filter !== undefined) {
        octx.filter = 'grayscale(0.78) sepia(0.32) hue-rotate(48deg) contrast(1.18) brightness(0.76)';
      }
      octx.drawImage(sourceImg, 0, 0, sz, sz);
      if (octx.filter !== undefined) octx.filter = 'none';

      // 2. Усі ефекти розкладу та темної крові обрізаємо строго по силуету самого воїна (source-atop — жодних зелених кіл!)
      octx.globalCompositeOperation = 'source-atop';

      // Сіро-болотяний трупний відтінок шкіри та обладунків
      octx.fillStyle = 'rgba(84, 108, 78, 0.24)';
      octx.fillRect(0, 0, sz, sz);

      // Потемніння та сліди розкладу знизу й по краях броні
      var decayGrad = octx.createLinearGradient(0, sz * 0.12, 0, sz);
      decayGrad.addColorStop(0, 'rgba(20, 24, 18, 0.08)');
      decayGrad.addColorStop(0.55, 'rgba(34, 24, 20, 0.24)');
      decayGrad.addColorStop(1, 'rgba(12, 16, 12, 0.56)');
      octx.fillStyle = decayGrad;
      octx.fillRect(0, 0, sz, sz);

      // Кілька плям засохлої темної крові й розірваної тканини всередині силуету
      octx.fillStyle = 'rgba(54, 16, 16, 0.42)';
      octx.beginPath();
      octx.ellipse(sz * 0.44, sz * 0.60, sz * 0.08, sz * 0.05, 0.3, 0, Math.PI * 2);
      octx.fill();
      octx.beginPath();
      octx.ellipse(sz * 0.60, sz * 0.48, sz * 0.06, sz * 0.04, -0.4, 0, Math.PI * 2);
      octx.fill();

      // Запалі тіні очниць і дві крихітні моторошні іскри в районі обличчя
      octx.fillStyle = 'rgba(8, 12, 8, 0.72)';
      octx.beginPath();
      octx.ellipse(sz * 0.46, sz * 0.30, 3.2, 2.2, 0, 0, Math.PI * 2);
      octx.ellipse(sz * 0.55, sz * 0.30, 3.2, 2.2, 0, 0, Math.PI * 2);
      octx.fill();
      octx.fillStyle = 'rgba(182, 242, 152, 0.90)';
      octx.beginPath();
      octx.arc(sz * 0.46, sz * 0.30, 1.35, 0, Math.PI * 2);
      octx.arc(sz * 0.55, sz * 0.30, 1.35, 0, Math.PI * 2);
      octx.fill();

      octx.globalCompositeOperation = 'source-over';
      zombieCanvasCache[key] = oc;
      return oc;
    } catch (_e) {
      return sourceImg;
    }
  }

  function getRaisedOriginalArt(unit) {
    var rf = unit && unit.raisedFrom;
    if (!rf) return null;
    if (rf.isOrcTitan && isLoaded('enemy_slot_boss_orc_titan')) return { img: getImage('enemy_slot_boss_orc_titan'), src: ENEMY_ART_SLOTS.boss_orc_titan, key: 'boss_orc_titan', isNecrotic: true };
    if (rf.originalEnemySlot && ENEMY_ART_SLOTS[rf.originalEnemySlot] && isLoaded('enemy_slot_' + rf.originalEnemySlot)) {
      return { img: getImage('enemy_slot_' + rf.originalEnemySlot), src: ENEMY_ART_SLOTS[rf.originalEnemySlot], key: 'es_' + rf.originalEnemySlot, isNecrotic: true };
    }
    if (rf.originalVariantKey && UNIT_VARIANT_PATHS[rf.originalVariantKey] && isLoaded('uvar_' + rf.originalVariantKey)) {
      return { img: getImage('uvar_' + rf.originalVariantKey), src: UNIT_VARIANT_PATHS[rf.originalVariantKey], key: 'uv_' + rf.originalVariantKey, isNecrotic: true };
    }
    var rfProxy = Object.assign({
      id: rf.originalId || rf.id || ('raised_' + (rf.name || 'z')),
      isPlayerSide: false,
      gender: rf.gender || 'male',
      race: rf.race || 'human'
    }, rf);
    var rfVar = getUnitVariantKey(rfProxy);
    if (rfVar && UNIT_VARIANT_PATHS[rfVar] && isLoaded('uvar_' + rfVar)) {
      return { img: getImage('uvar_' + rfVar), src: UNIT_VARIANT_PATHS[rfVar], key: 'uv_' + rfVar, isNecrotic: true };
    }
    if (rf.originalSpriteKey && isLoaded(rf.originalSpriteKey)) {
      return { img: getImage(rf.originalSpriteKey), src: getPath(rf.originalSpriteKey), key: 'sp_' + rf.originalSpriteKey, isNecrotic: true };
    }
    if (rf.isOrc && isLoaded('enemy_orc')) return { img: getImage('enemy_orc'), src: PATHS.enemy_orc, key: 'enemy_orc', isNecrotic: true };
    if (rf.isWerewolf && isLoaded('enemy_werewolf')) return { img: getImage('enemy_werewolf'), src: EXTRA_PATHS.enemy_werewolf, key: 'enemy_werewolf', isNecrotic: true };
    if (rf.isBeast && isLoaded('enemy_beast')) return { img: getImage('enemy_beast'), src: PATHS.enemy_beast, key: 'enemy_beast', isNecrotic: true };
    if (rf.isVampire && isLoaded('enemy_vampire')) return { img: getImage('enemy_vampire'), src: EXTRA_PATHS.enemy_vampire, key: 'enemy_vampire', isNecrotic: true };
    if (rf.isWitch && isLoaded('enemy_witch')) return { img: getImage('enemy_witch'), src: EXTRA_PATHS.enemy_witch, key: 'enemy_witch', isNecrotic: true };
    if (rf.isNecromancer && isLoaded('enemy_necromancer')) return { img: getImage('enemy_necromancer'), src: EXTRA_PATHS.enemy_necromancer, key: 'enemy_necromancer', isNecrotic: true };
    if (rf.isInquisitor && isLoaded('enemy_slot_enemy_inquisitor')) return { img: getImage('enemy_slot_enemy_inquisitor'), src: ENEMY_ART_SLOTS.enemy_inquisitor, key: 'enemy_inquisitor', isNecrotic: true };
    if (rf.specialClass && CLASS_ART_SLOTS[rf.specialClass] && isLoaded('slot_' + rf.specialClass)) {
      return { img: getImage('slot_' + rf.specialClass), src: CLASS_ART_SLOTS[rf.specialClass], key: 'slot_' + rf.specialClass, isNecrotic: true };
    }
    if (DG.Avatar && typeof DG.Avatar.getAvatarImage === 'function') {
      var avImg = DG.Avatar.getAvatarImage(rfProxy, rf.heraldryColor || '#4d3b66');
      if (avImg) return { img: avImg, src: '', key: 'av_' + (rf.originalId || rf.name || 'z'), isNecrotic: true };
    }
    return null;
  }

  function getLoadedClassArtwork(unit) {
    if (unit && unit.isZombie && unit.raisedFrom) {
      var raisedArt = getRaisedOriginalArt(unit);
      if (raisedArt) return raisedArt;
    }
    var enemySlot = getEnemyArtSlotKey(unit);
    if (enemySlot && isLoaded('enemy_slot_' + enemySlot)) {
      return { img: getImage('enemy_slot_' + enemySlot), src: ENEMY_ART_SLOTS[enemySlot], key: enemySlot };
    }

    var kind = getSupernaturalKind(unit);
    var hasIdentity = Boolean(unit && (unit.id || unit.uid || unit.variantIndex != null || unit.race || unit.gender === 'female'));

    // Сумісність зі старими тест-моками звірів/нежиті без id/uid
    var isLegacyMockUndeadOrWolf = !hasIdentity && (kind === 'werewolf_beast' || kind === 'zombie' || Boolean(unit && unit.isSkeleton));
    if (isLegacyMockUndeadOrWolf) {
      if (kind === 'werewolf_beast') {
        if (isLoaded('enemy_werewolf')) return { img: getImage('enemy_werewolf'), src: PATHS.enemy_werewolf || CLASS_ART_SLOTS.werewolf_beast, key: 'enemy_werewolf' };
        if (isLoaded('enemy_beast')) return { img: getImage('enemy_beast'), src: PATHS.enemy_beast, key: 'enemy_beast' };
        return null;
      }
      if (unit && (unit.isSkeleton || (!unit.isZombie && unit.undeadKind !== 'zombie')) && isLoaded('enemy_skeleton')) {
        return { img: getImage('enemy_skeleton'), src: PATHS.enemy_skeleton, key: 'enemy_skeleton' };
      }
      if (isLoaded('slot_zombie')) {
        return { img: getImage('slot_zombie'), src: CLASS_ART_SLOTS.zombie, key: 'slot_zombie' };
      }
      return null;
    }

    // При відключених шарах екіпірування (Спосіб А) кожен персонаж завжди повертає прозору фігурку Battle Brothers (assets/units/*.png)
    if (hasIdentity || STATIC_EQUIPMENT_ART) {
      var varKey = getUnitVariantKey(unit);
      if (varKey && UNIT_VARIANT_PATHS[varKey] && isLoaded('uvar_' + varKey) && isTransparentFigurineSrc(UNIT_VARIANT_PATHS[varKey])) {
        return { img: getImage('uvar_' + varKey), src: UNIT_VARIANT_PATHS[varKey], key: varKey };
      }
      var allCandidates = getVariantCandidatesForUnit(unit, true);
      for (var aci = 0; aci < allCandidates.length; aci++) {
        var ack = allCandidates[aci];
        if (UNIT_VARIANT_PATHS[ack] && isTransparentFigurineSrc(UNIT_VARIANT_PATHS[ack]) && isLoaded('uvar_' + ack)) {
          return { img: getImage('uvar_' + ack), src: UNIT_VARIANT_PATHS[ack], key: ack };
        }
      }
    }

    if (kind === 'werewolf_beast') {
      if (isLoaded('uvar_wolf_alpha_01')) return { img: getImage('uvar_wolf_alpha_01'), src: UNIT_VARIANT_PATHS.wolf_alpha_01, key: 'wolf_alpha_01' };
      if (isLoaded('enemy_werewolf')) return { img: getImage('enemy_werewolf'), src: PATHS.enemy_werewolf || CLASS_ART_SLOTS.werewolf_beast, key: 'enemy_werewolf' };
      if (isLoaded('enemy_beast')) return { img: getImage('enemy_beast'), src: PATHS.enemy_beast, key: 'enemy_beast' };
      return null;
    }
    if (unit && (unit.isSkeleton || (kind === 'zombie' && !unit.isZombie && unit.undeadKind !== 'zombie'))) {
      if (isLoaded('uvar_skel_01')) return { img: getImage('uvar_skel_01'), src: UNIT_VARIANT_PATHS.skel_01, key: 'skel_01' };
      if (isLoaded('enemy_skeleton')) return { img: getImage('enemy_skeleton'), src: PATHS.enemy_skeleton, key: 'enemy_skeleton' };
    }
    if (kind) {
      var slotCacheKey = 'slot_' + kind;
      var customMap = { vampire: 'enemy_vampire', necromancer: 'enemy_necromancer', witch: 'enemy_witch' };
      if (customMap[kind] && isLoaded(customMap[kind])) {
        return { img: getImage(customMap[kind]), src: EXTRA_PATHS[customMap[kind]], key: customMap[kind] };
      }
      if (isLoaded(slotCacheKey)) {
        return { img: getImage(slotCacheKey), src: CLASS_ART_SLOTS[kind], key: slotCacheKey };
      }
    }
    if (STATIC_EQUIPMENT_ART) {
      var uGen = (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function')
        ? DG.Portrait.normalizeGender(unit)
        : (unit && unit.gender === 'female' ? 'female' : 'male');
      var fallbackOrder = (uGen === 'female')
        ? ((kind === 'vampire') ? ['fem_vampire_01', 'fem_noble_01', 'fem_knight_01', 'fem_duelist_01'] : FEMALE_HUMAN_VARIANTS)
        : (unit && unit.isPlayerSide === false
          ? ['bandit_01', 'merc_sergeant', 'knight_01', 'archer_01', 'merc_duelist']
          : ['merc_duelist', 'knight_01', 'merc_sergeant', 'archer_01', 'bandit_01']);
      for (var ffi = 0; ffi < fallbackOrder.length; ffi++) {
        var fk = fallbackOrder[ffi];
        if (UNIT_VARIANT_PATHS[fk] && isTransparentFigurineSrc(UNIT_VARIANT_PATHS[fk]) && isLoaded('uvar_' + fk)) {
          return { img: getImage('uvar_' + fk), src: UNIT_VARIANT_PATHS[fk], key: fk };
        }
      }
      var baseKey = getUnitSpriteKey(unit);
      var basePath = getPath(baseKey);
      if (basePath && isLoaded(baseKey)) {
        return { img: getImage(baseKey), src: basePath, key: baseKey };
      }
    }
    return null;
  }

  function drawLayeredFighter(ctx, unit, x, y, w, h, flipX) {
    if (!ctx || !isLayeredCompositeUnit(unit)) return false;
    var layers = getFighterLayers(unit);
    var ap = layers.appearance;
    var kind = layers.supernaturalKind;
    var scaleX = ap.bodyType === 'burly' ? 1.12 : (ap.bodyType === 'lean' ? 0.90 : 1.0);
    var scaleY = DG.Utils.clamp(ap.heightScale || 1.0, 0.92, 1.08);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.translate(x + w * 0.5, y + h);
    ctx.scale((flipX ? -1 : 1) * scaleX, scaleY);
    ctx.translate(-(x + w * 0.5), -(y + h));

    // Єдиний стиль бою: усі бійці малюються виключно як прозорі фігурки Battle Brothers (assets/units/*.png) без темного фону
    var artEntry = getLoadedClassArtwork(unit);
    var unitFig = getUnitImage(unit);
    var drawImg = (artEntry && artEntry.img && isTransparentFigurineSrc(artEntry.src))
      ? artEntry.img
      : (unitFig || (artEntry && artEntry.img) || null);
    if (drawImg) {
      var isNecrotic = Boolean((artEntry && artEntry.isNecrotic) || (unit && unit.isZombie && unit.raisedFrom));
      var finalImg = isNecrotic ? (getZombieSpriteCanvas(drawImg, (artEntry && artEntry.key) || unit.uid || unit.name) || drawImg) : drawImg;
      ctx.drawImage(finalImg, x, y, w, h);
      ctx.restore();
      return true;
    }

    if (STATIC_EQUIPMENT_ART) {
      ctx.restore();
      return false;
    }

    function drawPart(key, box, yShiftFrac) {
      var rk = resolveLoadedLayerKey(key);
      if (!rk) return false;
      var img = getImage(rk);
      if (!img) return false;
      ctx.drawImage(
        img,
        x + w * box.x,
        y + h * (box.y + (yShiftFrac || 0)),
        w * box.w,
        h * box.h
      );
      return true;
    }

    var bodyImg = getImage('body_base');
    if (bodyImg) {
      drawPart(layers.body, LAYER_LAYOUT.body, 0);
    } else {
      drawProceduralBodyBase(ctx, unit, ap, kind, x, y, w, h);
    }

    drawFaceDetailsOnCanvas(ctx, unit, x, y, w, h, layers);
    if (layers.armor && kind !== 'werewolf_beast') drawPart(layers.armor, LAYER_LAYOUT.armor, 0);
    if (layers.helmet && kind !== 'werewolf_beast') drawPart(layers.helmet, LAYER_LAYOUT.helmet, 0);
    if (layers.weapon) drawPart(layers.weapon, LAYER_LAYOUT.weapon, 0);
    if (layers.shield) drawPart(layers.shield, LAYER_LAYOUT.shield, unit.shieldwall ? -0.07 : 0);

    ctx.restore();
    return true;
  }

  function buildFaceOverlaySvg(unit, layers) {
    if (!unit) return '';
    var ap = (layers && layers.appearance) || resolveUnitAppearance(unit);
    var kind = (layers && layers.supernaturalKind) || getSupernaturalKind(unit);
    var hairCol = ((unit.age || 25) >= 55) ? '#9aa0a8' : HAIR_COLORS[ap.hairColor % HAIR_COLORS.length];
    var showFace = !layers || layers.showHairAndScars;
    var out = '<svg class="bb-layer-face-fx" viewBox="0 0 100 100" preserveAspectRatio="none">';

    // Охайні акценти очей/рис без масивних заглушок поверх body_base.png
    if (kind === 'vampire') {
      out += '<rect x="44" y="21" width="3.2" height="2" fill="#ff2838"/><rect x="52.8" y="21" width="3.2" height="2" fill="#ff2838"/>';
    } else if (kind === 'zombie') {
      out += '<rect x="44" y="22" width="3.2" height="2" fill="#a8e688"/><rect x="52.8" y="22" width="3.2" height="2" fill="#a8e688"/>';
    } else if (kind === 'cursed_knight') {
      out += '<rect x="43.5" y="19" width="4.5" height="2.2" fill="#ff4a2a"/><rect x="52" y="19" width="4.5" height="2.2" fill="#ff4a2a"/>';
    } else if (kind === 'necromancer') {
      out += '<rect x="44" y="21" width="3.2" height="2" fill="#40e898"/><rect x="52.8" y="21" width="3.2" height="2" fill="#40e898"/>';
    } else if (kind === 'leshy') {
      out += '<rect x="44" y="21" width="3.2" height="2" fill="#68f278"/><rect x="52.8" y="21" width="3.2" height="2" fill="#68f278"/>';
    } else if (kind === 'werewolf_human') {
      out += '<rect x="44" y="21" width="3.2" height="2" fill="#f5c238"/><rect x="52.8" y="21" width="3.2" height="2" fill="#f5c238"/>';
    } else if (kind === 'dhampir') {
      out += '<path d="M 50 48 L 50 60 M 45 53 L 55 53" stroke="#dce8f5" stroke-width="2.1"/>';
    }

    if (showFace) {
      if ((ap.hairStyle % 9) > 0) {
        var hc = kind === 'witch' ? '#7a7e86' : hairCol;
        out += '<ellipse cx="50" cy="18" rx="12" ry="6" fill="' + hc + '" opacity="0.92"/>';
        if ((ap.hairStyle % 9) >= 3) {
          out += '<rect x="37" y="18" width="4" height="16" fill="' + hc + '" opacity="0.88"/><rect x="59" y="18" width="4" height="16" fill="' + hc + '" opacity="0.88"/>';
        }
      }
      if ((ap.beardStyle % 8) > 0 || kind === 'werewolf_human') {
        out += '<path d="M 41 28 Q 50 ' + ((ap.beardStyle % 8) >= 3 ? '43' : '38') + ' 59 28 Z" fill="' + hairCol + '" opacity="0.9"/>';
      }
      if (ap.scarIndex > 0) {
        if (ap.scarIndex === 1) out += '<line x1="43" y1="20" x2="54" y2="29" stroke="#a32828" stroke-width="2.4" stroke-linecap="round"/>';
        else if (ap.scarIndex === 2) out += '<line x1="54" y1="18" x2="56" y2="30" stroke="#a32828" stroke-width="2.4" stroke-linecap="round"/>';
        else if (ap.scarIndex === 3) out += '<line x1="42" y1="24" x2="58" y2="22" stroke="#a32828" stroke-width="2.4" stroke-linecap="round"/>';
        else out += '<line x1="43" y1="20" x2="54" y2="29" stroke="#a32828" stroke-width="2.2"/><line x1="54" y1="20" x2="43" y2="29" stroke="#a32828" stroke-width="2.2"/>';
      }
    }
    return out + '</svg>';
  }

  function buildLayeredUnitHtml(unit, sizeClass, flipEnemy) {
    var flipCls = (flipEnemy && unit && !unit.isPlayerSide) ? ' flip-x' : '';
    var badge = getUnitFallbackBadge(unit);
    if (isLayeredCompositeUnit(unit)) {
      var layers = getFighterLayers(unit);
      var ap = layers.appearance;
      var sx = (flipEnemy && unit && !unit.isPlayerSide ? -1 : 1) * (ap.bodyType === 'burly' ? 1.12 : (ap.bodyType === 'lean' ? 0.90 : 1.0));
      var sy = DG.Utils.clamp(ap.heightScale || 1.0, 0.92, 1.08);
      var artEntry = getLoadedClassArtwork(unit);
      var necroticStyle = (unit && unit.isZombie && unit.raisedFrom) ? 'filter:sepia(0.32) hue-rotate(66deg) saturate(1.2) brightness(0.84);' : '';
      if ((artEntry && artEntry.src) || STATIC_EQUIPMENT_ART) {
        var unifiedSrc = resolveUnifiedCombatPortraitPath(unit);
        var finalSrc = (artEntry && artEntry.src) ? artEntry.src : unifiedSrc;
        return '<div class="bb-sprite-frame bb-layered-frame bb-painted-frame ' + (sizeClass || '') + '">' +
          '<div class="bb-layer-stack' + flipCls + '" style="' + necroticStyle + '">' +
            '<img class="bb-sprite-img bb-painted-portrait" src="' + finalSrc + '" alt="" onerror="this.style.display=\'none\';var fr=this.closest(\'.bb-sprite-frame\');if(fr){var fb=fr.querySelector(\'.bb-sprite-fallback\');if(fb)fb.style.display=\'flex\';}" />' +
          '</div>' +
          '<span class="bb-sprite-fallback" style="display:none;">' + badge + '</span>' +
        '</div>';
      }
      var armorKey = resolveLoadedLayerKey(layers.armor);
      var helmKey = resolveLoadedLayerKey(layers.helmet);
      var wepKey = resolveLoadedLayerKey(layers.weapon);
      var shKey = resolveLoadedLayerKey(layers.shield);
      var bodyImgHtml = '<img class="bb-layer-img bb-layer-body" src="' + LAYER_PATHS.body_base + '" alt="" />';
      var armorImg = armorKey ? '<img class="bb-layer-img bb-layer-armor" src="' + LAYER_PATHS[armorKey] + '" alt="" />' : '';
      var helmImg = helmKey ? '<img class="bb-layer-img bb-layer-helm" src="' + LAYER_PATHS[helmKey] + '" alt="" />' : '';
      var wepImg = wepKey ? '<img class="bb-layer-img bb-layer-wep" src="' + LAYER_PATHS[wepKey] + '" alt="" />' : '';
      var shImg = shKey ? '<img class="bb-layer-img bb-layer-shield" src="' + LAYER_PATHS[shKey] + '" alt="" />' : '';
      return '<div class="bb-sprite-frame bb-layered-frame ' + (sizeClass || '') + '">' +
        '<div class="bb-layer-stack' + flipCls + '" style="' + necroticStyle + 'transform:scale(' + sx.toFixed(2) + ',' + sy.toFixed(2) + ');transform-origin:50% 100%;">' +
          bodyImgHtml +
          buildFaceOverlaySvg(unit, layers) +
          armorImg +
          helmImg +
          wepImg +
          shImg +
        '</div>' +
      '</div>';
    }
    var src = resolveUnifiedCombatPortraitPath(unit) || getUnitSpritePath(unit);
    return '<div class="bb-sprite-frame bb-painted-frame ' + (sizeClass || '') + '">' +
      '<img class="bb-sprite-img bb-painted-portrait' + flipCls + '" src="' + src + '" alt="" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'flex\';" />' +
      '<span class="bb-sprite-fallback" style="display:none;">' + badge + '</span>' +
    '</div>';
  }

  function getUnitFallbackBadge(unit) {
    var key = getUnitSpriteKey(unit);
    if (key === 'hero_knight') return '‡';
    if (key === 'hero_archer') return '†';
    if (key === 'enemy_orc') return '†';
    if (key === 'enemy_vampire' || key === 'enemy_feral_vampire') return '◆';
    if (key === 'enemy_necromancer' || key === 'enemy_witch') return '✦';
    if (key === 'enemy_werewolf') return '♞';
    if (key === 'enemy_skeleton') return '†';
    if (key === 'enemy_beast') return '♞';
    if (key === 'enemy_bandit' || key === 'enemy_thrall') return '†';
    return '◈';
  }

  function getItemIconKey(itemId) {
    var it = itemId && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itemId];
    if (!it) return 'item_sword';
    if (it.visual === 'banner' || it.isBanner) return 'perk_leader';
    if (it.slot === 'consumable') {
      if (it.consumableKind === 'bandage') return 'perk_colossus';
      if (it.consumableKind === 'fire_pot') return 'perk_berserk';
      return 'perk_dodge';
    }
    if (it.slot === 'shield') return 'item_shield';
    if (it.slot === 'helmet') return 'item_helmet';
    if (it.slot === 'armor') return 'item_armor';
    if (it.slot === 'accessory') return 'perk_leader';
    if (it.isRanged || it.visual === 'bow' || it.visual === 'crossbow') return 'item_bow';
    if (it.visual === 'axe' || it.visual === 'hammer' || it.visual === 'greataxe' || it.visual === 'halberd' || it.visual === 'mace') return 'item_axe';
    return 'item_sword';
  }

  function getItemIconPath(itemId) {
    if (itemId && ITEM_ART_SLOTS[itemId]) return ITEM_ART_SLOTS[itemId];
    var it = itemId && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itemId];
    if (it && it.baseId && ITEM_ART_SLOTS[it.baseId]) return ITEM_ART_SLOTS[it.baseId];
    return getPath(getItemIconKey(itemId));
  }

  var LAYER_ITEM_ICON_MAP = {
    padded_cap: 'helm_hood',
    kettle_helm: 'item_helmet',
    great_helm: 'helm_great',
    gambeson: 'item_armor',
    leather_lamellar: 'armor_leather',
    chainmail: 'armor_chainmail',
    half_plate: 'armor_plate'
  };

  function getItemIconSrc(itemId) {
    var it = itemId && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itemId];
    if (it && it.isRelic && DG.ItemIcons) {
      return DG.ItemIcons.getItemIconDataURL(itemId);
    }
    if (itemId && ITEM_ART_SLOTS[itemId]) {
      var slotPath = ITEM_ART_SLOTS[itemId];
      if (isLoaded('item_id_' + itemId) || slotPath.indexOf('assets/items/') === 0) {
        return slotPath;
      }
    }
    if (it && it.baseId && ITEM_ART_SLOTS[it.baseId]) {
      var baseSlotPath = ITEM_ART_SLOTS[it.baseId];
      if (isLoaded('item_id_' + it.baseId) || baseSlotPath.indexOf('assets/items/') === 0) {
        return baseSlotPath;
      }
    }
    if (itemId && LAYER_ITEM_ICON_MAP[itemId]) {
      var lKey = LAYER_ITEM_ICON_MAP[itemId];
      if (isLoaded(lKey)) return LAYER_PATHS[lKey] || PATHS[lKey];
    }
    if (itemId && BUILTIN_ITEM_ART_FALLBACK[itemId]) {
      return BUILTIN_ITEM_ART_FALLBACK[itemId];
    }
    if (it && it.baseId && BUILTIN_ITEM_ART_FALLBACK[it.baseId]) {
      return BUILTIN_ITEM_ART_FALLBACK[it.baseId];
    }
    if (it && (it.visual === 'banner' || it.isBanner || it.slot === 'consumable' || it.slot === 'accessory') && DG.ItemIcons) {
      return DG.ItemIcons.getItemIconDataURL(itemId);
    }
    var key = getItemIconKey(itemId);
    if (isLoaded(key)) return PATHS[key];
    return (DG.ItemIcons && DG.ItemIcons.getItemIconDataURL(itemId)) || PATHS[key];
  }

  function getSkillIconKey(skillKey, weaponVisual) {
    if (skillKey === 'rally_banner' || skillKey === 'war_cry') return 'perk_leader';
    if (skillKey === 'heavy_strike' || skillKey === 'round_swing' || skillKey === 'crush_stun' || skillKey === 'claw_swipe' || skillKey === 'throat_bite') return 'skill_heavy';
    if (skillKey === 'aimed_shot' || skillKey === 'consecrated_strike') return 'skill_aimed_shot';
    if (skillKey === 'shieldwall' || skillKey === 'spearwall' || skillKey === 'iron_chain' || skillKey === 'root_snare') return 'skill_shieldwall';
    if (skillKey === 'shield_bash') return 'item_shield';
    if (skillKey === 'footwork_step' || skillKey === 'rotation_swap' || skillKey === 'bat_swarm' || skillKey === 'predator_leap') return 'perk_dodge';
    if (skillKey === 'beast_fury' || skillKey === 'rage_injection' || (skillKey && skillKey.indexOf('release_companion') === 0)) return 'perk_berserk';
    if (skillKey === 'raise_corpse' || skillKey === 'dark_transfusion' || skillKey === 'soul_drain' || skillKey === 'vampire_bite' || skillKey === 'hypnotic_gaze' || skillKey === 'witch_charm' || skillKey === 'curse_fragility' || skillKey === 'create_mire') return 'perk_skull';
    if (skillKey === 'plague_bomb' || skillKey === 'field_surgery') return 'perk_colossus';
    if (skillKey && skillKey.indexOf('consumable:') === 0) {
      if (skillKey.indexOf('bandage') !== -1 || weaponVisual === 'bandage') return 'perk_colossus';
      if (skillKey.indexOf('fire_pot') !== -1 || weaponVisual === 'fire_pot') return 'perk_berserk';
      return 'perk_dodge';
    }
    if (skillKey === 'reload') return 'item_bow';
    if (skillKey === 'recover') return 'perk_colossus';
    if (skillKey === 'attack' && (weaponVisual === 'bow' || weaponVisual === 'crossbow' || weaponVisual === 'handgonne')) {
      return 'skill_aimed_shot';
    }
    return 'skill_slash';
  }

  function getSkillIconPath(skillKey, weaponVisual) {
    return getPath(getSkillIconKey(skillKey, weaponVisual));
  }

  var ATTACK_WEAPON_ITEM_MAP = {
    spear: 'war_spear',
    axe: 'war_axe',
    greataxe: 'greataxe',
    dagger: 'rondel_dagger',
    mace: 'war_mace',
    hammer: 'war_hammer',
    halberd: 'halberd',
    greatsword: 'greatsword',
    bow: 'war_bow',
    crossbow: 'heavy_crossbow',
    handgonne: 'handgonne'
  };

  function getSkillIconSrc(skillKey, weaponVisual) {
    if (skillKey && skillKey.indexOf('release_companion') === 0) {
      if (isLoaded('item_id_war_mastiff')) return ITEM_ART_SLOTS.war_mastiff;
      if (isLoaded('war_hound')) return EXTRA_PATHS.war_hound;
      return 'assets/units/beast_wolf_01.png';
    }
    if (skillKey && skillKey.indexOf('consumable:') === 0) {
      var consId = skillKey.slice(11);
      if (consId === 'war_hound' && isLoaded('uvar_beast_hound_01')) {
        return UNIT_VARIANT_PATHS.beast_hound_01;
      }
      if (consId && ITEM_ART_SLOTS[consId] && isLoaded('item_id_' + consId)) {
        return ITEM_ART_SLOTS[consId];
      }
    }
    if (skillKey === 'attack' && weaponVisual && ATTACK_WEAPON_ITEM_MAP[weaponVisual]) {
      var atkItemId = ATTACK_WEAPON_ITEM_MAP[weaponVisual];
      if (ITEM_ART_SLOTS[atkItemId] && isLoaded('item_id_' + atkItemId)) {
        return ITEM_ART_SLOTS[atkItemId];
      }
    } else if (skillKey && SKILL_ART_SLOTS[skillKey] && isLoaded('skill_id_' + skillKey)) {
      return SKILL_ART_SLOTS[skillKey];
    }
    if (skillKey === 'attack' && (!weaponVisual || weaponVisual === 'sword') && isLoaded('skill_slash')) return PATHS.skill_slash;
    if (skillKey === 'heavy_strike' && isLoaded('skill_heavy')) return PATHS.skill_heavy;
    if (skillKey === 'aimed_shot' && isLoaded('skill_aimed_shot')) return PATHS.skill_aimed_shot;
    if (skillKey === 'shieldwall' && isLoaded('skill_shieldwall')) return PATHS.skill_shieldwall;
    if (skillKey === 'shield_bash' && isLoaded('item_shield')) return PATHS.item_shield;
    if (DG.ItemIcons && typeof DG.ItemIcons.getSkillIconDataURL === 'function') {
      var customSvg = DG.ItemIcons.getSkillIconDataURL(skillKey, weaponVisual);
      if (customSvg) return customSvg;
    }
    var key = getSkillIconKey(skillKey, weaponVisual);
    if (isLoaded(key)) return PATHS[key];
    return PATHS[key] || '';
  }

  var PERK_ICON_MAP = {
    colossus: 'perk_colossus',
    nine_lives: 'perk_colossus',
    resilient_body: 'perk_colossus',
    recover: 'perk_colossus',
    dodge: 'perk_dodge',
    fast_hands: 'perk_dodge',
    pathfinder: 'perk_dodge',
    rotation: 'perk_dodge',
    footwork: 'perk_dodge',
    nimble: 'perk_dodge',
    berserk: 'perk_berserk',
    killing_frenzy: 'perk_berserk',
    backstabber: 'perk_berserk',
    weapon_mastery: 'perk_berserk',
    lone_wolf: 'perk_berserk',
    dynasty_leader: 'perk_leader',
    fortified_mind: 'perk_leader',
    gifted: 'perk_leader',
    student: 'perk_student',
    shield_expert: 'perk_shield',
    indomitable: 'perk_shield',
    underdog: 'perk_shield',
    sharpshooter: 'perk_archer',
    anticipation: 'perk_archer',
    battle_forged: 'perk_armor',
    brawny: 'perk_armor',
    steel_brow: 'perk_armor',
    fearsome: 'perk_skull',
    necro_flesh_craft: 'perk_skull',
    necro_bone_armor: 'perk_armor',
    necro_dark_horde: 'perk_skull',
    necro_grave_chill: 'perk_skull',
    necro_soul_harvest: 'perk_skull',
    necro_corpse_explosion: 'perk_berserk',
    necro_phylactery: 'perk_colossus',
    vamp_blood_lord: 'perk_skull',
    vamp_crimson_thirst: 'perk_colossus',
    vamp_night_wings: 'perk_dodge',
    vamp_predator_reflex: 'perk_dodge',
    vamp_mesmerize: 'perk_leader',
    vamp_noble_blood: 'perk_leader',
    vamp_daywalker: 'perk_berserk',
    wolf_thick_hide: 'perk_armor',
    wolf_feral_agility: 'perk_dodge',
    wolf_blood_frenzy: 'perk_berserk',
    wolf_savage_leap: 'perk_berserk',
    wolf_rending_claws: 'perk_berserk',
    wolf_moon_vitality: 'perk_colossus',
    wolf_pack_alpha: 'perk_leader',
    witch_hex_master: 'perk_skull',
    witch_mire_veil: 'perk_dodge',
    witch_bog_heart: 'perk_dodge',
    witch_cursed_fetish: 'perk_skull',
    witch_puppet_master: 'perk_leader',
    witch_rot_touch: 'perk_skull',
    witch_blood_brew: 'perk_colossus',
    dhampir_silver_oath: 'perk_berserk',
    dhampir_quick_bolt: 'perk_archer',
    dhampir_witch_hunter: 'perk_archer',
    dhampir_inquisitor_eye: 'perk_archer',
    dhampir_iron_grip: 'perk_shield',
    dhampir_stake_finisher: 'perk_berserk',
    dhampir_cold_blood: 'perk_leader',
    ck_living_plate: 'perk_armor',
    ck_heavy_stride: 'perk_armor',
    ck_terror_presence: 'perk_skull',
    ck_blood_iron: 'perk_colossus',
    ck_undying_wrath: 'perk_berserk',
    ck_dark_bastion: 'perk_shield',
    ck_hellfire_blade: 'perk_berserk',
    leshy_ironbark: 'perk_armor',
    leshy_moss_skin: 'perk_colossus',
    leshy_deep_roots: 'perk_shield',
    leshy_thorn_bark: 'perk_armor',
    leshy_forest_ghost: 'perk_dodge',
    leshy_strangler: 'perk_berserk',
    leshy_nature_mend: 'perk_colossus',
    pd_pure_serum: 'perk_colossus',
    pd_masked_resilience: 'perk_armor',
    pd_virulent_cloud: 'perk_skull',
    pd_potent_toxin: 'perk_skull',
    pd_master_surgeon: 'perk_colossus',
    pd_adrenaline_rush: 'perk_berserk',
    pd_alchemical_belt: 'perk_dodge',
    ulf_wolf_skin: 'perk_dodge',
    ulf_wild_rush: 'perk_berserk',
    ulf_blood_rage: 'perk_berserk',
    ulf_pain_fuel: 'perk_colossus',
    ulf_howl_north: 'perk_leader',
    ulf_beast_heart: 'perk_colossus',
    ulf_unbreakable: 'perk_colossus'
  };

  function getPerkIconKey(perkId) {
    return PERK_ICON_MAP[perkId] || 'perk_leader';
  }

  function getPerkIconPath(perkId) {
    return getPath(getPerkIconKey(perkId));
  }

  function getPerkIconSrc(perkId) {
    if (perkId && PERK_ART_SLOTS[perkId] && isLoaded('perk_id_' + perkId)) {
      return PERK_ART_SLOTS[perkId];
    }
    var key = getPerkIconKey(perkId);
    if (isLoaded(key)) return PATHS[key];
    return (DG.ItemIcons && DG.ItemIcons.getPerkIconDataURL(key)) || PATHS[key];
  }

  function getBaseImage(baseId) {
    if (baseId && BASE_ART_SLOTS[baseId] && isLoaded('base_' + baseId)) {
      return getImage('base_' + baseId);
    }
    return getImage('loc_castle');
  }

  function getBaseArtSrc(baseId) {
    if (baseId && BASE_ART_SLOTS[baseId] && isShippedOrMountedImg(BASE_ART_SLOTS[baseId])) {
      return BASE_ART_SLOTS[baseId];
    }
    if (PATHS.loc_castle && isShippedOrMountedImg(PATHS.loc_castle)) {
      return PATHS.loc_castle;
    }
    return null;
  }

  function getAllRegisteredAssetPaths() {
    var seen = {};
    var out = [];
    var maps = [
      PATHS,
      LAYER_PATHS,
      EXTRA_PATHS,
      CLASS_ART_SLOTS,
      ENEMY_ART_SLOTS,
      BASE_ART_SLOTS,
      ITEM_ART_SLOTS,
      SKILL_ART_SLOTS,
      PERK_ART_SLOTS,
      UNIT_VARIANT_PATHS,
      WORLD_EXTRA_PATHS,
      PORTRAIT_PATHS,
      EVENT_BANNER_PATHS,
      HERALDRY_PATHS,
      UI_ICON_PATHS,
      BATTLE_BIOME_PATHS
    ];
    for (var m = 0; m < maps.length; m++) {
      var keys = Object.keys(maps[m]);
      for (var i = 0; i < keys.length; i++) {
        var p = maps[m][keys[i]];
        if (p && !seen[p]) {
          seen[p] = true;
          out.push(p);
        }
      }
    }
    out.sort();
    return out;
  }

  function pickV2(baseKey, altKey, seed) {
    if (altKey && WORLD_EXTRA_PATHS[altKey] && (hashStr(seed || '0') % 2 === 1)) {
      return isLoaded(altKey) ? altKey : baseKey;
    }
    return isLoaded(baseKey) ? baseKey : (WORLD_EXTRA_PATHS[altKey] ? altKey : baseKey);
  }

  function getPoiSpriteKey(poi) {
    if (!poi) return 'loc_village';
    var t = poi.type;
    if (t === 'dwarf_citadel') return 'loc_dwarf_citadel';
    if (t === 'elven_sanctuary') return 'loc_elven_sanctuary';
    if (t === 'orc_stronghold') return 'loc_orc_stronghold';
    if (t === 'cursed_haven') return 'loc_cursed_haven';
    if (t === 'legendary_lair') return pickV2('loc_legendary_lair', 'loc_legendary_lair_v2', poi.id || poi.name);
    if (t === 'bandit_camp') return pickV2('loc_bandit_camp', 'loc_bandit_camp_v2', poi.id || poi.name);
    if (t === 'orc_camp') return pickV2('loc_orc_camp', 'loc_orc_camp_v2', poi.id || poi.name);
    if (t === 'wolf_shrine') return pickV2('loc_wolf_shrine', 'loc_wolf_shrine_v2', poi.id || poi.name);
    if (t === 'black_mire') return pickV2('loc_black_mire', 'loc_black_mire_v2', poi.id || poi.name);
    if (t === 'ruins') return pickV2('loc_ruins', 'loc_ruins_v2', poi.id || poi.name);
    if (t === 'crossroads') return pickV2('loc_inn', 'loc_inn_v2', poi.id || poi.name);
    if (t === 'camp') return pickV2('loc_camp', 'loc_camp_v2', poi.id || poi.name);
    if (t === 'outpost' || t === 'player_outpost') return pickV2('loc_outpost', 'loc_outpost_v2', poi.id || poi.name);
    if (t === 'graveyard') return 'loc_graveyard';
    if (t === 'crimson_crypt') return 'loc_crypt';
    if (t === 'village') return 'loc_village';
    return 'loc_lair';
  }

  function getPawnSpriteKey(rp) {
    if (!rp) return 'pawn_patrol';
    var k = String(rp.kind || '');
    if (k === 'trade_caravan' || k === 'supply_caravan' || k === 'player_caravan' || k === 'rebuild_caravan' || k === 'peasants') {
      return 'pawn_caravan';
    }
    if (k === 'inquisitor_squad') return 'pawn_inquisitor';
    if (k === 'bounty_hunter') return 'pawn_bounty';
    if (k === 'orc_scout' || k === 'orc_war_party' || k === 'crisis_orc') return 'pawn_orc';
    if (k === 'werewolf_pack' || k === 'alpha_werewolf_hunt') return 'pawn_werewolves';
    if (k === 'beast_pack' || k === 'wolf_pack') return 'pawn_wolves';
    if (k === 'undead_horde' || k === 'crisis_undead' || k === 'necromancer_coven') {
      return (hashStr(rp.id || rp.name) % 2 === 1 && isLoaded('pawn_undead_v2')) ? 'pawn_undead_v2' : 'pawn_undead';
    }
    if (k === 'bandit_patrol' || k === 'bandit_scout') return 'pawn_bandit';
    if (k === 'noble_patrol' || k === 'noble_hunt' || k === 'noble_entourage' || k === 'militia' || k === 'mercenaries' || k === 'vassal_patrol' || k === 'house_war_army' || k === 'crisis_noble' || k === 'wandering_hero' || rp.alliedToPlayer) {
      return 'pawn_patrol';
    }
    return 'pawn_bandit';
  }

  function getPortraitSrc(key) {
    return (key && PORTRAIT_PATHS[key]) || null;
  }

  function getPortraitImage(key) {
    if (!key) return null;
    var rawPath = PORTRAIT_PATHS[key];
    var isCustomMounted = Boolean(rawPath && (rawPath.indexOf('blob:') === 0 || rawPath.indexOf('data:') === 0));
    var resolvedSrc = isCustomMounted ? rawPath : resolveBuiltinPortraitPath(key);
    var ck = isCustomMounted ? ('portrait_' + key) : ('builtin_port_' + resolvedSrc);
    if (images[ck]) return getImage(ck);
    loadImageCached(ck, resolvedSrc);
    return getImage(ck);
  }

  function preloadPortraitKeys(keys) {
    if (!Array.isArray(keys)) return;
    for (var i = 0; i < keys.length; i++) {
      getPortraitImage(keys[i]);
    }
  }

  function getEventBannerSrc(kind, seed) {
    var k = kind || 'camp';
    var use2 = (hashStr(seed || k) % 2 === 1);
    var slot = k + (use2 ? '_2' : '_1');
    if (!EVENT_BANNER_PATHS[slot]) slot = k + '_1';
    if (!EVENT_BANNER_PATHS[slot]) slot = 'camp_1';
    var src = EVENT_BANNER_PATHS[slot];
    if (!isShippedOrMountedImg(src)) return null;
    loadImageCached('ev_' + slot, src);
    return src;
  }

  function getHeraldryImage(emblem) {
    if (!emblem) return null;
    var key = HERALDRY_PATHS[emblem] ? emblem : 'raven';
    return getImage('herald_' + key);
  }

  function getUiIconSrc(key) {
    if (!key || !UI_ICON_PATHS[key]) return null;
    var src = UI_ICON_PATHS[key];
    return isShippedOrMountedImg(src) ? src : null;
  }

  function getUiIconImage(key) {
    if (!key || !UI_ICON_PATHS[key]) return null;
    return getImage('ui_' + key);
  }

  function getBattleImage(key) {
    if (!key || !BATTLE_BIOME_PATHS[key]) return null;
    return getImage('battle_' + key);
  }

  var IDB_NAME = 'dg_local_assets_v1';
  var IDB_STORE = 'files';
  var localAssetUrlMap = {};
  var localAssetBaseNameMap = {};
  var localAudioUrlMap = {};
  var localAudioBaseNameMap = {};
  var localAudioStemMap = {};
  var localCachedEntries = [];
  var localBlobUrls = [];
  var localPackStatus = {
    mounted: false,
    matchedCount: 0,
    totalFiles: 0,
    audioMatchedCount: 0,
    audioTotalFiles: 0,
    registeredTotal: 0,
    cachedInBrowser: false,
    saving: false,
    savedCount: 0,
    saveTotal: 0,
    cacheError: '',
    restoring: false
  };
  var originalMapSnapshots = null;
  var packStatusListeners = [];

  function getAllAssetMaps() {
    return [
      { map: PATHS, prefix: '' },
      { map: LAYER_PATHS, prefix: '' },
      { map: EXTRA_PATHS, prefix: '' },
      { map: CLASS_ART_SLOTS, prefix: 'slot_' },
      { map: BASE_ART_SLOTS, prefix: 'base_' },
      { map: ENEMY_ART_SLOTS, prefix: 'enemy_slot_' },
      { map: ITEM_ART_SLOTS, prefix: 'item_id_' },
      { map: SKILL_ART_SLOTS, prefix: 'skill_id_' },
      { map: PERK_ART_SLOTS, prefix: 'perk_id_' },
      { map: UNIT_VARIANT_PATHS, prefix: 'uvar_' },
      { map: WORLD_EXTRA_PATHS, prefix: '' },
      { map: PORTRAIT_PATHS, prefix: 'portrait_' },
      { map: EVENT_BANNER_PATHS, prefix: 'ev_' },
      { map: HERALDRY_PATHS, prefix: 'herald_' },
      { map: UI_ICON_PATHS, prefix: 'ui_' },
      { map: BATTLE_BIOME_PATHS, prefix: 'battle_' }
    ];
  }

  function snapshotOriginalMaps() {
    if (originalMapSnapshots) return originalMapSnapshots;
    var maps = getAllAssetMaps();
    originalMapSnapshots = maps.map(function (spec) {
      var copy = {};
      var keys = Object.keys(spec.map);
      for (var i = 0; i < keys.length; i++) copy[keys[i]] = spec.map[keys[i]];
      return { map: spec.map, prefix: spec.prefix, orig: copy };
    });
    return originalMapSnapshots;
  }

  function normalizeAssetRelPath(rawPath) {
    if (!rawPath || typeof rawPath !== 'string') return '';
    var cleaned = rawPath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
    var lower = cleaned.toLowerCase();
    var idx = lower.indexOf('assets/');
    if (idx !== -1) return cleaned.slice(idx).toLowerCase();
    return ('assets/' + cleaned).toLowerCase();
  }

  function resolveAssetSrc(relPath) {
    if (!relPath || typeof relPath !== 'string') return relPath;
    var norm = normalizeAssetRelPath(relPath);
    if (localAssetUrlMap[norm]) return localAssetUrlMap[norm];
    var parts = norm.split('/');
    var base = parts[parts.length - 1];
    if (base && localAssetBaseNameMap[base]) return localAssetBaseNameMap[base];
    return relPath;
  }

  function notifyPackStatusChange() {
    var st = getLocalPackStatus();
    for (var i = 0; i < packStatusListeners.length; i++) {
      try { packStatusListeners[i](st); } catch (_e) {}
    }
  }

  function onPackStatusChange(cb) {
    if (typeof cb === 'function') packStatusListeners.push(cb);
  }

  function openAssetCacheDb() {
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      try {
        var req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'relPath' });
          }
        };
        req.onsuccess = function (ev) { resolve(ev.target.result); };
        req.onerror = function (ev) { reject(ev.target.error || new Error('IndexedDB open failed')); };
      } catch (err) {
        reject(err);
      }
    });
  }

  function blobToArrayBufferSafe(blob) {
    if (!blob) return Promise.resolve(null);
    if (typeof blob.arrayBuffer === 'function') {
      return blob.arrayBuffer().catch(function () { return null; });
    }
    if (typeof FileReader !== 'undefined') {
      return new Promise(function (resolve) {
        try {
          var fr = new FileReader();
          fr.onload = function () { resolve(fr.result || null); };
          fr.onerror = function () { resolve(null); };
          fr.readAsArrayBuffer(blob);
        } catch (_e) { resolve(null); }
      });
    }
    return Promise.resolve(null);
  }

  function saveEntriesToCacheDb(entries, onProgress) {
    if (typeof indexedDB === 'undefined' || !entries || !entries.length) {
      return Promise.resolve(false);
    }
    var valid = [];
    for (var vi = 0; vi < entries.length; vi++) {
      var item = entries[vi];
      if (item && item.relPath && (item.blob || item.arrayBuffer)) valid.push(item);
    }
    if (!valid.length) return Promise.resolve(false);

    // Pre-convert File/Blob to ArrayBuffer so iOS Safari / Android IndexedDB never throws DataCloneError or loses file handles
    var preparePromises = valid.map(function (it) {
      var guessedMime = isAudioFilePath(it.relPath || it.origName)
        ? inferAudioMimeType(it.origName || it.relPath, it.mimeType || (it.blob && it.blob.type))
        : (it.mimeType || (it.blob && it.blob.type) || 'application/octet-stream');
      if (it.arrayBuffer) {
        return Promise.resolve({
          relPath: it.relPath,
          origName: it.origName || '',
          arrayBuffer: it.arrayBuffer,
          mimeType: guessedMime
        });
      }
      return blobToArrayBufferSafe(it.blob).then(function (ab) {
        if (ab) {
          return {
            relPath: it.relPath,
            origName: it.origName || (it.blob && it.blob.name) || '',
            arrayBuffer: ab,
            mimeType: guessedMime
          };
        }
        return { relPath: it.relPath, origName: it.origName || (it.blob && it.blob.name) || '', mimeType: guessedMime, blob: it.blob };
      });
    });

    return Promise.all(preparePromises).then(function (prepared) {
      return openAssetCacheDb().then(function (db) {
        var clearFirst = new Promise(function (resolve, reject) {
          try {
            var tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).clear();
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function (ev) { reject(ev.target.error || new Error('IndexedDB clear failed')); };
          } catch (err) {
            reject(err);
          }
        });

        var CHUNK = 20;
        var chain = clearFirst;
        for (var offset = 0; offset < prepared.length; offset += CHUNK) {
          (function (startIdx) {
            chain = chain.then(function () {
              return new Promise(function (resolve, reject) {
                try {
                  var tx = db.transaction(IDB_STORE, 'readwrite');
                  var store = tx.objectStore(IDB_STORE);
                  var endIdx = Math.min(startIdx + CHUNK, prepared.length);
                  for (var j = startIdx; j < endIdx; j++) {
                    store.put(prepared[j]);
                  }
                  tx.oncomplete = function () {
                    if (typeof onProgress === 'function') onProgress(endIdx, prepared.length);
                    resolve();
                  };
                  tx.onerror = function (ev) {
                    reject(ev.target.error || new Error('IndexedDB chunk write failed'));
                  };
                } catch (err) {
                  reject(err);
                }
              });
            });
          })(offset);
        }

        return chain.then(function () {
          try { db.close(); } catch (_e) {}
          return true;
        }).catch(function (err) {
          try { db.close(); } catch (_e) {}
          throw err;
        });
      });
    });
  }

  function loadEntriesFromCacheDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve([]);
    return openAssetCacheDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        try {
          var tx = db.transaction(IDB_STORE, 'readonly');
          var store = tx.objectStore(IDB_STORE);
          var req = store.getAll();
          req.onsuccess = function () {
            var raw = Array.isArray(req.result) ? req.result : [];
            var res = raw.map(function (rec) {
              if (!rec) return null;
              var fixedMime = isAudioFilePath(rec.relPath || rec.origName)
                ? inferAudioMimeType(rec.origName || rec.relPath, rec.mimeType)
                : (rec.mimeType || 'application/octet-stream');
              if (!rec.blob && rec.arrayBuffer && typeof Blob !== 'undefined') {
                return {
                  relPath: rec.relPath,
                  origName: rec.origName || '',
                  arrayBuffer: rec.arrayBuffer,
                  mimeType: fixedMime,
                  blob: new Blob([rec.arrayBuffer], { type: fixedMime })
                };
              }
              return rec;
            }).filter(Boolean);
            try { db.close(); } catch (_e) {}
            resolve(res);
          };
          req.onerror = function (ev) {
            try { db.close(); } catch (_e) {}
            reject(ev.target.error || new Error('IndexedDB read failed'));
          };
        } catch (err) {
          try { db.close(); } catch (_e) {}
          reject(err);
        }
      });
    }).catch(function () {
      return [];
    });
  }

  function clearEntriesFromCacheDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(true);
    return openAssetCacheDb().then(function (db) {
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).clear();
          tx.oncomplete = function () { try { db.close(); } catch (_e) {} resolve(true); };
          tx.onerror = function () { try { db.close(); } catch (_e) {} resolve(false); };
        } catch (_e) {
          try { db.close(); } catch (_e2) {}
          resolve(false);
        }
      });
    }).catch(function () { return false; });
  }

  function inferAudioMimeType(nameOrPath, existingType) {
    var cur = String(existingType || '').toLowerCase().trim();
    if (cur && cur.indexOf('audio/') === 0 && cur !== 'audio/x-unknown') {
      return cur;
    }
    var low = String(nameOrPath || '').toLowerCase();
    if (/\.mp3$/i.test(low)) return 'audio/mpeg';
    if (/\.(ogg|oga)$/i.test(low)) return 'audio/ogg';
    if (/\.wav$/i.test(low)) return 'audio/wav';
    if (/\.(m4a|mp4)$/i.test(low)) return 'audio/mp4';
    if (/\.aac$/i.test(low)) return 'audio/aac';
    if (/\.flac$/i.test(low)) return 'audio/flac';
    if (/\.(webm|opus)$/i.test(low)) return 'audio/webm';
    return 'audio/mpeg';
  }

  function isAudioFilePath(rawPath) {
    return /\.(mp3|ogg|oga|wav|m4a|mp4|flac|aac|opus|webm)$/i.test(String(rawPath || ''));
  }

  function isAudioFileObj(fileObj, rawPath) {
    if (isAudioFilePath(rawPath)) return true;
    var t = fileObj && fileObj.type ? String(fileObj.type).toLowerCase() : '';
    return t.indexOf('audio/') === 0;
  }

  function isImageFilePath(rawPath) {
    return /\.(png|webp|jpe?g|svg)$/i.test(String(rawPath || ''));
  }

  var localAudioFileList = [];

  function getLocalAudioMaps() {
    return {
      urlMap: Object.assign({}, localAudioUrlMap),
      baseNameMap: Object.assign({}, localAudioBaseNameMap),
      stemMap: Object.assign({}, localAudioStemMap),
      fileList: localAudioFileList.slice(),
      totalFiles: localPackStatus.audioTotalFiles || 0
    };
  }

  function refreshLiveGameAfterAssetChange() {
    if (DG.Renderer && typeof DG.Renderer.invalidateBuffers === 'function') {
      DG.Renderer.invalidateBuffers();
    }
    if (DG.Main && typeof DG.Main.getState === 'function') {
      var st = DG.Main.getState();
      if (st) {
        assignUniqueWarbandSprites(st);
        if (DG.UI && typeof DG.UI.renderAll === 'function') {
          try { DG.UI.renderAll(st); } catch (_e) {}
        }
      }
    }
    if (DG.Combat && typeof DG.Combat.renderActiveBattle === 'function') {
      try { DG.Combat.renderActiveBattle(); } catch (_e) {}
    }
  }

  function applyLocalAssetEntries(entries, opts) {
    var options = opts || {};
    var snaps = snapshotOriginalMaps();
    var oldBlobUrls = localBlobUrls.slice();
    localBlobUrls = [];
    localAssetUrlMap = {};
    localAssetBaseNameMap = {};
    localAudioUrlMap = {};
    localAudioBaseNameMap = {};
    localAudioStemMap = {};
    localAudioFileList = [];

    var list = Array.isArray(entries) ? entries : [];
    localCachedEntries = list.slice();
    var imageFiles = 0;
    var audioFiles = 0;
    for (var fi = 0; fi < list.length; fi++) {
      var entry = list[fi];
      if (!entry || !entry.relPath) continue;
      var norm = normalizeAssetRelPath(entry.relPath);
      var isAudEntry = isAudioFilePath(norm) || isAudioFileObj(entry.blob, entry.origName || norm);
      var blobForUrl = entry.blob;
      if (isAudEntry && blobForUrl && typeof blobForUrl.slice === 'function') {
        var curType = String(blobForUrl.type || '').toLowerCase();
        if (!curType || curType === 'application/octet-stream') {
          var fixedMime = inferAudioMimeType(entry.origName || norm, entry.mimeType);
          try {
            blobForUrl = blobForUrl.slice(0, blobForUrl.size, fixedMime);
          } catch (_slErr) {}
        }
      }
      var blobUrl = (blobForUrl && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function')
        ? URL.createObjectURL(blobForUrl)
        : ('local://' + norm);
      if (blobUrl.indexOf('blob:') === 0) localBlobUrls.push(blobUrl);
      var baseName = norm.split('/').pop();

      if (isAudEntry) {
        audioFiles++;
        localAudioUrlMap[norm] = blobUrl;
        localAudioFileList.push({
          relPath: norm,
          fileName: entry.origName || baseName || norm,
          url: blobUrl
        });
        if (baseName && !localAudioBaseNameMap[baseName]) {
          localAudioBaseNameMap[baseName] = blobUrl;
        }
        var stem = baseName ? baseName.replace(/\.[^.]+$/, '') : '';
        if (stem && !localAudioStemMap[stem]) {
          localAudioStemMap[stem] = blobUrl;
        }
      } else {
        imageFiles++;
        localAssetUrlMap[norm] = blobUrl;
        if (baseName && !localAssetBaseNameMap[baseName]) {
          localAssetBaseNameMap[baseName] = blobUrl;
        }
      }
    }

    var audioMatchedCount = 0;
    if (DG.Audio && typeof DG.Audio.applyLocalAudioEntries === 'function') {
      var audioRes = DG.Audio.applyLocalAudioEntries(localAudioUrlMap, localAudioBaseNameMap, localAudioStemMap, audioFiles, localAudioFileList);
      audioMatchedCount = (audioRes && audioRes.matchedCount) || 0;
    } else if (audioFiles > 0) {
      audioMatchedCount = audioFiles;
    }

    // Revoke previous blob URLs AFTER audio & asset maps have switched to the new ones
    if (oldBlobUrls.length && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      var revokeOld = function () {
        for (var ri = 0; ri < oldBlobUrls.length; ri++) {
          try { URL.revokeObjectURL(oldBlobUrls[ri]); } catch (_e) {}
        }
      };
      if (typeof setTimeout === 'function') setTimeout(revokeOld, 1500);
      else revokeOld();
    }

    var matchedUnique = {};
    var regUnique = {};
    var matchedPortraitKeys = [];
    for (var si = 0; si < snaps.length; si++) {
      var sp = snaps[si];
      var keys = Object.keys(sp.orig);
      for (var ki = 0; ki < keys.length; ki++) {
        var k = keys[ki];
        var origPath = sp.orig[k];
        if (!origPath) continue;
        regUnique[origPath] = true;
        var resolved = resolveAssetSrc(origPath);
        var cKey = sp.prefix + k;
        if (resolved !== origPath) {
          sp.map[k] = resolved;
          matchedUnique[origPath] = true;
          delete images[cKey];
          delete loaded[cKey];
          delete failed[cKey];
          if (sp.map === PORTRAIT_PATHS) {
            matchedPortraitKeys.push(k);
          }
        } else {
          if (sp.map[k] !== origPath) {
            delete images[cKey];
            delete loaded[cKey];
            delete failed[cKey];
          }
          sp.map[k] = origPath;
        }
      }
    }

    var totalAllFiles = imageFiles + audioFiles;
    var pngMatchedCount = Object.keys(matchedUnique).length;
    localPackStatus = {
      mounted: pngMatchedCount > 0 || audioMatchedCount > 0,
      matchedCount: pngMatchedCount,
      totalFiles: imageFiles,
      audioMatchedCount: audioMatchedCount,
      audioTotalFiles: audioFiles,
      registeredTotal: Object.keys(regUnique).length,
      cachedInBrowser: Boolean(options.cachedInBrowser),
      saving: Boolean(options.saving),
      savedCount: options.cachedInBrowser ? totalAllFiles : 0,
      saveTotal: totalAllFiles,
      cacheError: '',
      restoring: false
    };

    if (typeof Image !== 'undefined' && localPackStatus.matchedCount > 0) {
      preloadAll();
      for (var pi = 0; pi < matchedPortraitKeys.length; pi++) {
        var pk = matchedPortraitKeys[pi];
        loadImageCached('portrait_' + pk, PORTRAIT_PATHS[pk]);
      }
    }

    if (typeof document !== 'undefined') {
      var domImgs = document.querySelectorAll('img');
      for (var di = 0; di < domImgs.length; di++) {
        var im = domImgs[di];
        var origS = im.dataset.origSrc || im.getAttribute('src') || '';
        if (!origS || origS.indexOf('data:') === 0) continue;
        var newS = resolveAssetSrc(origS);
        if (newS && newS !== origS) {
          im.dataset.origSrc = origS;
          delete im.dataset.dgFbHandled;
          im.style.display = '';
          var fr = im.closest ? im.closest('.bb-sprite-frame') : null;
          if (fr) {
            var fb = fr.querySelector('.bb-sprite-fallback');
            if (fb) fb.style.display = 'none';
          }
          im.src = newS;
        }
      }
    }

    if (DG.Main && typeof DG.Main.getState === 'function') {
      var liveSt = DG.Main.getState();
      if (liveSt) assignUniqueWarbandSprites(liveSt);
    }

    if (DG.Renderer && typeof DG.Renderer.invalidateBuffers === 'function') {
      DG.Renderer.invalidateBuffers();
    }
    notifyPackStatusChange();
    if (options.refreshUi) {
      refreshLiveGameAfterAssetChange();
    }
    return Object.assign({}, localPackStatus);
  }

  function persistLocalEntriesToDb(entries, res) {
    if ((res.matchedCount > 0 || res.audioMatchedCount > 0) && typeof indexedDB !== 'undefined') {
      saveEntriesToCacheDb(entries, function (doneCount, totalCount) {
        localPackStatus.savedCount = doneCount;
        localPackStatus.saveTotal = totalCount;
        notifyPackStatusChange();
      }).then(function (saved) {
        localPackStatus.saving = false;
        localPackStatus.cachedInBrowser = Boolean(saved);
        localPackStatus.cacheError = '';
        notifyPackStatusChange();
      }).catch(function (err) {
        localPackStatus.saving = false;
        localPackStatus.cachedInBrowser = false;
        localPackStatus.cacheError = (err && err.message) ? String(err.message) : 'Не вдалося записати кеш браузера';
        notifyPackStatusChange();
      });
    } else if (localPackStatus.saving) {
      localPackStatus.saving = false;
      notifyPackStatusChange();
    }
  }

  function loadLocalAssetFiles(fileList) {
    var arr = fileList ? Array.prototype.slice.call(fileList) : [];
    var entries = [];
    for (var fi = 0; fi < arr.length; fi++) {
      var f = arr[fi];
      if (!f) continue;
      var rawRel = f.webkitRelativePath || f.relativePath || f.name || '';
      if (!isImageFilePath(rawRel) && !isAudioFileObj(f, rawRel)) continue;
      var normRel = normalizeAssetRelPath(rawRel);
      if (isAudioFileObj(f, rawRel) && !isAudioFilePath(normRel)) {
        normRel = normRel + '.mp3';
      }
      entries.push({
        relPath: normRel,
        origName: f.name || '',
        mimeType: isAudioFileObj(f, rawRel) ? inferAudioMimeType(f.name || normRel, f.type) : (f.type || ''),
        blob: f
      });
    }

    var willPersist = entries.length > 0 && typeof indexedDB !== 'undefined';
    var res = applyLocalAssetEntries(entries, { cachedInBrowser: false, saving: willPersist, refreshUi: false });
    persistLocalEntriesToDb(entries, res);
    return res;
  }

  function loadLocalAudioFiles(fileList) {
    var arr = fileList ? Array.prototype.slice.call(fileList) : [];
    var byRel = {};
    for (var ei = 0; ei < localCachedEntries.length; ei++) {
      var ex = localCachedEntries[ei];
      if (ex && ex.relPath) {
        byRel[ex.relPath] = ex;
      }
    }
    var addedAudio = 0;
    for (var fi = 0; fi < arr.length; fi++) {
      var f = arr[fi];
      if (!f) continue;
      var rawRel = f.webkitRelativePath || f.relativePath || f.name || '';
      if (!isAudioFileObj(f, rawRel)) continue;
      var norm = normalizeAssetRelPath(rawRel);
      if (!isAudioFilePath(norm)) {
        norm = norm + '.mp3';
      }
      if (norm.indexOf('assets/audio/') === -1) {
        // Preserve any subfolder hints like battle/ or dark/ for smart fuzzy matching
        var cleanRel = norm.replace(/^assets\//, '');
        norm = 'assets/audio/' + cleanRel;
      }
      byRel[norm] = {
        relPath: norm,
        origName: f.name || norm.split('/').pop(),
        mimeType: inferAudioMimeType(f.name || norm, f.type),
        blob: f
      };
      addedAudio++;
    }
    var merged = Object.keys(byRel).map(function (k) { return byRel[k]; });
    var willPersist = addedAudio > 0 && typeof indexedDB !== 'undefined';
    var res = applyLocalAssetEntries(merged, { cachedInBrowser: false, saving: willPersist, refreshUi: false });
    persistLocalEntriesToDb(merged, res);
    return res;
  }

  function restoreLocalAssetPackFromCache() {
    if (typeof indexedDB === 'undefined') {
      return Promise.resolve(getLocalPackStatus());
    }
    localPackStatus.restoring = true;
    return loadEntriesFromCacheDb().then(function (records) {
      localPackStatus.restoring = false;
      if (!records || !records.length) {
        notifyPackStatusChange();
        return getLocalPackStatus();
      }
      var res = applyLocalAssetEntries(records, { cachedInBrowser: true, refreshUi: true });
      return res;
    }).catch(function () {
      localPackStatus.restoring = false;
      notifyPackStatusChange();
      return getLocalPackStatus();
    });
  }

  function clearLocalAssetCache() {
    return clearEntriesFromCacheDb().then(function () {
      var res = applyLocalAssetEntries([], { cachedInBrowser: false, refreshUi: true });
      return res;
    });
  }

  function getLocalPackStatus() {
    var snaps = snapshotOriginalMaps();
    var regUnique = {};
    for (var si = 0; si < snaps.length; si++) {
      var orig = snaps[si].orig;
      Object.keys(orig).forEach(function (k) { if (orig[k]) regUnique[orig[k]] = true; });
    }
    return Object.assign({}, localPackStatus, { registeredTotal: Object.keys(regUnique).length });
  }

  var ORIGIN_THUMB_PATHS = {
    noble: 'assets/portraits/lord_noble.png',
    deserters: 'assets/portraits/warrior_knight.png',
    necromancer: 'assets/portraits/dark_occult.png',
    vampire: 'assets/portraits/dark_vampire.png',
    werewolf: 'assets/units/wolf_alpha_01.png',
    witch: 'assets/portraits/elder_woman.png',
    dhampir: 'assets/units/vamp_fledgling_01.png',
    cursed_knight: 'assets/portraits/undead_knight.png',
    leshy: 'assets/units/leshy_01.png',
    plague_doctor: 'assets/portraits/elder_maester.png',
    ulfhednar: 'assets/portraits/warrior_bandit.png'
  };

  var ORIGIN_PREVIEW_FALLBACKS = [
    'assets/portraits/warrior_footman.png',
    'assets/portraits/warrior_knight.png',
    'assets/portraits/warrior_archer.png',
    'assets/portraits/warrior_bandit.png',
    'assets/portraits/youth_male.png',
    'assets/units/fem_scout_01.png',
    'assets/units/fem_shieldmaiden_01.png',
    'assets/units/thrall_cultist_01.png',
    'assets/units/vamp_fledgling_01.png',
    'assets/portraits/dark_occult.png'
  ];

  function resolveOriginPreviewArtSrc(pu, idx, usedSrcs) {
    var raw = 'assets/portraits/warrior_footman.png';
    if (pu) {
      var roleL = String(pu.role || '').toLowerCase();
      var probe = Object.assign({ id: 'prev_' + (idx || 0), isPlayerSide: true }, pu);
      if (pu.isBeast || roleL.indexOf('лютововк') !== -1 || (roleL.indexOf('вовк') !== -1 && roleL.indexOf('вовкулак') === -1)) {
        raw = 'assets/units/beast_wolf_01.png';
      } else if (pu.werewolfBeastMode || (roleL.indexOf('вожак') !== -1 && roleL.indexOf('вовкулак') !== -1)) {
        raw = 'assets/units/wolf_alpha_01.png';
      } else if (roleL.indexOf('вовкулак') !== -1) {
        raw = 'assets/portraits/warrior_bandit.png';
      } else if (roleL.indexOf('новооберн') !== -1 || roleL.indexOf('дампір') !== -1) {
        raw = 'assets/units/vamp_fledgling_01.png';
      } else if (roleL.indexOf('вампір') !== -1) {
        raw = 'assets/portraits/dark_vampire.png';
      } else if (pu.isThrall || roleL.indexOf('раб кров') !== -1 || roleL.indexOf('упир') !== -1 || (roleL.indexOf('зомбі') !== -1 && roleL.indexOf('лицар') === -1)) {
        raw = 'assets/units/thrall_cultist_01.png';
      } else if (pu.specialClass === 'leshy' || roleL.indexOf('лісовик') !== -1) {
        raw = 'assets/units/leshy_01.png';
      } else if (roleL.indexOf('звіролов') !== -1) {
        raw = 'assets/units/fem_scout_01.png';
      } else if (pu.specialClass === 'cursed_knight' || roleL.indexOf('проклят') !== -1 || (roleL.indexOf('лицар') !== -1 && (pu.isZombie || pu.isUndead || roleL.indexOf('зомбі') !== -1 || roleL.indexOf('павш') !== -1))) {
        raw = 'assets/portraits/undead_knight.png';
      } else if (roleL.indexOf('шляхтич') !== -1) {
        raw = 'assets/portraits/lord_noble.png';
      } else if (roleL.indexOf('латник') !== -1 || roleL.indexOf('мечник') !== -1 || roleL.indexOf('лицар') !== -1 || roleL.indexOf('стражник') !== -1) {
        raw = 'assets/portraits/warrior_knight.png';
      } else if (roleL.indexOf('лучник') !== -1 || roleL.indexOf('арбалет') !== -1 || roleL.indexOf('мислив') !== -1) {
        raw = 'assets/portraits/warrior_archer.png';
      } else if (roleL.indexOf('списонос') !== -1 || roleL.indexOf('північний нальот') !== -1) {
        raw = 'assets/portraits/warrior_footman.png';
      } else if (pu.specialClass === 'ulfhednar' || roleL.indexOf('берсерк') !== -1 || roleL.indexOf('нальотчик') !== -1 || roleL.indexOf('громил') !== -1) {
        raw = 'assets/portraits/warrior_bandit.png';
      } else if (pu.isWitch || roleL.indexOf('відьм') !== -1) {
        raw = 'assets/portraits/elder_woman.png';
      } else if (pu.isNecromancer || roleL.indexOf('некро') !== -1 || roleL.indexOf('культ') !== -1 || roleL.indexOf('послушник') !== -1) {
        raw = 'assets/portraits/dark_occult.png';
      } else if (pu.specialClass === 'plague_doctor' || roleL.indexOf('лікар') !== -1) {
        raw = 'assets/portraits/elder_maester.png';
      } else if (roleL.indexOf('апотекар') !== -1 || roleL.indexOf('алхім') !== -1) {
        raw = 'assets/portraits/youth_male.png';
      } else {
        raw = resolveUnifiedCombatPortraitPath(probe);
      }
    }

    var resolved = resolveAssetSrc(raw);
    if (usedSrcs && usedSrcs[resolved]) {
      for (var fi = 0; fi < ORIGIN_PREVIEW_FALLBACKS.length; fi++) {
        var fbRes = resolveAssetSrc(ORIGIN_PREVIEW_FALLBACKS[fi]);
        if (!usedSrcs[fbRes]) {
          resolved = fbRes;
          break;
        }
      }
    }
    if (usedSrcs) usedSrcs[resolved] = true;
    return resolved;
  }

  preloadAll();
  if (typeof indexedDB !== 'undefined') {
    var needBuiltinPackReset = false;
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem('dg_builtin_pack_rev') !== '3') {
        localStorage.setItem('dg_builtin_pack_rev', '3');
        needBuiltinPackReset = true;
      }
    } catch (_revErr) {}
    if (needBuiltinPackReset) {
      clearLocalAssetCache();
    } else {
      restoreLocalAssetPackFromCache();
    }
  }

  DG.Assets = {
    PATHS: PATHS,
    LAYER_PATHS: LAYER_PATHS,
    EXTRA_PATHS: EXTRA_PATHS,
    CLASS_ART_SLOTS: CLASS_ART_SLOTS,
    ITEM_ART_SLOTS: ITEM_ART_SLOTS,
    PERK_ART_SLOTS: PERK_ART_SLOTS,
    SKILL_ART_SLOTS: SKILL_ART_SLOTS,
    BASE_ART_SLOTS: BASE_ART_SLOTS,
    ENEMY_ART_SLOTS: ENEMY_ART_SLOTS,
    UNIT_VARIANT_PATHS: UNIT_VARIANT_PATHS,
    WORLD_EXTRA_PATHS: WORLD_EXTRA_PATHS,
    PORTRAIT_PATHS: PORTRAIT_PATHS,
    EVENT_BANNER_PATHS: EVENT_BANNER_PATHS,
    HERALDRY_PATHS: HERALDRY_PATHS,
    UI_ICON_PATHS: UI_ICON_PATHS,
    BATTLE_BIOME_PATHS: BATTLE_BIOME_PATHS,
    LAYER_LAYOUT: LAYER_LAYOUT,
    getClassArtSlotKey: getClassArtSlotKey,
    getEnemyArtSlotKey: getEnemyArtSlotKey,
    getUnitVariantKey: getUnitVariantKey,
    getLoadedClassArtwork: getLoadedClassArtwork,
    getBaseImage: getBaseImage,
    getBaseArtSrc: getBaseArtSrc,
    getPortraitImage: getPortraitImage,
    getPortraitSrc: getPortraitSrc,
    preloadPortraitKeys: preloadPortraitKeys,
    getEventBannerSrc: getEventBannerSrc,
    getHeraldryImage: getHeraldryImage,
    getUiIconSrc: getUiIconSrc,
    getUiIconImage: getUiIconImage,
    getBattleImage: getBattleImage,
    getAllRegisteredAssetPaths: getAllRegisteredAssetPaths,
    preloadAll: preloadAll,
    getImage: getImage,
    isLoaded: isLoaded,
    getPath: getPath,
    onLoad: onLoad,
    isModularFighter: isModularFighter,
    isLayeredCompositeUnit: isLayeredCompositeUnit,
    getSupernaturalKind: getSupernaturalKind,
    resolveUnitAppearance: resolveUnitAppearance,
    getFighterLayers: getFighterLayers,
    drawLayeredFighter: drawLayeredFighter,
    buildLayeredUnitHtml: buildLayeredUnitHtml,
    getUnitSpriteKey: getUnitSpriteKey,
    getUnitVariantKey: getUnitVariantKey,
    getEnemyArtSlotKey: getEnemyArtSlotKey,
    getZombieSpriteCanvas: getZombieSpriteCanvas,
    getUnitSpritePath: getUnitSpritePath,
    getUnitImage: getUnitImage,
    getUnitFallbackBadge: getUnitFallbackBadge,
    getItemIconKey: getItemIconKey,
    getItemIconPath: getItemIconPath,
    getItemIconSrc: getItemIconSrc,
    getSkillIconKey: getSkillIconKey,
    getSkillIconPath: getSkillIconPath,
    getSkillIconSrc: getSkillIconSrc,
    getPerkIconKey: getPerkIconKey,
    getPerkIconPath: getPerkIconPath,
    getPerkIconSrc: getPerkIconSrc,
    getPoiSpriteKey: getPoiSpriteKey,
    getPawnSpriteKey: getPawnSpriteKey,
    resolveBuiltinPortraitPath: resolveBuiltinPortraitPath,
    resolveUnifiedCombatPortraitPath: resolveUnifiedCombatPortraitPath,
    getUnifiedCombatImage: getUnifiedCombatImage,
    drawCombatMedallion: drawCombatMedallion,
    drawCombatBustFigurine: drawCombatBustFigurine,
    isTransparentFigurineSrc: isTransparentFigurineSrc,
    assignUniqueWarbandSprites: assignUniqueWarbandSprites,
    assignUniqueSquadSprites: assignUniqueSquadSprites,
    ORIGIN_THUMB_PATHS: ORIGIN_THUMB_PATHS,
    resolveOriginPreviewArtSrc: resolveOriginPreviewArtSrc,
    normalizeAssetRelPath: normalizeAssetRelPath,
    resolveAssetSrc: resolveAssetSrc,
    isShippedOrMountedImg: isShippedOrMountedImg,
    getLocalAudioMaps: getLocalAudioMaps,
    loadLocalAssetFiles: loadLocalAssetFiles,
    loadLocalAudioFiles: loadLocalAudioFiles,
    restoreLocalAssetPackFromCache: restoreLocalAssetPackFromCache,
    clearLocalAssetCache: clearLocalAssetCache,
    onPackStatusChange: onPackStatusChange,
    getLocalPackStatus: getLocalPackStatus
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    var handleBrokenImg = function (img) {
      if (!img || img.tagName !== 'IMG' || img.dataset.dgFbHandled === '1') return;
      var curAttr = img.getAttribute('src') || '';
      if (curAttr && !img.dataset.origSrc && curAttr.indexOf('data:') !== 0 && curAttr.indexOf('blob:') !== 0) {
        img.dataset.origSrc = curAttr;
      }
      var localMatch = img.dataset.origSrc ? resolveAssetSrc(img.dataset.origSrc) : '';
      if (localMatch && localMatch !== img.dataset.origSrc && img.src !== localMatch) {
        img.src = localMatch;
        return;
      }
      img.dataset.dgFbHandled = '1';
      img.style.display = 'none';
      var frame = img.closest ? img.closest('.bb-sprite-frame') : null;
      if (frame) {
        var fb = frame.querySelector('.bb-sprite-fallback');
        if (fb) fb.style.display = 'flex';
      }
    };
    var sweepBrokenImgs = function () {
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) {
        var im = imgs[i];
        if (im.complete && im.naturalWidth === 0) handleBrokenImg(im);
      }
    };
    document.addEventListener('error', function (ev) {
      handleBrokenImg(ev && ev.target);
    }, true);
    sweepBrokenImgs();
    document.addEventListener('DOMContentLoaded', sweepBrokenImgs);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('load', sweepBrokenImgs);
    }
  }
})(window.DG = window.DG || {});
