/** Inks a find can be printed in: ink, paper, red, green, yellow and blue. */
export type Ink = 'i' | 'p' | 'r' | 'g' | 'y' | 'b';
export const INKS: Readonly<Record<Ink, string>> = { i: '#17161a', p: '#f3e8cf', r: '#c8321f', g: '#2f7a4d', y: '#e5a520', b: '#3a7fa8' };

export interface Find {
  readonly id: string;
  /** Index into STRATA. */
  readonly in: number;
  readonly name: string;
  /** The museum’s label. */
  readonly label: string;
  /** Drawn in a box 48 across, back to front. */
  readonly art: readonly (readonly [Ink, string])[];
}

const round = (x: number, y: number, r: number, ry = r): string => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0z`;

export const FINDS: readonly Find[] = [
  { id: 'tape', in: 0, name: 'The end of the sticky tape', label: 'Lost on the 23rd of December, and looked for with a fingernail ever since.',
    art: [['i', round(24, 25, 18)], ['y', round(24, 25, 15)], ['i', round(24, 25, 9)], ['p', round(24, 25, 7)], ['i', 'M34 36l11 3-2 6-14-3z'], ['y', 'M34 38l8 2.5-1 3-9-2z']] },
  { id: 'charger', in: 0, name: 'A charger', label: 'Doesn’t fit anything. Kept in case.',
    art: [['i', 'M6 8h18v22H6zM10 2h3v7h-3zM17 2h3v7h-3z'], ['p', 'M9 11h12v16H9zM9 0'], ['i', 'M13 28h4c0 14 8 16 14 12s0-16 8-18l1 4c-6 2 2 12-6 17s-21 1-21-15z'], ['r', 'M36 12h10v13H36z'], ['i', 'M38 6h6v7h-6z']] },
  { id: 'jumper', in: 0, name: 'A novelty jumper', label: 'Worn once. The nose still flashes.',
    art: [['i', 'M14 5h20l12 12-7 10-5-4v21H14V23l-5 4-7-10z'], ['r', 'M16 8h16l10 10-3 5-8-6v24H17V17l-8 6-3-5z'], ['p', 'M18 21h12v10c0 6-12 6-12 0z'], ['i', 'M16 14l4 7M20 24h2v3h-2zM26 24h2v3h-2zM15 13h2l4 8h-3zM33 13h-2l-4 8h3z'], ['y', round(24, 31, 3)]] },
  { id: 'cells', in: 0, name: 'Two AA batteries', label: 'The ones that weren’t included. They were down here.',
    art: [['i', 'M7 10h13v34H7zM10 6h7v5h-7zM27 10h13v34H27zM30 6h7v5h-7z'], ['y', 'M9 12h9v9H9zM29 12h9v9h-9z'], ['p', 'M12 28h3v3h3v3h-3v3h-3v-3H9v-3h3zM29 31h9v3h-9z']] },

  { id: 'furry', in: 1, name: 'A furry thing that talks', label: 'It opened its eyes when we picked it up. It asked if it was still 1998.',
    art: [['i', 'M8 4l10 9h12L40 4l1 16c4 8 3 24-17 24S3 28 7 20z'], ['b', 'M11 10l7 7h12l7-7v11c4 8 1 20-13 20S7 29 11 21z'], ['p', round(24, 27, 11, 9)], ['i', round(19, 24, 4) + round(29, 24, 4)], ['p', round(20, 23, 1.5) + round(30, 23, 1.5)], ['y', 'M21 29h6l-3 5z']] },
  { id: 'cassette', in: 1, name: 'Now That’s What I Call Yule 14', label: 'Side one, sleigh bells. Side two, more sleigh bells.',
    art: [['i', 'M3 10h42v29H3z'], ['r', 'M6 13h36v23H6z'], ['p', 'M10 16h28v13H10z'], ['i', round(17, 22, 4.5) + round(31, 22, 4.5) + 'M21 20h6v4h-6zM13 39l3-6h16l3 6z'], ['p', round(17, 22, 1.5) + round(31, 22, 1.5)]] },
  { id: 'singer', in: 1, name: 'A tree that sings if you walk past', label: 'We’ve all stopped walking past.',
    art: [['i', 'M24 1l12 15h-5l9 12h-6l8 11H6l8-11H8l9-12h-5z'], ['g', 'M24 6l7 9h-4l9 11h-6l7 10H11l7-10h-6l9-11h-4z'], ['i', 'M17 39h14v8H17z'], ['p', round(20, 25, 2.5) + round(28, 25, 2.5)], ['i', round(20, 25, 1) + round(28, 25, 1)], ['r', 'M19 30h10c0 6-10 6-10 0z']] },
  { id: 'phone', in: 1, name: 'A telephone', label: 'Buried for thirty years. Two bars left.',
    art: [['i', 'M13 8h22v38H13zM29 1h4v9h-4z'], ['b', 'M16 11h16v12H16z'], ['i', 'M18 19h2v2h-2zM22 16h2v5h-2z'], ['p', 'M16 27h4v3h-4zM22 27h4v3h-4zM28 27h4v3h-4zM16 33h4v3h-4zM22 33h4v3h-4zM28 33h4v3h-4zM16 39h4v3h-4zM22 39h4v3h-4zM28 39h4v3h-4z']] },

  { id: 'hedgehog', in: 2, name: 'A cheese and pineapple hedgehog', label: 'Still perfectly good, apparently. Nobody’s volunteered.',
    art: [['i', 'M3 38c0-34 42-34 42 0zM10 6l3 14M10 5h3l3 16h-3zM22 1h3v16h-3zM36 5h3l-6 16h-3z'], ['y', 'M7 5h8v7H7zM20 0h8v7h-8zM34 5h8v7h-8zM3 17h7v6H3zM39 17h7v6h-7z'], ['p', 'M7 35c1-24 33-24 34 0z'], ['i', round(14, 28, 2) + round(23, 26, 2) + 'M12 32h14v2H12z'], ['r', round(8, 31, 3)]] },
  { id: 'fondue', in: 2, name: 'A fondue set', label: 'Every house was given two.',
    art: [['i', 'M4 16h40v4c0 12-8 16-20 16S4 32 4 20zM12 35l-5 12h4l5-11zM36 35l5 12h-4l-5-11z'], ['r', 'M8 21h32c0 8-6 11-16 11S8 29 8 21z'], ['y', 'M8 16c8-5 24-5 32 0v3H8zM24 38c6 4 3 8 0 9-3-1-6-5 0-9z'], ['i', 'M14 2h3l5 15h-3zM35 1h3l-7 16h-3z'], ['b', 'M13 0h4l1 6h-4zM35 0h4l-2 6h-4z']] },
  { id: 'trifle', in: 2, name: 'A sherry trifle', label: 'Set. Then set again. We had to use the big drill.',
    art: [['i', 'M5 10h38l-5 28H10zM20 37h8v6h8v4H12v-4h8z'], ['p', 'M9 13h30l-1 6H10z'], ['y', 'M10 20h28l-1 6H11z'], ['r', 'M12 27h24l-1 8H13z'], ['r', round(24, 9, 4)], ['p', round(14, 11, 3) + round(34, 11, 3)], ['g', 'M26 5l5-3-2 5z']] },
  { id: 'hopper', in: 2, name: 'A bouncy hopper', label: 'It’s been trying to get back to the surface since 1974.',
    art: [['i', 'M12 2h5l2 9h10l2-9h5l-1 11c14 12 6 33-11 33S-1 25 13 13z'], ['y', round(24, 28, 15.5)], ['i', round(18, 25, 2.5) + round(30, 25, 2.5) + 'M14 31h20c-2 10-18 10-20 0z'], ['p', 'M17 33h14v2H17z']] },

  { id: 'orange', in: 3, name: 'An orange', label: 'It was all there was in the stocking. Somebody saved it for later.',
    art: [['i', round(24, 27, 18)], ['y', round(24, 27, 15)], ['r', 'M13 34c8 8 20 6 25-5-1 9-8 13-14 13-5 0-9-3-11-8z'], ['i', 'M22 6h4v8h-4z'], ['g', 'M26 9c3-7 11-7 15-5-3 6-9 8-15 5z'], ['p', round(17, 21, 2) + round(22, 18, 1.5)]] },
  { id: 'goose', in: 3, name: 'A mock goose', label: 'It’s potato. The wings are also potato.',
    art: [['i', 'M2 34h44v5c-8 6-36 6-44 0z'], ['p', 'M6 36h36v2c-8 3-28 3-36 0z'], ['i', 'M8 33c0-22 26-25 31-6l5-3v10z'], ['y', 'M12 32c1-16 20-17 24 0z'], ['i', 'M19 20l12 5-2 3-11-5zM17 27l8 1v2l-8-1z'], ['g', 'M36 28l8 4-8 2zM5 30l7 3-7 1z']] },
  { id: 'helmet', in: 3, name: 'A tin hat with holly on it', label: 'Regulations didn’t say you couldn’t.',
    art: [['i', 'M8 30c0-28 32-28 32 0l7 5v4H1v-4z'], ['g', 'M11 30c1-22 25-22 26 0l5 5H6z'], ['i', 'M11 27h26v4H11z'], ['p', 'M20 19l-9-5 1 8 7 2zM27 19l9-5-1 8-7 2z'], ['r', round(23.5, 20, 3.5) + round(20, 25, 2.5) + round(28, 25, 2.5)]] },
  { id: 'chain', in: 3, name: 'A paper chain', label: 'Made from envelopes, ration books, and one page of something secret.',
    art: [['i', round(10, 14, 9) + round(24, 24, 10) + round(38, 34, 9)], ['r', round(10, 14, 6.5)], ['p', round(24, 24, 7.5)], ['b', round(38, 34, 6.5)], ['i', round(10, 14, 4) + round(24, 24, 4.5) + round(38, 34, 4)]] },

  { id: 'hat', in: 4, name: 'A top hat', label: 'Blew off on Christmas morning, 1843. Still very cross.',
    art: [['i', 'M12 4h24l-2 30h13v7H1v-7h13z'], ['r', 'M14 26h20v6H14z'], ['p', 'M16 7h3l1 16h-3zM22 8h2v12h-2z']] },
  { id: 'sixpence', in: 4, name: 'The sixpence', label: 'From the pudding. Along with somebody’s tooth.',
    art: [['i', round(20, 23, 18)], ['p', round(20, 23, 15)], ['i', round(20, 23, 12.5)], ['p', 'M16 14c8-3 11 3 10 8l3 3-3 2c0 6-6 6-8 8h-6c4-7-2-15 4-21z'], ['i', 'M34 31h11c1 5-1 7-2 14h-3l-1-6-1 6h-3c0-7-3-9-1-14z'], ['p', 'M36 33h7c0 3-1 4-2 8h-3c0-4-2-5-2-8z']] },
  { id: 'card', in: 4, name: 'A Christmas card with a dead robin on it', label: 'They really did send these. Dilys has asked us to turn it to the wall.',
    art: [['i', 'M3 7h42v35H3z'], ['p', 'M6 10h36v29H6z'], ['i', 'M10 30c2-10 18-12 24-3l7 1-7 4c-6 5-22 5-24-2zM17 20l-2-6h2l2 6zM23 20l1-6h2l-1 6z'], ['r', 'M13 29c2-6 10-6 13-1-2 5-11 6-13 1z'], ['i', 'M30 26l3 3-1 1-3-3zM33 26l1 1-4 3-1-1z']] },
  { id: 'sprouts', in: 4, name: 'A plate of brussels sprouts', label: 'Put on to boil in November 1851. Nearly done.',
    art: [['i', 'M2 30h44c0 10-10 15-22 15S2 40 2 30z'], ['b', 'M6 33h36c-2 6-9 9-18 9S8 39 6 33z'], ['i', round(14, 24, 9) + round(33, 24, 9) + round(24, 15, 10)], ['g', round(14, 24, 6.5) + round(33, 24, 6.5) + round(24, 15, 7.5)], ['p', 'M23 9h2v12h-2zM13 19h2v9h-2zM32 19h2v9h-2zM19 12l5 4 5-4v2l-5 5-5-5z']] },

  { id: 'pie', in: 5, name: 'A mince pie, hidden', label: 'Behind a stone, in a sock, in 1652. One bite gone. We shan’t say whose.',
    art: [['i', 'M3 20c0-6 8-12 21-12s21 6 21 12l-7 21H10z'], ['y', 'M7 21c1-4 8-9 17-9 3 0 5 0 7 1 0 4 3 3 3 6s5 2 6 4l-5 14H13z'], ['i', 'M13 24h2l2 11h-2zM22 25h2v11h-2zM31 25h2l-2 11h-2z'], ['p', 'M24 14l1.5 3 3 .5-2 2 .5 3-3-1.5-3 1.5.5-3-2-2 3-.5z']] },

  { id: 'boar', in: 6, name: 'A boar’s head', label: 'With an apple in it. The boars upstairs mustn’t know.',
    art: [['i', 'M6 6l10 7h16l10-7-2 16c2 12-6 22-16 22S6 34 8 22z'], ['r', 'M11 14l6 4h14l6-4-2 9c1 8-4 9-11 9s-12-1-11-9z'], ['i', round(17, 21, 2) + round(31, 21, 2)], ['p', 'M12 33l4-8 2 9zM36 33l-4-8-2 9z'], ['i', round(24, 34, 8)], ['g', round(24, 35, 6)], ['p', round(22, 33, 1.5)]] },
  { id: 'fool', in: 6, name: 'The Lord of Misrule’s hat', label: 'Whoever finds it’s in charge until Twelfth Night. We’ve hidden it from Mr Pugh.',
    art: [['i', 'M8 42C8 26 6 22 1 21c5-13 16-10 19-2l4-14 5 14c4-8 14-10 18 2-5 1-7 5-7 21z'], ['r', 'M11 36c0-13-2-15-5-17 5-6 11-2 13 8l4-14v23z'], ['y', 'M25 36V13l4 14c2-10 9-13 14-8-4 2-6 5-6 17z'], ['p', 'M11 37h26v3H11z'], ['y', round(3, 22, 3) + round(45, 22, 3) + round(24, 4, 3.5)]] },
  { id: 'carol', in: 6, name: 'A carol, with the rude verse still in', label: 'Page two is behind a curtain.',
    art: [['i', 'M7 3h31c5 0 5 8 0 8v30c0 5-6 5-8 5H8c-6 0-6-8-1-8z'], ['p', 'M11 7h24v31H11z'], ['r', 'M13 10h7v8h-7z'], ['i', 'M22 11h10v2H22zM22 15h10v2H22zM13 21h20v1H13zM13 24h20v1H13zM13 27h20v1H13zM13 34h20v2H13z' + round(17, 26, 2) + round(24, 23, 2) + round(30, 25, 2) + 'M18 19h1v7h-1zM25 17h1v6h-1zM31 18h1v7h-1z']] },
  { id: 'frumenty', in: 6, name: 'A bowl of frumenty', label: 'We didn’t touch it. It touched us.',
    art: [['i', 'M3 20h42c0 14-8 21-13 22v4H16v-4C11 41 3 34 3 20z'], ['r', 'M7 24h34c-1 8-6 14-11 14H18C13 38 8 32 7 24z'], ['y', 'M6 20c2-9 10-6 12-9s7-4 9 0 13 0 15 9z'], ['i', 'M35 2h3l-7 15h-3zM17 15h2v3h-2zM25 13h2v3h-2zM22 28h4v6h-4zM12 28h4v5h-4zM32 28h4v5h-4z']] },

  { id: 'togate', in: 7, name: 'A little clay person', label: 'Romans gave each other these for Saturnalia. This one’s been passed on nine times.',
    art: [['i', round(24, 10, 9) + 'M12 20h24l4 14h-5v12H13V34H8z'], ['y', round(24, 10, 6) + 'M15 23h18l2 8h-4v12H17V31h-4z'], ['i', round(21, 9, 1.2) + round(27, 9, 1.2) + 'M21 12h6v1.5h-6zM15 23h4l14 14v5zM23 36h2v8h-2z']] },
  { id: 'candle', in: 7, name: 'A bundle of candles', label: 'The traditional present for somebody you don’t know very well.',
    art: [['i', 'M9 16h10v30H9zM19 12h10v34H19zM29 16h10v30H29z'], ['p', 'M12 19h5v24h-5zM22 15h5v28h-5zM32 19h5v24h-5z'], ['r', 'M7 29h34v6H7z'], ['y', 'M14 6c5 5 3 9 0 9s-5-4 0-9zM24 1c5 6 3 10 0 10s-5-4 0-10zM34 6c5 5 3 9 0 9s-5-4 0-9z']] },
  { id: 'dog', in: 7, name: 'A mosaic of a dog in antlers', label: 'BEWARE OF THE DOG. HE IS IN THE SPIRIT OF THE THING.',
    art: [['i', 'M2 2h44v44H2z'], ['p', 'M5 5h38v38H5z'], ['r', 'M5 5h38v3H5zM5 40h38v3H5z'], ['i', 'M14 24h5l3-5h9l6 5v5h-8v4l5 6h-6l-4-4h-6l-3 4h-4l2-7zM21 19l-4-8h2l2 3 1-4h2l-1 9zM29 19l1-9h2v4l3-3h2l-5 8z'], ['p', round(27, 23, 1.5)], ['r', round(37, 26, 2.5)]] },
  { id: 'mask', in: 7, name: 'A party mask', label: 'Happy on one side. The other side’s for the washing-up.',
    art: [['i', 'M6 6c12 5 24 5 36 0 4 22-4 38-18 40C10 44 2 28 6 6z'], ['y', 'M9 11c5 2 10 3 15 3v28C13 40 7 27 9 11z'], ['b', 'M39 11c-5 2-10 3-15 3v28c11-2 17-15 15-31z'], ['i', 'M12 20c3-4 7-4 9 0v3c-3-3-6-3-9 0zM36 23c-3 3-6 3-9 0v-3c3 2 6 2 9 0zM14 30h10v7c-6 0-9-3-10-7zM24 33c6 0 8 1 10 5l-2 1c-2-3-4-3-8-3z']] },

  { id: 'tusk', in: 8, name: 'A mammoth’s tusk, with tinsel', label: 'It must’ve held very still.',
    art: [['i', 'M3 35c1 12 34 16 41-12 2-8 1-16-3-21-1 14-6 25-17 28-7 2-13 0-15-3z'], ['p', 'M6 35c4 9 29 9 35-13 2-5 1-9 0-13-2 12-7 21-16 24-7 2-14 1-16-2z'], ['r', 'M14 32l3-1 3 11-3 1zM25 30l3-2 6 9-3 2zM33 22l3-2 6 6-2 3z'], ['y', round(19, 37, 2) + round(31, 33, 2) + round(39, 24, 2)]] },
  { id: 'painting', in: 8, name: 'A painting on a cave wall', label: 'Eight reindeer, and a ninth with a smudge on its nose. The smudge is deliberate.',
    art: [['i', 'M2 8l10-5 14 2 18-2 3 18-2 22-20 3-20-2L1 28z'], ['y', 'M6 11l8-4 12 2 15-2 2 14-2 19-17 2-17-1-3-14z'], ['i', 'M14 22h15l5-5 5 2-4 4-3 4v9h-3v-7H18v7h-3v-7zM34 17l-2-7h2l1 3 2-3h1l-2 7zM9 14h7v1l1 4h-1l-1-3h-4l-1 3H9z'], ['r', round(39.5, 19.5, 2.5)]] },
  { id: 'flute', in: 8, name: 'A bone flute', label: 'Three notes. It’s still the one with the sleigh bells.',
    art: [['i', 'M2 36c-3-6 4-9 7-6L33 9c-2-6 6-8 8-3 6 0 5 9-1 8L15 38c2 6-6 9-9 4-3 0-5-3-4-6z'], ['p', 'M5 37c0-4 3-4 5-3L36 11c-1-4 2-4 3-2 4 0 3 4 0 3L12 37c1 4-3 5-4 2-2 1-3 0-3-2z'], ['i', round(18, 28, 2) + round(24, 23, 2) + round(30, 17.5, 2)]] },
  { id: 'flint', in: 8, name: 'A flint, wrapped', label: 'You can tell what it is from the shape.',
    art: [['i', 'M24 3l15 16 3 14-10 13H15L6 32l5-15z'], ['b', 'M24 8l12 13 2 11-8 10H17l-7-11 4-12z'], ['r', 'M22 7h4v36h-4zM10 29h28v4H10z'], ['i', 'M24 28c-9-9-13 0-9 3s7 0 9-3zM24 28c9-9 13 0 9 3s-7 0-9-3z'], ['r', 'M22 28c-6-5-7 0-5 1s4 0 5-1zM26 28c6-5 7 0 5 1s-4 0-5-1z']] },

  { id: 'dragonfly', in: 9, name: 'A dragonfly the size of a goose', label: 'It used to sit right at the top.',
    art: [['i', 'M22 6h4v40h-4z' + round(24, 8, 5) + 'M22 14L1 6v9l21 6zM26 14l21-8v9l-21 6zM22 22L3 25l2 8 17-7zM26 22l19 3-2 8-17-7z'], ['p', 'M19 14L4 9v4l15 5zM29 14l15-5v4l-15 5zM19 24L6 27l1 3 12-4zM29 24l13 3-1 3-12-4z'], ['r', round(22, 7, 1.8) + round(26, 7, 1.8)], ['g', 'M23 26h2v3h-2zM23 31h2v3h-2zM23 36h2v3h-2z']] },
  { id: 'fern', in: 9, name: 'A fern, pressed', label: 'The first ever tinsel. It’s been in the box a while.',
    art: [['i', 'M4 4h40v40H4z'], ['p', 'M7 7h34v34H7z'], ['g', 'M23 10h2v30h-2zM23 16l-8-4 2 6 6 3zM25 16l8-4-2 6-6 3zM23 23l-11-4 3 7 8 2zM25 23l11-4-3 7-8 2zM23 30l-12-3 4 7 8 1zM25 30l12-3-4 7-8 1z']] },
  { id: 'present', in: 9, name: 'The first present', label: 'A lump of coal. It was cold out, and coal’s warm.',
    art: [['i', 'M4 18h40v28H4z'], ['r', 'M7 21h34v22H7z'], ['y', 'M21 21h6v22h-6z'], ['i', 'M11 16l6-11 10-3 10 7 1 9z'], ['p', 'M18 8l7-2-3 5-6 3zM30 8l3 3-1 4-5-2z']] },
];
/** How it looks before anybody’s opened it. */
export const WRAPPED: Find['art'] = [['i', 'M4 18h40v28H4zM24 19C10 20 5 14 9 9s13 1 15 10c2-9 11-15 15-10s-1 11-15 10z'], ['r', 'M7 21h34v22H7z'], ['y', 'M21 21h6v22h-6zM22 16c-6 1-10-2-9-4s6-1 9 4zM26 16c6 1 10-2 9-4s-6-1-9 4z']];
/** Not buried: it’s under the tree. */
export const LAST = 'present';
export const findCalled = (id: string): Find => FINDS.find((find) => find.id === id)!;
