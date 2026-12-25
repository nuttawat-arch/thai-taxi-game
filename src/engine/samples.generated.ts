// ไฟล์นี้สร้างโดย scripts/make-samples.mjs ห้ามแก้ด้วยมือ
// วางไฟล์เสียงใน src/engine/audio/samples/ แล้วรันสคริปต์ใหม่
export type SampleSlot =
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

import url_achievement_complete from './audio/samples/achievement-complete.mp3';
import url_aircraft_flyover from './audio/samples/aircraft-flyover.mp3';
import url_amb_airport_announce from './audio/samples/amb-airport-announce.mp3';
import url_amb_airport_food from './audio/samples/amb-airport-food.mp3';
import url_amb_airport from './audio/samples/amb-airport.mp3';
import url_amb_beach from './audio/samples/amb-beach.mp3';
import url_amb_birds_evening from './audio/samples/amb-birds-evening.mp3';
import url_amb_cafe_counter from './audio/samples/amb-cafe-counter.mp3';
import url_amb_cafe_pos from './audio/samples/amb-cafe-pos.mp3';
import url_amb_cafe from './audio/samples/amb-cafe.mp3';
import url_amb_day from './audio/samples/amb-day.mp3';
import url_amb_evening from './audio/samples/amb-evening.mp3';
import url_amb_garage from './audio/samples/amb-garage.mp3';
import url_amb_hospital from './audio/samples/amb-hospital.mp3';
import url_amb_market from './audio/samples/amb-market.mp3';
import url_amb_morning from './audio/samples/amb-morning.mp3';
import url_amb_night from './audio/samples/amb-night.mp3';
import url_amb_park from './audio/samples/amb-park.mp3';
import url_amb_rain from './audio/samples/amb-rain.mp3';
import url_amb_rest from './audio/samples/amb-rest.mp3';
import url_amb_shop from './audio/samples/amb-shop.mp3';
import url_amb_street from './audio/samples/amb-street.mp3';
import url_amb_traffic from './audio/samples/amb-traffic.mp3';
import url_amb_water_empty from './audio/samples/amb-water-empty.mp3';
import url_amb_water from './audio/samples/amb-water.mp3';
import url_amb_welding from './audio/samples/amb-welding.mp3';
import url_coffee_machine from './audio/samples/coffee-machine.mp3';
import url_door_close from './audio/samples/door-close.mp3';
import url_door_left_close from './audio/samples/door-left-close.mp3';
import url_door_left_open from './audio/samples/door-left-open.mp3';
import url_door_open from './audio/samples/door-open.mp3';
import url_door_right_close from './audio/samples/door-right-close.mp3';
import url_door_right_open from './audio/samples/door-right-open.mp3';
import url_drink_coffee from './audio/samples/drink-coffee.mp3';
import url_drink_cup from './audio/samples/drink-cup.mp3';
import url_drink_water from './audio/samples/drink-water.mp3';
import url_eat_food from './audio/samples/eat-food.mp3';
import url_engine_a_idle from './audio/samples/engine-a-idle.mp3';
import url_engine_a_rev from './audio/samples/engine-a-rev.mp3';
import url_engine_a_start from './audio/samples/engine-a-start.mp3';
import url_engine_b_idle from './audio/samples/engine-b-idle.mp3';
import url_engine_b_rev from './audio/samples/engine-b-rev.mp3';
import url_engine_b_start from './audio/samples/engine-b-start.mp3';
import url_engine_base from './audio/samples/engine-base.mp3';
import url_engine_bus_idle from './audio/samples/engine-bus-idle.mp3';
import url_engine_bus_load from './audio/samples/engine-bus-load.mp3';
import url_engine_bus_rev from './audio/samples/engine-bus-rev.mp3';
import url_engine_bus_start from './audio/samples/engine-bus-start.mp3';
import url_engine_c_idle from './audio/samples/engine-c-idle.mp3';
import url_engine_c_rev from './audio/samples/engine-c-rev.mp3';
import url_engine_c_start from './audio/samples/engine-c-start.mp3';
import url_engine_dmax_idle from './audio/samples/engine-dmax-idle.mp3';
import url_engine_dmax_load from './audio/samples/engine-dmax-load.mp3';
import url_engine_dmax_rev from './audio/samples/engine-dmax-rev.mp3';
import url_engine_dmax_start from './audio/samples/engine-dmax-start.mp3';
import url_engine_hatch_idle from './audio/samples/engine-hatch-idle.mp3';
import url_engine_hatch_load from './audio/samples/engine-hatch-load.mp3';
import url_engine_hatch_rev from './audio/samples/engine-hatch-rev.mp3';
import url_engine_hatch_start from './audio/samples/engine-hatch-start.mp3';
import url_engine_hiace_idle from './audio/samples/engine-hiace-idle.mp3';
import url_engine_hiace_load from './audio/samples/engine-hiace-load.mp3';
import url_engine_hiace_rev from './audio/samples/engine-hiace-rev.mp3';
import url_engine_hiace_start from './audio/samples/engine-hiace-start.mp3';
import url_engine_moto_idle from './audio/samples/engine-moto-idle.mp3';
import url_engine_moto_load from './audio/samples/engine-moto-load.mp3';
import url_engine_moto_rev from './audio/samples/engine-moto-rev.mp3';
import url_engine_moto_start from './audio/samples/engine-moto-start.mp3';
import url_engine_revo_idle from './audio/samples/engine-revo-idle.mp3';
import url_engine_revo_load from './audio/samples/engine-revo-load.mp3';
import url_engine_revo_rev from './audio/samples/engine-revo-rev.mp3';
import url_engine_revo_start from './audio/samples/engine-revo-start.mp3';
import url_gear_shift from './audio/samples/gear-shift.mp3';
import url_horn from './audio/samples/horn.mp3';
import url_level_up from './audio/samples/level-up.mp3';
import url_lock_beep from './audio/samples/lock-beep.mp3';
import url_lock_clunk from './audio/samples/lock-clunk.mp3';
import url_lock_heavy from './audio/samples/lock-heavy.mp3';
import url_lock from './audio/samples/lock.mp3';
import url_mission_unlock from './audio/samples/mission-unlock.mp3';
import url_new_job from './audio/samples/new-job.mp3';
import url_refuel from './audio/samples/refuel.mp3';
import url_reverse from './audio/samples/reverse.mp3';
import url_sfx_crash from './audio/samples/sfx-crash.mp3';
import url_ui_cancel from './audio/samples/ui-cancel.mp3';
import url_ui_close from './audio/samples/ui-close.mp3';
import url_ui_confirm from './audio/samples/ui-confirm.mp3';
import url_ui_error from './audio/samples/ui-error.mp3';
import url_ui_key_number from './audio/samples/ui-key-number.mp3';
import url_ui_move from './audio/samples/ui-move.mp3';
import url_ui_open from './audio/samples/ui-open.mp3';
import url_ui_purchase from './audio/samples/ui-purchase.mp3';
import url_ui_select from './audio/samples/ui-select.mp3';
import url_unlock_beep from './audio/samples/unlock-beep.mp3';
import url_unlock_clunk from './audio/samples/unlock-clunk.mp3';
import url_unlock_heavy from './audio/samples/unlock-heavy.mp3';
import url_unlock from './audio/samples/unlock.mp3';
import url_vending_can from './audio/samples/vending-can.mp3';
import url_vending_coin from './audio/samples/vending-coin.mp3';

