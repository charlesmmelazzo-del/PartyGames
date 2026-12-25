// Content for Everyone Vs. Mike. Add lines anywhere; the tests check the shapes.

// Mind Reader: the One picks a side, the crowd guesses which. [this, that]
const THIS_OR_THAT = [
  ['Beach', 'Mountains'],
  ['Coffee', 'Tea'],
  ['Dogs', 'Cats'],
  ['Pizza', 'Tacos'],
  ['Early bird', 'Night owl'],
  ['Sweet', 'Salty'],
  ['Beer', 'Wine'],
  ['Whiskey', 'Tequila'],
  ['Shaken', 'Stirred'],
  ['Old Fashioned', 'Margarita'],
  ['Summer', 'Winter'],
  ['Movie night', 'Night out'],
  ['Window seat', 'Aisle seat'],
  ['Texting', 'Calling'],
  ['Cake', 'Pie'],
  ['Pancakes', 'Waffles'],
  ['Burger', 'Hot dog'],
  ['Deep dish', 'Thin crust'],
  ['Ketchup', 'Mustard'],
  ['Road trip', 'Flight'],
  ['Big party', 'Small dinner'],
  ['Karaoke', 'Dance floor'],
  ['Board games', 'Video games'],
  ['Book', 'Movie'],
  ['Comedy', 'Horror'],
  ['Cook at home', 'Order in'],
  ['Shower', 'Bath'],
  ['Sunrise', 'Sunset'],
  ['City', 'Country'],
  ['Camping', 'Hotel'],
  ['Sneakers', 'Boots'],
  ['Chocolate', 'Vanilla'],
  ['Fries', 'Onion rings'],
  ['Spicy', 'Mild'],
  ['Breakfast', 'Dinner'],
  ['Save it', 'Spend it'],
  ['Plan it', 'Wing it'],
  ['Truth', 'Dare'],
  ['Heads', 'Tails'],
  ['Red', 'Blue'],
  ['Left', 'Right'],
  ['Rock music', 'Country music'],
  ['The 80s', 'The 90s'],
  ['Football', 'Baseball'],
  ['Cubs', 'White Sox'],
  ['Lake day', 'Pool day'],
  ['Fireplace', 'Bonfire'],
  ['Christmas', 'Halloween'],
  ['Ice cream', 'Cookies'],
  ['Bagel', 'Donut'],
  ['Gin', 'Vodka'],
  ['Neat', 'On the rocks'],
  ['Lemon', 'Lime'],
  ['Sparkling', 'Still'],
  ['Trivia night', 'Game night'],
  ['Talk first', 'Listen first'],
  ['Elevator', 'Stairs'],
  ['Past', 'Future'],
  ['Fly', 'Be invisible'],
  ['Odds', 'Evens'],
];

