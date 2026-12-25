// ไฟล์นี้สร้างโดย scripts/make-samples.mjs ดู CREDITS.md สำหรับชื่อไฟล์ต้นฉบับและไฟล์ที่ใช้ร่วมกับ assets
// วางไฟล์เสียงใน src/engine/audio/samples/ แล้วรันสคริปต์ใหม่
export type SampleSlot =
    | 'motorcycle-dismount'
    | 'starter-failed'
    | 'ignition-key-in'
    | 'ignition-key-out'
    | 'engine-base'
    | 'engine-a-start'
    | 'engine-a-idle'
    | 'engine-a-rev'
    | 'engine-b-start'
    | 'engine-b-idle'
    | 'engine-b-rev'
    | 'engine-c-start'
    | 'engine-c-idle'
    | 'engine-c-rev'
    | 'engine-hatch-start'
    | 'engine-hatch-idle'
    | 'engine-hatch-rev'
    | 'engine-hatch-load'
    | 'engine-dmax-start'
    | 'engine-dmax-idle'
    | 'engine-dmax-rev'
    | 'engine-dmax-load'
    | 'engine-revo-start'
    | 'engine-revo-idle'
    | 'engine-revo-rev'
    | 'engine-revo-load'
    | 'engine-hiace-start'
    | 'engine-hiace-idle'
    | 'engine-hiace-rev'
    | 'engine-hiace-load'
    | 'engine-bus-start'
    | 'engine-bus-idle'
    | 'engine-bus-rev'
    | 'engine-bus-load'
    | 'engine-moto-start'
    | 'engine-moto-idle'
    | 'engine-moto-rev'
    | 'engine-moto-load'
    | 'gear-shift'
    | 'reverse'
    | 'door-left-open'
    | 'door-left-close'
    | 'door-right-open'
    | 'door-right-close'
    | 'door-open'
    | 'door-close'
    | 'lock'
    | 'unlock'
    | 'horn'
    | 'refuel'
    | 'level-up'
    | 'new-job'
    | 'mission-unlock'
    | 'amb-market'
    | 'amb-hospital'
    | 'amb-shop'
    | 'amb-street'
    | 'amb-park'
    | 'amb-rest'
    | 'amb-night'
    | 'amb-traffic'
    | 'achievement-complete'
    | 'amb-airport'
    | 'amb-morning'
    | 'amb-day'
    | 'amb-evening'
    | 'amb-beach'
    | 'amb-birds-evening'
    | 'amb-water'
    | 'amb-water-empty'
    | 'amb-rain'
    | 'amb-cafe'
    | 'amb-cafe-counter'
    | 'amb-cafe-pos'
    | 'coffee-machine'
    | 'sfx-crash'
    | 'coin-insert'
    | 'drink-water'
    | 'drink-cup'
    | 'drink-coffee'
    | 'eat-food'
    | 'vending-coin'
    | 'lock-clunk'
    | 'lock-beep'
    | 'lock-heavy'
    | 'unlock-clunk'
    | 'unlock-beep'
    | 'unlock-heavy'
    | 'vending-can'
    | 'amb-garage'
    | 'amb-welding'
    | 'seat-sit'
    | 'step-approach'
    | 'ui-key-number'
    | 'ui-purchase'
    | 'ui-move'
    | 'ui-select'
    | 'ui-open'
    | 'ui-close'
    | 'ui-error'
    | 'ui-confirm'
    | 'ui-cancel'
    | 'amb-airport-announce'
    | 'amb-airport-food'
    | 'aircraft-flyover';

