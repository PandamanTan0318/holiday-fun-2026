/** What sort of thing a building is, which is what the others mind about. */
export type Sort = 'homes' | 'shops' | 'green' | 'public' | 'roads';
export const SORTS: readonly Sort[] = ['homes', 'shops', 'green', 'public', 'roads'];
export const SORT_NAMES: Readonly<Record<Sort, string>> = { homes: 'homes', shops: 'shops', green: 'green things', public: 'public buildings', roads: 'traffic' };

export interface Building {
  readonly id: string;
  readonly name: string;
  readonly sort: Sort;
  /** What it’s worth to be next to each sort. */
  readonly likes: Readonly<Partial<Record<Sort, number>>>;
  /** Anything it does that isn’t about who’s next to it. */
  readonly knack?: 'any' | 'mix' | 'count';
  /** How soon it turns up: 1 is from the start. */
  readonly from: number;
  /** What the application says. */
  readonly pitch: string;
  /** Letters from next door, for when that went well, and when it didn’t. */
  readonly cheer: string;
  readonly moan: string;
  /** What it’s called in a carol, after “stood a lowly”. */
  readonly lowly: string;
  /** Where exactly. */
  readonly spot: string;
}

export const BUILDINGS: readonly Building[] = [
  { id: 'terrace', name: 'Terraced houses', sort: 'homes', likes: { homes: 1, green: 2, shops: 1, roads: -2 }, from: 1,
    pitch: 'Six houses holding each other up.',
    cheer: 'We can hear next door’s whole conversation. It’s better than the wireless.', moan: 'I’ve counted the camels going past my bedroom. I’m up to nine hundred, and it’s Tuesday.',
    lowly: 'terraced house', spot: 'Number 14 had a box room.' },
  { id: 'tower', name: 'Tower block', sort: 'homes', likes: { roads: 2, shops: 2, green: 1, homes: -1 }, from: 2,
    pitch: 'Streets in the sky. The lift’s being looked at.',
    cheer: 'You can see Jerusalem from the ninth floor. You have to, the lift won’t go back down.', moan: 'It’s blocked my sun. I had one sun.',
    lowly: 'tower block', spot: 'It was on the ninth floor, and the lift was out. The shepherds were very good about it.' },
  { id: 'bungalow', name: 'Bungalows', sort: 'homes', likes: { green: 3, homes: 1, roads: -3, public: -1 }, from: 2,
    pitch: 'For people who’ve had enough of stairs.',
    cheer: 'It’s lovely and quiet. I heard a lizard.', moan: 'We moved here for the quiet, and we’ve written to you nineteen times to say so.',
    lowly: 'bungalow', spot: 'Mrs Abigail at number 3 gave up her good settee.' },
  { id: 'inn', name: 'Inn', sort: 'shops', likes: { roads: 2, shops: 1, public: 1, homes: -1 }, from: 1,
    pitch: 'Forty beds. They’re all taken.',
    cheer: 'It’s full every single night. I don’t know who by.', moan: 'There was singing until four. It was one man, and he only knew the chorus.',
    lowly: 'inn', spot: '' },
  { id: 'market', name: 'Market', sort: 'shops', likes: { homes: 2, shops: 1, roads: 1, green: -1 }, from: 1,
    pitch: 'Three for a shekel. Three what is up to you.',
    cheer: 'I went for an onion and came home with a goat. Marvellous.', moan: 'Somebody’s been shouting “lovely figs” outside my window since dawn. They’re not even that nice.',
    lowly: 'market stall', spot: 'It was under the fig stall. The figs were reduced.' },
  { id: 'bakery', name: 'Bakery', sort: 'shops', likes: { homes: 2, public: 1, green: 1, shops: -1 }, from: 1,
    pitch: 'Bethlehem means “house of bread”, so it’s a surprise that nobody’s asked.',
    cheer: 'I wake up at five for the smell. I wasn’t asked to. I just do.', moan: 'Another shop. I’ve only got the one purse.',
    lowly: 'bakery', spot: 'It was round the back by the ovens, and it was the warmest anybody had been all week.' },
  { id: 'fishbar', name: 'Loaves & Fishes', sort: 'shops', likes: { roads: 2, shops: 2, homes: 1, public: -1, green: -1 }, from: 3,
    pitch: 'A fish bar. It says a small portion does five thousand.',
    cheer: 'I ordered for two. I’ve now got twelve baskets left over.', moan: 'My curtains smell of haddock, and we’re forty miles from the sea.',
    lowly: 'fish bar', spot: 'It was behind the counter. They were given a free pickled egg.' },
  { id: 'school', name: 'Primary school', sort: 'public', likes: { homes: 2, green: 2, shops: 1, roads: -3 }, from: 2,
    pitch: 'It does a play every December, and there’s always a row about who’s the innkeeper.',
    cheer: 'My youngest’s third sheep this year. She’s been practising being cold.', moan: 'I live by a school with a road through it, and I don’t think either of them’s enjoying it.',
    lowly: 'primary school', spot: 'It was in the hall. There were already costumes.' },
  { id: 'library', name: 'Library', sort: 'public', likes: { green: 2, homes: 1, public: 1, roads: -2, shops: -1 }, from: 1,
    pitch: 'Scrolls, mostly. Please rewind them.',
    cheer: 'I’ve borrowed the same scroll for eleven years. Nobody’s said a word. They can’t.', moan: 'I tried to read, and somebody reversed a camel.',
    lowly: 'library', spot: 'It was between Local History and Large Print, and everybody whispered.' },
  { id: 'baths', name: 'Swimming baths', sort: 'public', likes: { homes: 2, public: 2, green: 1, roads: -1 }, from: 3,
    pitch: 'No running, no petting, no parting it.',
    cheer: 'I did a whole width. I’m told that’s the short way, but it felt long.', moan: 'There’s a man in there who just walks along the top. It puts you off.',
    lowly: 'swimming baths', spot: 'It was in the changing rooms, and somebody found a warm towel.' },
  { id: 'census', name: 'Census office', sort: 'public', likes: {}, knack: 'count', from: 3,
    pitch: 'Everybody has to come here and be counted. Everybody.',
    cheer: 'They counted me twice. I’ve never felt so noticed.', moan: 'The queue goes past my house, round the back, and past my house again.',
    lowly: 'census office', spot: 'It was at Window 3, so at least the paperwork got done. One was crossed out, and it was changed to three.' },
  { id: 'statue', name: 'Statue of King David', sort: 'public', likes: {}, knack: 'any', from: 2,
    pitch: 'He was from round here. We don’t like to go on about it.',
    cheer: 'It’s a very good likeness. Nobody can say it isn’t.', moan: 'He’s looking straight into my bathroom.',
    lowly: 'statue', spot: 'It was round the back of the plinth, out of the wind.' },
  { id: 'busstation', name: 'Bus station', sort: 'roads', likes: { shops: 3, public: 2, roads: 1, homes: -1, green: -2 }, from: 2,
    pitch: 'Buses haven’t been invented. It’s for when they are.',
    cheer: 'I’ve waited here for two years and I’ve met some lovely people.', moan: 'There’s been a queue outside for months and nothing’s ever come.',
    lowly: 'bus station', spot: 'It was in Bay 6. Three came at once, and they’d brought presents.' },
  { id: 'multistorey', name: 'Multi-storey car park', sort: 'roads', likes: { shops: 3, public: 1, roads: 1, homes: -1, green: -2 }, from: 3,
    pitch: 'Five floors of concrete, for a town with four donkeys.',
    cheer: 'I left my donkey on Level 2. I think it was Level 2. It’s nice to have the choice.', moan: 'They’ve called it “Olive View”, because that’s where the olives were.',
    lowly: 'multi-storey', spot: 'It was on Level 2, by the ticket machine. The star had to come down a bit.' },
  { id: 'camels', name: 'Camel park and ride', sort: 'roads', likes: { roads: 3, shops: 1, green: 1, homes: -2 }, from: 1,
    pitch: 'Park your camel, and ride a different camel.',
    cheer: 'It’s so convenient. I’ve never been so quickly spat on.', moan: 'One of them looked at me over the wall, and I’ve not been the same.',
    lowly: 'camel park', spot: 'It was in the ticket hut. The camels all knelt down, but they do that.' },
  { id: 'roundabout', name: 'Roundabout', sort: 'roads', likes: {}, knack: 'mix', from: 1,
    pitch: 'It’s best with a bit of everything round it, so that there’s somewhere to come off.',
    cheer: 'I’ve been going round it since Thursday. I don’t want to come off.', moan: 'You can’t get anywhere from here. You can only go past it again.',
    lowly: 'roundabout', spot: 'It was in the middle, in the begonias. Three wise men went round it twice.' },
  { id: 'olives', name: 'Olive grove', sort: 'green', likes: { homes: 2, green: 1, public: 1, roads: -1 }, from: 1,
    pitch: 'Eight trees and a bench. The bench has a plaque.',
    cheer: 'I sat on the bench. Then I sat on it again. I’m very happy with the bench.', moan: 'Everything on my washing line’s an olive colour now, and it’s not from the olives.',
    lowly: 'olive grove', spot: 'It was under the third tree, near the bench. There’s a second plaque now.' },
  { id: 'allotments', name: 'Allotments', sort: 'green', likes: { green: 3, homes: 1, public: 0, roads: -2 }, from: 1,
    pitch: 'Somewhere to stand and look at a marrow.',
    cheer: 'My marrow’s the size of a toddler. I’ve given it a name and a hat.', moan: 'I had leeks. I’ve now got a view of some traffic.',
    lowly: 'allotment', spot: 'It was in Mr Boaz’s shed, on a grow bag. He’d just swept it.' },
  { id: 'sheep', name: 'Sheep field', sort: 'green', likes: { green: 3, homes: -1, shops: -1, roads: 0 }, from: 2,
    pitch: 'It needs watching by night. We’ve got some lads.',
    cheer: 'I count them to get off to sleep. The shepherds have asked me to stop shouting out.', moan: 'One’s got into the kitchen and it won’t say how.',
    lowly: 'sheep field', spot: 'It was behind the wall. It saved the shepherds the walk.' },
];
export const building = (id: string): Building => BUILDINGS.find((each) => each.id === id)!;
/** What the shed’s like to be next to. Things that grow don’t mind it. */
export const EYESORE = -2;
