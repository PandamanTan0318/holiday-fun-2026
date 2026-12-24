import type { Order } from '../../lords-a-leaping/src/house';
import type { TitleId } from '../../lords-a-leaping/src/titles';

/** Who gets what, and when, for all ten lords to get home from every dish. A null sends a seal home. */
const ORDERS: Readonly<Record<string, readonly (readonly [tick: number, lord: number, title: TitleId | null])[]>> = {
  partridge: [[387, 0, 'rolls']],
  doves: [[321, 0, 'seal'], [1157, 0, null]],
  hens: [[135, 0, 'rod'], [357, 1, 'rod']],
  calling: [[370, 0, 'tin'], [1326, 1, 'seal'], [1326, 8, 'tin'], [3021, 1, null]],
  rings: [[110, 0, 'robes'], [240, 1, 'seal'], [680, 0, 'rolls'], [862, 0, 'rolls'], [1328, 0, 'rod'], [1484, 1, null]],
  geese: [[276, 0, 'stool'], [461, 0, 'stool']],
  swans: [[104, 0, 'bath'], [308, 2, 'seal'], [314, 1, 'rolls'], [496, 2, null]],
  maids: [[109, 0, 'robes'], [247, 1, 'seal'], [987, 0, 'sack'], [987, 1, null]],
  ladies: [[847, 1, 'bath'], [1086, 0, 'rod'], [1122, 0, 'tin'], [1965, 0, 'stool']],
  lords: [[110, 0, 'robes'], [224, 1, 'seal'], [484, 0, 'rolls'], [666, 1, null], [666, 2, 'rod'], [1152, 2, 'stool']],
  pipers: [[84, 0, 'robes'], [247, 0, 'rod'], [282, 1, 'seal'], [408, 0, 'bath'], [942, 1, null], [960, 0, 'sack'], [1874, 7, 'rolls']],
  drummers: [[188, 0, 'rod'], [254, 1, 'seal'], [389, 0, 'robes'], [957, 0, 'rolls'], [1252, 1, null], [2094, 0, 'tin'], [2256, 0, 'bath'], [2367, 3, 'seal'], [2911, 3, null], [3167, 4, 'stool']],
};
export const SITTINGS: Readonly<Record<string, readonly Order[]>> = Object.fromEntries(
  Object.entries(ORDERS).map(([id, orders]) => [id, orders.map(([tick, lord, title]) => ({ tick, lord, title }))]),
);