import url_achievement_complete from '../../assets/achievement-complete-B2f_C2i6.mp3';
import url_aircraft_flyover from '../../assets/aircraft-flyover-edY9RkGu.mp3';
import url_amb_airport_announce from '../../assets/amb-airport-announce-Bn14uNmB.mp3';
import url_amb_airport_food from '../../assets/amb-airport-food-CFPnVsQ-.mp3';
import url_amb_airport from '../../assets/amb-airport-CNgsQjQ8.mp3';
import url_amb_beach from '../../assets/amb-beach-C-r49k1F.mp3';
import url_amb_birds_evening from '../../assets/amb-birds-evening-By3DPMTC.mp3';
import url_amb_cafe_counter from '../../assets/amb-cafe-counter-DUXRjOB2.mp3';
import url_amb_cafe_pos from '../../assets/amb-cafe-pos-DSX17nRs.mp3';
import url_amb_cafe from '../../assets/amb-cafe-BCf5NrCN.mp3';
import url_amb_day from '../../assets/amb-day-CUtf0Z8w.mp3';
import url_amb_evening from '../../assets/amb-evening-C069keMo.mp3';
import url_amb_garage from '../../assets/amb-garage-BeInVRPf.mp3';
import url_amb_hospital from '../../assets/amb-hospital-pFJ79lfj.mp3';
import url_amb_market from '../../assets/amb-market-C4zl6PF7.mp3';
import url_amb_morning from '../../assets/amb-morning-Bv9yysE1.mp3';
import url_amb_night from '../../assets/amb-night-CPqY2XdD.mp3';
import url_amb_park from '../../assets/amb-park-DbiUzUcx.mp3';
import url_amb_rain from '../../assets/amb-rain-BIxq0sct.mp3';
import url_amb_rest from '../../assets/amb-rest-C4YxW-Dw.mp3';
import url_amb_shop from '../../assets/amb-shop-B4FDDK8p.mp3';
import url_amb_street from '../../assets/amb-street-rKgZz4-o.mp3';
import url_amb_traffic from '../../assets/amb-traffic-1FqFg0li.mp3';
import url_amb_water_empty from '../../assets/amb-water-empty-DlnDneBW.mp3';
import url_amb_water from '../../assets/amb-water-Dc0ufUcz.mp3';
import url_amb_welding from '../../assets/amb-welding-DdYETJyM.mp3';
import url_coffee_machine from '../../assets/coffee-machine-DeoVhvsj.mp3';
import url_door_close from './audio/samples/musicnation782-car-door-shut-297266.mp3';
import url_door_left_close from '../../assets/door-left-close-Dyw1JHUH.mp3';
import url_door_left_open from '../../assets/door-left-open-DGhOpYKS.mp3';
import url_door_open from './audio/samples/musicnation782-car-door-open-297265.mp3';
import url_door_right_close from '../../assets/door-right-close-C4anJ8I5.mp3';
import url_door_right_open from '../../assets/door-right-open-B6eg41ii.mp3';
import url_drink_coffee from '../../assets/drink-coffee-BNu4RaBL.mp3';
import url_drink_cup from '../../assets/drink-cup-C9m0PmGy.mp3';
import url_drink_water from '../../assets/drink-water-DruATyPX.mp3';
import url_eat_food from '../../assets/eat-food-CkFZkT9m.mp3';
import url_engine_a_idle from '../../assets/engine-a-idle-CuVBhnvE.mp3';
import url_engine_a_rev from '../../assets/engine-a-rev-DSfwbvWS.mp3';
import url_engine_a_start from '../../assets/engine-a-start-BfGjomXc.mp3';
import url_engine_b_idle from '../../assets/engine-b-idle-DLl926DF.mp3';
import url_engine_b_rev from '../../assets/engine-b-rev-Cz8WJTwo.mp3';
import url_engine_b_start from '../../assets/engine-b-start-JyjRs3qV.mp3';
import url_engine_base from '../../assets/engine-base-DN8_stWo.mp3';
import url_engine_bus_idle from '../../assets/engine-bus-idle-iksY0HHC.mp3';
import url_engine_bus_load from '../../assets/engine-bus-load-BDZUvWqr.mp3';
import url_engine_bus_rev from '../../assets/engine-bus-rev-Cq9WHQek.mp3';
import url_engine_bus_start from '../../assets/engine-bus-start-C_J7vCIW.mp3';
import url_engine_c_idle from '../../assets/engine-c-idle-BU36C-ND.mp3';
import url_engine_c_rev from '../../assets/engine-c-rev-B-DHrrLV.mp3';
import url_engine_c_start from '../../assets/engine-c-start-BqV9v-2v.mp3';
import url_engine_dmax_idle from '../../assets/engine-dmax-idle-D75CNl39.mp3';
import url_engine_dmax_load from '../../assets/engine-dmax-load-8VRx6GGo.mp3';
import url_engine_dmax_rev from '../../assets/engine-dmax-rev-Cy2l3ym8.mp3';
import url_engine_dmax_start from '../../assets/engine-dmax-start-DJ3YLm64.mp3';
import url_engine_hatch_idle from '../../assets/engine-hatch-idle-DuSlI8gN.mp3';
import url_engine_hatch_load from '../../assets/engine-hatch-load-Pt1Hkom-.mp3';
import url_engine_hatch_rev from '../../assets/engine-hatch-rev-DVZ9oKc2.mp3';
import url_engine_hatch_start from '../../assets/engine-hatch-start-ZEP6_WSU.mp3';
import url_engine_hiace_idle from '../../assets/engine-hiace-idle-pW9cDmel.mp3';
import url_engine_hiace_load from '../../assets/engine-hiace-load-CpWeyJH4.mp3';
import url_engine_hiace_rev from '../../assets/engine-hiace-rev-Cipk2mX2.mp3';
import url_engine_hiace_start from '../../assets/engine-hiace-start-DOprM45v.mp3';
import url_engine_moto_idle from '../../assets/engine-moto-idle-DPTQSomy.mp3';
import url_engine_moto_load from '../../assets/engine-moto-load-z0viw66Z.mp3';
import url_engine_moto_rev from '../../assets/engine-moto-rev-DCc77MnS.mp3';
import url_engine_moto_start from '../../assets/engine-moto-start-5TuseRuz.mp3';
import url_engine_revo_idle from '../../assets/engine-revo-idle-CRFY6q8S.mp3';
import url_engine_revo_load from '../../assets/engine-revo-load-9b1viZq8.mp3';
import url_engine_revo_rev from '../../assets/engine-revo-rev-CLToAhQQ.mp3';
import url_engine_revo_start from '../../assets/engine-revo-start-DDZY76F_.mp3';
import url_gear_shift from '../../assets/gear-shift-FSfeElP2.mp3';
import url_horn from '../../assets/horn-BQmTTvJ5.mp3';
import url_level_up from '../../assets/level-up-DHf4bnn6.mp3';
import url_lock_beep from '../../assets/lock-beep-CX5JYhLE.mp3';
import url_lock_clunk from '../../assets/lock-clunk-pSohWxHx.mp3';
import url_lock_heavy from '../../assets/lock-heavy-CCNA2B4D.mp3';
import url_lock from '../../assets/lock-HHW3-r8p.mp3';
import url_mission_unlock from '../../assets/mission-unlock-AiSXN1qq.mp3';
import url_new_job from '../../assets/new-job-SBSFSdym.mp3';
import url_refuel from '../../assets/refuel-CSlNf4oL.mp3';
import url_reverse from '../../assets/reverse-QqJSvqHm.mp3';
import url_sfx_crash from '../../assets/sfx-crash-D7w4h9m9.mp3';
import url_ui_cancel from '../../assets/ui-cancel-B4i3yajo.mp3';
import url_ui_close from './audio/samples/tommasomotteran-ui-back-button-sound-effect-soft-menu-navigation-click-644308.mp3';
import url_ui_confirm from '../../assets/ui-confirm-Dt80vqPg.mp3';
import url_ui_error from './audio/samples/turning_pages-low-ui-error-buzz-608634.mp3';
import url_ui_move from './audio/samples/turning_pages-soft-ui-hover-tick-608625.mp3';
import url_ui_open from './audio/samples/chisper-ui-pop-up-open-634801.mp3';
import url_ui_purchase from '../../assets/ui-purchase-DD5mZ1WT.mp3';
import url_ui_select from './audio/samples/freesound_community-menu-selection-102220.mp3';
import url_unlock_beep from './audio/samples/arunangshubanerjee-old-maruti-car-unlock-sound-keyless-entry-beep-327691.mp3';
import url_unlock_clunk from '../../assets/unlock-clunk-BrjOIBHL.mp3';
import url_unlock_heavy from '../../assets/unlock-heavy-BM5NB9d9.mp3';
import url_unlock from '../../assets/unlock-BScqSDwo.mp3';
import url_vending_can from '../../assets/vending-can-5eMfgYAh.mp3';
import url_vending_coin from '../../assets/vending-coin-32a_ZOBO.mp3';