// Read the Room: the crowd votes, the One predicts which side gets more votes. [prompt, a, b]
const WOULD_YOU_RATHER = [
  ['Would you rather…', 'Always be 10 minutes late', 'Always be 20 minutes early'],
  ['Would you rather…', 'Give up cheese', 'Give up chocolate'],
  ['Would you rather…', 'Never use a phone again', 'Never watch TV again'],
  ['Would you rather…', 'Have a personal chef', 'Have a personal driver'],
  ['Would you rather…', 'Live at the beach', 'Live in the mountains'],
  ['Would you rather…', 'Only whisper', 'Only shout'],
  ['Would you rather…', 'Know every language', 'Play every instrument'],
  ['Would you rather…', 'Go back 100 years', 'Go forward 100 years'],
  ['Would you rather…', 'Always have to sing', 'Always have to dance'],
  ['Would you rather…', 'Have no internet for a month', 'Have no coffee for a month'],
  ['Would you rather…', 'Be the funniest person in the room', 'Be the smartest person in the room'],
  ['Would you rather…', 'Win $50,000 today', 'Have a 50/50 shot at $1 million'],
  ['Would you rather…', 'Eat only pizza for a year', 'Eat only tacos for a year'],
  ['Would you rather…', 'Fight one horse-sized duck', 'Fight 100 duck-sized horses'],
  ['Would you rather…', 'Have a rewind button', 'Have a pause button'],
  ['Would you rather…', 'Host the party', 'Be a guest at the party'],
  ['Would you rather…', 'Be stuck in an elevator with a mime', 'Be stuck in an elevator with a clown'],
  ['Would you rather…', 'Give a speech to 1,000 people', 'Sing karaoke to 100 people'],
  ['Would you rather…', 'Never eat dessert again', 'Never eat fried food again'],
  ['Would you rather…', 'Be able to talk to animals', 'Be able to read minds'],
  ['Would you rather…', 'Have summer all year', 'Have fall all year'],
  ['Would you rather…', 'Only drink water forever', 'Drink anything except water forever'],
  ['Would you rather…', 'Be famous and broke', 'Be rich and unknown'],
  ['Would you rather…', 'Lose your keys every week', 'Lose your phone once a year'],
  ['Would you rather…', 'Always get the middle seat', 'Always get the last boarding group'],
  ['Would you rather…', 'Work four 10-hour days', 'Work five 8-hour days'],
  ['Would you rather…', 'Relive your 20s', 'Skip ahead to retirement'],
  ['Would you rather…', 'Have a pet dragon the size of a cat', 'Have a pet cat the size of a dragon'],
  ['Would you rather…', 'Win an Oscar', 'Win a Super Bowl'],
  ['Would you rather…', 'Have every traffic light be green', 'Never wait in a line again'],
  ['Would you rather…', 'Have free flights for life', 'Have free restaurants for life'],
  ['Would you rather…', 'Cook for the whole group', 'Do the dishes for the whole group'],
  ['Would you rather…', 'Sneeze glitter', 'Hiccup bubbles'],
  ['Would you rather…', 'Be a bartender for a year', 'Be a chef for a year'],
  ['Would you rather…', 'Camp for a week', 'Be on a cruise for a week'],
  ['Would you rather…', 'Have a theme song that plays when you walk in', 'Have a laugh track that follows you around'],
  ['Would you rather…', 'Have hands for feet', 'Have feet for hands'],
  ['Would you rather…', 'Spend a night in a haunted house', 'Spend a night alone in the woods'],
  ['Would you rather…', 'Only wear formal clothes', 'Only wear pajamas'],
  ['Would you rather…', 'Have a third arm', 'Have a third eye'],
  ['Which is the better toast?', 'Cheers!', 'Bottoms up!'],
  ['Which goes on first?', 'Sock, sock, shoe, shoe', 'Sock, shoe, sock, shoe'],
  ['Is a hot dog a sandwich?', 'Yes', 'No'],
  ['Does pineapple belong on pizza?', 'Yes', 'No'],
  ['Is cereal a soup?', 'Yes', 'No'],
  ['Toilet paper goes…', 'Over', 'Under'],
  ['The best seat at a bar is…', 'At the bar', 'At a table'],
  ['GIF is pronounced…', 'With a hard G', 'Like "jif"'],
];

// Closest Guess: a number question. [question, answer]
const NUMBERS = [
  ['How many keys are on a standard piano?', 88],
  ['How many white keys are on a standard piano?', 52],
  ['How many bones are in the adult human body?', 206],
  ['How many bones are in one human hand (wrist included)?', 27],
  ['In what year did the Titanic sink?', 1912],
  ['In what year did people first walk on the Moon?', 1969],
  ['How many countries are members of the United Nations?', 193],
  ['How many elements are on the periodic table?', 118],
  ['At how many degrees Fahrenheit does water boil at sea level?', 212],
  ['How many feet are in a mile?', 5280],
  ['In what year did the Berlin Wall come down?', 1989],
  ['How many minutes are in a day?', 1440],
  ['How many hours are in a week?', 168],
  ['How many seconds are in an hour?', 3600],
  ['How many time zones does Russia have?', 11],
  ['About how many thousand miles away is the Moon?', 239],
  ['In what year did the first iPhone go on sale?', 2007],
  ['How many floors does the Empire State Building have?', 102],
  ['In what year was the Great Chicago Fire?', 1871],
  ['How many fluid ounces are in a US gallon?', 128],
  ['How many milliliters are in a standard bottle of wine?', 750],
  ['In what year did Prohibition end in the United States?', 1933],
  ['In what year did nationwide Prohibition begin in the United States?', 1920],
  ['How many strings does a concert harp have?', 47],
  ['How many spaces are on a Monopoly board?', 40],
  ['How many dots are on a pair of dice?', 42],
  ['How many letter tiles are in an English Scrabble set?', 100],
  ['In what year was the first Super Bowl played?', 1967],
  ['How tall is Mount Everest, in feet?', 29032],
  ['How many amendments does the US Constitution have?', 27],
  ['How many rooms are in the White House?', 132],
  ['How tall is the Statue of Liberty, from the ground to the tip of the torch, in feet?', 305],
  ['In what year did World War II end?', 1945],
  ['In what year were the first modern Olympic Games held?', 1896],
  ['How many zeros are in one trillion?', 12],
  ['How many degrees do the inside angles of a hexagon add up to?', 720],
  ['How many sheets of paper are in a ream?', 500],
  ['How many feet apart are the bases on a Major League Baseball field?', 90],
  ['How many yards long is an NFL field, end zones included?', 120],
  ['How many national parks does the United States have?', 63],
  ['How many countries are in Africa?', 54],
  ['What proof is a spirit that is 40% alcohol?', 80],
  ['How many gallons does a standard bourbon barrel hold?', 53],
  ['How many bottles are in a standard case of wine?', 12],
  ['How many squares are on a chessboard?', 64],
  ['How many teeth are in a full adult set, wisdom teeth included?', 32],
  ['In what year did the Chicago Cubs end their 108-year World Series drought?', 2016],
  ['In what year was the US Declaration of Independence signed?', 1776],
  ['How many cards are in a standard deck with both jokers?', 54],
  ['How many players are on the field for one team in American football?', 11],
  ['How many minutes long is a regulation NBA game?', 48],
  ['How many miles long is a marathon, rounded to the nearest mile?', 26],
  ['How many pounds are in a US ton?', 2000],
  ['How many inches are in a yard?', 36],
  ['How many days are in a leap year?', 366],
];

