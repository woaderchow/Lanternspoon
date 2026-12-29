/* Painted art. Ids come from assets/manifest.json and each file is assets/<id>.png, exactly as supplied. */
'use strict';
const ART_VERSION = '1';
const ART_IDS = new Set((
  'folk_posy folk_burdock folk_nell folk_wendle folk_maud folk_grum folk_tansy folk_orrin ' +
  'folk_pim folk_isolde helper_butterbun_1 helper_butterbun_2 helper_butterbun_3 helper_ladlewing_1 helper_ladlewing_2 helper_ladlewing_3 ' +
  'helper_mopsel_1 helper_mopsel_2 helper_mopsel_3 helper_tinclaw_1 helper_tinclaw_2 helper_tinclaw_3 helper_peppermoth_1 helper_peppermoth_2 ' +
  'helper_peppermoth_3 helper_crockodile_1 helper_crockodile_2 helper_crockodile_3 helper_whiskit_1 helper_whiskit_2 helper_whiskit_3 helper_plumple_1 ' +
  'helper_plumple_2 helper_plumple_3 helper_sipling_1 helper_sipling_2 helper_sipling_3 helper_frostle_1 helper_frostle_2 helper_frostle_3 ' +
  'helper_cindle_1 helper_cindle_2 helper_cindle_3 helper_grillo_1 helper_grillo_2 helper_grillo_3 item_veg_1 item_veg_2 ' +
  'item_veg_3 item_veg_4 item_veg_5 item_veg_6 item_veg_7 item_herb_1 item_herb_2 item_herb_3 ' +
  'item_herb_4 item_herb_5 item_herb_6 item_grain_1 item_grain_2 item_grain_3 item_grain_4 item_grain_5 ' +
  'item_grain_6 item_sweet_1 item_sweet_2 item_sweet_3 item_sweet_4 item_sweet_5 item_sweet_6 item_dairy_1 ' +
  'item_dairy_2 item_dairy_3 item_dairy_4 item_dairy_5 item_brew_1 item_brew_2 item_brew_3 item_brew_4 ' +
  'item_brew_5 item_fruit_1 item_fruit_2 item_fruit_3 item_fruit_4 item_fruit_5 item_fruit_6 item_fruit_7 ' +
  'item_meat_1 item_meat_2 item_meat_3 item_meat_4 item_meat_5 item_fish_1 item_fish_2 item_fish_3 ' +
  'item_fish_4 item_fish_5 item_fish_6 item_wild_1 item_wild_2 item_wild_3 item_wild_4 item_wild_5 ' +
  'item_wild_6 item_moss_1 item_moss_2 item_moss_3 item_moss_4 item_moss_5 item_pier_1 item_pier_2 ' +
  'item_pier_3 item_pier_4 item_pier_5 item_dune_1 item_dune_2 item_dune_3 item_dune_4 item_dune_5 ' +
  'item_cloud_1 item_cloud_2 item_cloud_3 item_cloud_4 item_cloud_5 item_frost_1 item_frost_2 item_frost_3 ' +
  'item_frost_4 item_frost_5 item_ember_1 item_ember_2 item_ember_3 item_ember_4 item_ember_5 item_en_1 ' +
  'item_en_2 item_en_3 item_en_4 item_egg_1 item_egg_2 item_egg_3 item_egg_4 item_co_1 ' +
  'item_co_2 item_co_3 item_co_4 gen_garden gen_pantry gen_dairy gen_bramble gen_orchard ' +
  'gen_smoke gen_tide gen_moss gen_pier gen_dune gen_cloud gen_frost gen_ember ' +
  'ware_pot ware_oven ware_press ware_grill button_1 button_2 button_3 button_4 ' +
  'button_5 button_6 button_7 button_8 dish_m1 dish_m2 dish_m3 dish_m4 ' +
  'dish_m5 dish_m6 dish_m7 dish_m8 dish_p1 dish_p2 dish_p3 dish_p4 ' +
  'dish_p5 dish_p6 dish_p7 dish_p8 dish_d1 dish_d2 dish_d3 dish_d4 ' +
  'dish_d5 dish_d6 dish_d7 dish_d8 dish_c1 dish_c2 dish_c3 dish_c4 ' +
  'dish_c5 dish_c6 dish_c7 dish_c8 dish_f1 dish_f2 dish_f3 dish_f4 ' +
  'dish_f5 dish_f6 dish_f7 dish_f8 dish_e1 dish_e2 dish_e3 dish_e4 ' +
  'dish_e5 dish_e6 dish_e7 dish_e8 scene_moss_base scene_moss_path scene_moss_walls scene_moss_roof ' +
  'scene_moss_windows scene_moss_door scene_moss_tables scene_moss_garden scene_moss_lights scene_pier_base scene_pier_path scene_pier_walls ' +
  'scene_pier_roof scene_pier_windows scene_pier_door scene_pier_tables scene_pier_garden scene_pier_lights scene_dune_base scene_dune_path ' +
  'scene_dune_walls scene_dune_roof scene_dune_windows scene_dune_door scene_dune_tables scene_dune_garden scene_dune_lights scene_cloud_base ' +
  'scene_cloud_path scene_cloud_walls scene_cloud_roof scene_cloud_windows scene_cloud_door scene_cloud_tables scene_cloud_garden scene_cloud_lights ' +
  'scene_frost_base scene_frost_path scene_frost_walls scene_frost_roof scene_frost_windows scene_frost_door scene_frost_tables scene_frost_garden ' +
  'scene_frost_lights scene_ember_base scene_ember_path scene_ember_walls scene_ember_roof scene_ember_windows scene_ember_door scene_ember_tables ' +
  'scene_ember_garden scene_ember_lights card_1_1 card_1_2 card_1_3 card_1_4 card_1_5 card_1_6 ' +
  'card_2_1 card_2_2 card_2_3 card_2_4 card_2_5 card_2_6 card_3_1 card_3_2 ' +
  'card_3_3 card_3_4 card_3_5 card_3_6 card_4_1 card_4_2 card_4_3 card_4_4 ' +
  'card_4_5 card_4_6 card_5_1 card_5_2 card_5_3 card_5_4 card_5_5 card_5_6 ' +
  'card_6_1 card_6_2 card_6_3 card_6_4 card_6_5 card_6_6 ui_energy ui_coin ' +
  'ui_gem ui_ticket ui_thread ui_chest ui_pack ui_egg ui_nav_helpers ui_part ' +
  'ui_hammer ui_nav_house ui_nav_book ui_nav_shelf ui_nav_goals ui_nav_shop '
).trim().split(' '));