import url_ui_key_number from './audio/samples/ui-key-number.mp3';

import url_board_seat from './audio/samples/seat-sit.mp3';
import url_board_step from './audio/samples/step-approach.mp3';

import url_starter_failed from './audio/samples/starter-failed.mp3';
import url_ignition_key_in from './audio/samples/ignition-key-in.mp3';
import url_ignition_key_out from './audio/samples/ignition-key-out.mp3';

import url_motorcycle_dismount from './audio/samples/motorcycle-dismount.mp3';

export const SAMPLE_IMPORTS: Partial<Record<SampleSlot, string>> = {
    'motorcycle-dismount': url_motorcycle_dismount,
    'starter-failed': url_starter_failed,
    'ignition-key-in': url_ignition_key_in,
    'ignition-key-out': url_ignition_key_out,
    'achievement-complete': url_achievement_complete,
    'aircraft-flyover': url_aircraft_flyover,
    'amb-airport-announce': url_amb_airport_announce,
    'amb-airport-food': url_amb_airport_food,
    'amb-airport': url_amb_airport,
    'amb-beach': url_amb_beach,
    'amb-birds-evening': url_amb_birds_evening,
    'amb-cafe-counter': url_amb_cafe_counter,
    'amb-cafe-pos': url_amb_cafe_pos,
    'amb-cafe': url_amb_cafe,
    'amb-day': url_amb_day,
    'amb-evening': url_amb_evening,
    'amb-garage': url_amb_garage,
    'amb-hospital': url_amb_hospital,
    'amb-market': url_amb_market,
    'amb-morning': url_amb_morning,
    'amb-night': url_amb_night,
    'amb-park': url_amb_park,
    'amb-rain': url_amb_rain,
    'amb-rest': url_amb_rest,
    'amb-shop': url_amb_shop,
    'amb-street': url_amb_street,
    'amb-traffic': url_amb_traffic,
    'amb-water-empty': url_amb_water_empty,
    'amb-water': url_amb_water,
    'amb-welding': url_amb_welding,
    'coffee-machine': url_coffee_machine,
    'door-close': url_door_close,
    'door-left-close': url_door_left_close,
    'door-left-open': url_door_left_open,
    'door-open': url_door_open,
    'door-right-close': url_door_right_close,
    'door-right-open': url_door_right_open,
    'drink-coffee': url_drink_coffee,
    'drink-cup': url_drink_cup,
    'drink-water': url_drink_water,
    'eat-food': url_eat_food,
    'engine-a-idle': url_engine_a_idle,
    'engine-a-rev': url_engine_a_rev,
    'engine-a-start': url_engine_a_start,
    'engine-b-idle': url_engine_b_idle,
    'engine-b-rev': url_engine_b_rev,
    'engine-b-start': url_engine_b_start,
    'engine-base': url_engine_base,
    'engine-bus-idle': url_engine_bus_idle,
    'engine-bus-load': url_engine_bus_load,
    'engine-bus-rev': url_engine_bus_rev,
    'engine-bus-start': url_engine_bus_start,
    'engine-c-idle': url_engine_c_idle,
    'engine-c-rev': url_engine_c_rev,
    'engine-c-start': url_engine_c_start,
    'engine-dmax-idle': url_engine_dmax_idle,
    'engine-dmax-load': url_engine_dmax_load,
    'engine-dmax-rev': url_engine_dmax_rev,
    'engine-dmax-start': url_engine_dmax_start,
    'engine-hatch-idle': url_engine_hatch_idle,
    'engine-hatch-load': url_engine_hatch_load,
    'engine-hatch-rev': url_engine_hatch_rev,
    'engine-hatch-start': url_engine_hatch_start,
    'engine-hiace-idle': url_engine_hiace_idle,
    'engine-hiace-load': url_engine_hiace_load,
    'engine-hiace-rev': url_engine_hiace_rev,
    'engine-hiace-start': url_engine_hiace_start,
    'engine-moto-idle': url_engine_moto_idle,
    'engine-moto-load': url_engine_moto_load,
    'engine-moto-rev': url_engine_moto_rev,
    'engine-moto-start': url_engine_moto_start,
    'engine-revo-idle': url_engine_revo_idle,
    'engine-revo-load': url_engine_revo_load,
    'engine-revo-rev': url_engine_revo_rev,
    'engine-revo-start': url_engine_revo_start,
    'gear-shift': url_gear_shift,
    'horn': url_horn,
    'level-up': url_level_up,
    'lock-beep': url_lock_beep,
    'lock-clunk': url_lock_clunk,
    'lock-heavy': url_lock_heavy,
    'lock': url_lock,
    'mission-unlock': url_mission_unlock,
    'new-job': url_new_job,
    'refuel': url_refuel,
    'reverse': url_reverse,
    'sfx-crash': url_sfx_crash,
    'ui-cancel': url_ui_cancel,
    'ui-close': url_ui_close,
    'ui-confirm': url_ui_confirm,
    'ui-error': url_ui_error,
    'ui-move': url_ui_move,
    'ui-open': url_ui_open,
    'ui-purchase': url_ui_purchase,
    'ui-select': url_ui_select,
    'ui-key-number': url_ui_key_number,
    'seat-sit': url_board_seat,
    'step-approach': url_board_step,
    'unlock-beep': url_unlock_beep,
    'unlock-clunk': url_unlock_clunk,
    'unlock-heavy': url_unlock_heavy,
    'unlock': url_unlock,
    'vending-can': url_vending_can,
    'vending-coin': url_vending_coin,
};