// Word Scramble: everyday words, 5 to 8 letters, none an anagram of another.
const SCRAMBLE_WORDS = `
  bottle whiskey cocktail garnish bourbon tequila martini shaker brandy barrel
  cheers napkin coaster muddle bitters ginger orange cherry lemons spirit
  pizza burger nachos pretzel popcorn waffle pancake cookie donut muffin
  guitar violin trumpet drummer singer dancer karaoke concert stadium ticket
  monkey giraffe penguin dolphin rabbit turtle kitten puppy tiger zebra
  castle bridge island desert jungle forest mountain river ocean valley
  doctor teacher farmer pilot sailor painter plumber baker judge nurse
  window kitchen garden pillow blanket candle mirror ladder hammer basket
  summer winter spring autumn sunday monday holiday birthday weekend morning
  rocket planet galaxy comet meteor robot wizard dragon pirate ninja
  jacket sweater mitten sandal helmet wallet pocket button zipper collar
  soccer hockey tennis bowling fishing camping skating surfing boxing karate
  purple yellow silver golden cactus flower tulip daisy clover maple
`
  .split(/\s+/)
  .filter(Boolean);

module.exports = { THIS_OR_THAT, WOULD_YOU_RATHER, NUMBERS, SCRAMBLE_WORDS };

// Never Have I Ever: finishes the sentence "Never have I ever…". The crowd answers honestly,
// the One guesses how many of them have.
const NEVER_HAVE_I = [
  'been on TV', 'broken a bone', 'gotten a speeding ticket', 'sung karaoke in public', 'been to Las Vegas', 'ridden a horse', 'gone skydiving or bungee jumping',
  'fallen asleep at work', 'locked my keys in the car', 'met a celebrity', 'been in a food fight', 'gotten a tattoo', 'run a 5K or longer', 'been on a cruise',
  'cried at a commercial', 'worked in a restaurant or bar', 'lied about my age', 'regifted a present', 'been kicked out of somewhere', 'gone a whole day without my phone',
  'eaten food off the floor', 'pretended to know a song I did not know', 'sent a text to the wrong person', 'slept through an alarm for something important', 'been in a parade',
  'won a contest or raffle', 'ghosted a group chat', 'been to another continent', 'ridden a motorcycle', 'gotten lost on a hike', 'shot a hole-in-one in mini golf',
  'been the last one at a party', 'had a drink named after me', 'dyed my hair a wild color', 'been stuck in an elevator', 'milked a cow', 'played in a band',
  'gone camping in a tent', 'caught a fish', 'been to a drive-in movie', 'eaten a whole pizza by myself', 'returned something I already used', 'been on a blind date',
  'binged an entire season in one day', 'waved back at someone who was not waving at me', 'laughed so hard a drink came out my nose', 'forgotten my own phone number',
  'been to a Cubs game', 'driven a stick shift', 'quit a job on the spot', 'gotten stitches', 'been to a wedding where I knew nobody', 'peeked at a present early',
  'used a fake name at a coffee shop', 'walked into a glass door', 'taken a dance class',
];