export const SAMPLE_IMPORTS: Partial<Record<SampleSlot, string>> = {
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
    'ui-key-number': url_ui_key_number,
    'ui-move': url_ui_move,
    'ui-open': url_ui_open,
    'ui-purchase': url_ui_purchase,
    'ui-select': url_ui_select,
    'unlock-beep': url_unlock_beep,
    'unlock-clunk': url_unlock_clunk,
    'unlock-heavy': url_unlock_heavy,
    'unlock': url_unlock,
    'vending-can': url_vending_can,
    'vending-coin': url_vending_coin,
};

export const SAMPLE_SLOTS: SampleSlot[] = ['engine-base', 'engine-a-start', 'engine-a-idle', 'engine-a-rev', 'engine-b-start', 'engine-b-idle', 'engine-b-rev', 'engine-c-start', 'engine-c-idle', 'engine-c-rev', 'engine-hatch-start', 'engine-hatch-idle', 'engine-hatch-rev', 'engine-hatch-load', 'engine-dmax-start', 'engine-dmax-idle', 'engine-dmax-rev', 'engine-dmax-load', 'engine-revo-start', 'engine-revo-idle', 'engine-revo-rev', 'engine-revo-load', 'engine-hiace-start', 'engine-hiace-idle', 'engine-hiace-rev', 'engine-hiace-load', 'engine-bus-start', 'engine-bus-idle', 'engine-bus-rev', 'engine-bus-load', 'engine-moto-start', 'engine-moto-idle', 'engine-moto-rev', 'engine-moto-load', 'gear-shift', 'reverse', 'door-left-open', 'door-left-close', 'door-right-open', 'door-right-close', 'door-open', 'door-close', 'lock', 'unlock', 'horn', 'refuel', 'level-up', 'new-job', 'mission-unlock', 'amb-market', 'amb-hospital', 'amb-shop', 'amb-street', 'amb-park', 'amb-rest', 'amb-night', 'amb-traffic', 'achievement-complete', 'amb-airport', 'amb-morning', 'amb-day', 'amb-evening', 'amb-beach', 'amb-birds-evening', 'amb-water', 'amb-water-empty', 'amb-rain', 'amb-cafe', 'amb-cafe-counter', 'amb-cafe-pos', 'coffee-machine', 'sfx-crash', 'coin-insert', 'drink-water', 'drink-cup', 'drink-coffee', 'eat-food', 'vending-coin', 'lock-clunk', 'lock-beep', 'lock-heavy', 'unlock-clunk', 'unlock-beep', 'unlock-heavy', 'vending-can', 'amb-garage', 'amb-welding', 'ui-key-number', 'ui-purchase', 'ui-move', 'ui-select', 'ui-open', 'ui-close', 'ui-error', 'ui-confirm', 'ui-cancel', 'amb-airport-announce', 'amb-airport-food', 'aircraft-flyover'];