export const SAMPLE_SLOTS: SampleSlot[] = ['motorcycle-dismount', 'starter-failed', 'ignition-key-in', 'ignition-key-out', 'seat-sit', 'step-approach', 'engine-base', 'engine-a-start', 'engine-a-idle', 'engine-a-rev', 'engine-b-start', 'engine-b-idle', 'engine-b-rev', 'engine-c-start', 'engine-c-idle', 'engine-c-rev', 'engine-hatch-start', 'engine-hatch-idle', 'engine-hatch-rev', 'engine-hatch-load', 'engine-dmax-start', 'engine-dmax-idle', 'engine-dmax-rev', 'engine-dmax-load', 'engine-revo-start', 'engine-revo-idle', 'engine-revo-rev', 'engine-revo-load', 'engine-hiace-start', 'engine-hiace-idle', 'engine-hiace-rev', 'engine-hiace-load', 'engine-bus-start', 'engine-bus-idle', 'engine-bus-rev', 'engine-bus-load', 'engine-moto-start', 'engine-moto-idle', 'engine-moto-rev', 'engine-moto-load', 'gear-shift', 'reverse', 'door-left-open', 'door-left-close', 'door-right-open', 'door-right-close', 'door-open', 'door-close', 'lock', 'unlock', 'horn', 'refuel', 'level-up', 'new-job', 'mission-unlock', 'amb-market', 'amb-hospital', 'amb-shop', 'amb-street', 'amb-park', 'amb-rest', 'amb-night', 'amb-traffic', 'achievement-complete', 'amb-airport', 'amb-morning', 'amb-day', 'amb-evening', 'amb-beach', 'amb-birds-evening', 'amb-water', 'amb-water-empty', 'amb-rain', 'amb-cafe', 'amb-cafe-counter', 'amb-cafe-pos', 'coffee-machine', 'sfx-crash', 'coin-insert', 'drink-water', 'drink-cup', 'drink-coffee', 'eat-food', 'vending-coin', 'lock-clunk', 'lock-beep', 'lock-heavy', 'unlock-clunk', 'unlock-beep', 'unlock-heavy', 'vending-can', 'amb-garage', 'amb-welding', 'ui-key-number', 'ui-purchase', 'ui-move', 'ui-select', 'ui-open', 'ui-close', 'ui-error', 'ui-confirm', 'ui-cancel', 'amb-airport-announce', 'amb-airport-food', 'aircraft-flyover'];