module.exports.NEVER_HAVE_I = NEVER_HAVE_I;

// Categories: a letter plus five of these. Answers have to start with the letter.
const CATEGORIES = [
  'A boy\'s name', 'A girl\'s name', 'An animal', 'A food', 'A drink', 'A city', 'A country', 'Something in a kitchen', 'Something in a bar', 'A job',
  'A movie', 'A TV show', 'A band or singer', 'A sport or game', 'Something you wear', 'Something at the beach', 'A thing in a garage', 'A fruit or vegetable',
  'A brand', 'A store', 'A candy or dessert', 'Something cold', 'Something hot', 'A hobby', 'Something at a wedding', 'A reason to be late', 'A thing in a purse',
  'Something that smells', 'A color or shade', 'A famous person', 'A cartoon character', 'A school subject', 'Something round', 'Something sticky', 'A pizza topping',
  'A cocktail or spirit', 'Something in a park', 'A thing you plug in', 'A holiday thing', 'A bad gift', 'Something in the sky', 'A vehicle', 'A body part',
  'Something at a gym', 'A word you yell', 'A toy', 'Something in a hospital', 'A thing on a farm', 'A superpower', 'A breakfast food', 'Something you lose',
  'A musical instrument', 'Something at a campsite', 'A thing with wheels', 'A restaurant', 'Something scary', 'A website or app', 'A thing in an office',
];
const CATEGORY_LETTERS = 'ABCDEFGHIJKLMNOPRSTW';

module.exports.CATEGORIES = CATEGORIES;
module.exports.CATEGORY_LETTERS = CATEGORY_LETTERS;

// Survey Says: the crowd IS the survey. Short prompts with lots of common answers.
const SURVEY_PROMPTS = [
  'Name a pizza topping', 'Name something you bring to the beach', 'Name a reason to call in sick', 'Name a board game', 'Name something in a junk drawer',
  'Name a classic cocktail', 'Name a fast food chain', 'Name something people are afraid of', 'Name a Christmas movie', 'Name a Disney movie',
  'Name a breakfast cereal', 'Name a superhero', 'Name something you do before bed', 'Name a fruit', 'Name a dog breed', 'Name a candy bar',
  'Name a sport with a ball', 'Name a US state that is hot', 'Name something you find in a garage', 'Name a reason people are late',
  'Name an ice cream flavor', 'Name a famous Michael', 'Name a thing you lose all the time', 'Name a sitcom', 'Name a job kids want to have',
  'Name something you put on a burger', 'Name a musical instrument', 'Name a city in Italy', 'Name a karaoke song', 'Name something that is yellow',
  'Name a type of whiskey', 'Name a card game', 'Name a vegetable kids hate', 'Name something you take camping', 'Name a chore everyone hates',
  'Name a famous band', 'Name something in a first aid kit', 'Name a zoo animal', 'Name a thing people collect', 'Name a pasta shape',
  'Name a bar snack', 'Name a wedding song', 'Name a brand of car', 'Name a holiday', 'Name a movie everybody has seen', 'Name a kitchen appliance',
  'Name something you do on a snow day', 'Name a Chicago thing', 'Name a kind of pie', 'Name a word people yell at a game',
];

// Word of the Day: common five-letter words.
const FIVE_LETTER_WORDS = `
  apple beach bread chair cloud dance dream earth field flame glass grape green heart horse house juice laugh lemon light
  money month music night ocean party peach phone piano pizza plant queen radio river robot salad shirt smile snack snake
  space spoon stone storm sugar table tiger toast train truck water whale wheel world young zebra angel brick candy chalk
  cream crown drink eagle fairy fruit ghost globe honey jelly knife lucky magic mango melon mouse movie nurse onion paint
  panda pearl pilot plate pride punch quiet rainy shark sheep shoes skate sleep sport steak sweet tooth tower uncle video
`
  .split(/\s+/)
  .filter(Boolean);

module.exports.SURVEY_PROMPTS = SURVEY_PROMPTS;
module.exports.FIVE_LETTER_WORDS = FIVE_LETTER_WORDS;
