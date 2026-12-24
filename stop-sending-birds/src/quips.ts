import type { Name } from './sprites';

/** What you notice about somebody when you poke them. */
export const QUIPS: Record<Name, readonly string[]> = {
  partridge: ['This one is asleep.', 'It has started on the furniture.', 'It won’t come down, and it won’t say why.'],
  bird: ['Good morning.', 'It isn’t going anywhere.'],
  dove: ['Coo.', 'It’s sitting on your glasses.', 'These two aren’t speaking.'],
  hen: ['She has seen inside your cupboards.', 'She says it needs salt.', 'Non.', 'She wants to know who bought this pan.'],
  caller: ['“Hold, please.”', 'It’s ringing your old headteacher.', 'It’s been on to Lisbon since Tuesday.', '“No, YOU hang up.”'],
  ring: ['Solid gold. It’s holding up the curtain.', 'Ting.', 'It leaves a green mark. Best not to ask.'],
  goose: ['Hiss.', 'Another egg.', 'She has your slippers, and she knows it.'],
  swan: ['It’s only lovely from a distance.', 'It’s doing lengths.', 'It nods, as one nods to staff.'],
  maid: ['Ruth.', 'Big Ruth.', 'Pearl. She’s going to be a solicitor.', 'Anne. Anne has had enough.'],
  lady: ['Constance. She leads.', 'She’s wearing your coat.', 'One, two, three. One, two, mind the cow.'],
  lord: ['“Good evening!”', 'He owns Rutland.', 'He’s asking to borrow a tenner.', 'He’s looking for his other shoe.'],
  piper: ['He only knows the one.', 'He takes requests, and ignores them.', 'He’s flat. So, now, is the cake.'],
  drummer: ['PARDON?', 'He’s been asked to stop. He took it as a request.', 'Somewhere under that hat is a very happy man.'],
  cow: ['Nobody mentioned the cows.', 'Moo.', 'She’s waiting for the bathroom.'],
  pigeon: ['It isn’t with the others.', 'It saw the lights on.'],
  gosling: ['Parcel!', 'Parcel thinks you are its mother. You think so too.'],
  panda: ['“Sign here, please.”', '“It’s cumulative.”', 'The panda has had better weeks.'],
  walrus: ['“And ONE, two, three.”', 'He brought his own soap.', 'You can hardly blame him.'],
  love: ['“I pictured it bigger.”', '“Is it always like this?”'],
  hat: ['“I thought the post was just slow.”'],
  visitor: ['“Is this the queue for the cheese?”', '“We’ve come from Shropshire.”', '“They said there’d be hens.”'],
};
