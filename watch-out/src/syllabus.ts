/** What there is to learn and to see. The home page reads this too, so it stays light. */
export const COURSE = [
  { id: 'off', name: 'Moving off', about: 'Follow the wreaths. Miss the village.', light: 'afternoon' },
  { id: 'drops', name: 'Deliveries', about: 'Eight chimneys, dropping from the air.', light: 'dusk' },
  { id: 'low', name: 'Low bridges', about: 'Under things, on purpose.', light: 'morning' },
  { id: 'moving', name: 'Moving targets', about: 'The night mail, and three boats.', light: 'night' },
  { id: 'fog', name: 'Poor visibility', about: 'Seven chimneys in thick fog.', light: 'fog' },
  { id: 'park', name: 'Parking', about: 'On a roof. Quietly.', light: 'aurora' },
  { id: 'test', name: 'The test', about: 'All of it, before the sun comes up.', light: 'dawn' },
] as const;
export type LessonId = (typeof COURSE)[number]['id'];
export type Light = (typeof COURSE)[number]['light'];
export const LIGHTS: readonly Light[] = ['afternoon', 'dusk', 'night', 'aurora', 'fog', 'dawn', 'morning'];

/** Things to come across on a drive, and what Brenda makes of them. */
export const SIGHTS = [
  { id: 'santa', name: 'A cyclist in red', line: 'Don’t stare. It’s the only thing he’s allowed to drive.' },
  { id: 'pupil', name: 'Last year’s pupil', line: 'That’s Keith’s sleigh. Keith said he didn’t need lessons.' },
  { id: 'yeti', name: 'A yeti, building a human', line: 'It’s got your nose, look.' },
  { id: 'whale', name: 'A whale in a bobble hat', line: 'Somebody knitted that. Think about how long that took.' },
  { id: 'balloon', name: 'Penguins, by balloon', line: 'Wrong pole. They’ll have been going for months.' },
  { id: 'saucer', name: 'Visitors', line: 'Give way to anything from the left. Or from Neptune.' },
  { id: 'picnic', name: 'Polar bears having a picnic', line: 'Wave. Don’t land. Just wave.' },
  { id: 'skaters', name: 'The skating club', line: 'They’ve been trying to spell NOEL since October.' },
  { id: 'henge', name: 'Presenthenge', line: 'Nobody knows who put it there, or whether they kept the receipt.' },
  { id: 'cat', name: 'The town clock cat', line: 'She’s not stuck. She’s management.' },
] as const;
export type SightId = (typeof SIGHTS)[number]['id'];

/** More than this many minors and it’s a fail, as it is on the roads. */
export const MOST_MINORS = 15;
