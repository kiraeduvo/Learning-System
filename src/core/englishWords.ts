// 英文主题的单字（看图说英文）：动物、水果、食物、交通工具、运动（各 20 个）、身体、日常东西、大自然
//
// 每个字：
//   word     示范说的字（英式英文、马来西亚常用的说法，例如 lorry；美式的 truck 放在 accept）
//   plural   复数；不可数的（milk、rice、运动）跟 word 一样；只有复数的（noodles、grapes、fries）也一样
//   article  It's a dog / It's an egg / It's the sun / It's rice（不可数的、运动不用冠词）
//   emoji    图：只用 Emoji 12.0 以前的（旧一点的 Android 手机也看得到），一个字一张清楚的图
//   art      emoji 没有的（马来西亚的水果：durian、rambutan……）用 app 自己画的图，emoji 是空的
//   they     一串葡萄、一碗面、一包薯条：They're grapes / Those are grapes / Where are the grapes?
//   accept   听到这些也算对（全部小写）：单数、复数、小孩常说的（bunny）、语音识别常听错的（eye → i）；
//            两个字的放整个说法（ice cream），也放黏在一起的（icecream）和最重要的那个字（teddy）
//   easy     最简单、最常见的字（跟着说只出这些）
//
// 成对的东西用单数（It's a shoe、It's a sock），不用 they're；一碗面、一串葡萄、一包薯条用 They're noodles。
// 同一个主题里的字不能互相"算对"（测试会检查），例如 police car 里面有 car，所以不放 police car。

import { itIs, thatIs, type EnArticle } from './english'

export type TopicSkill =
  | 'engAnimals'
  | 'engFruits'
  | 'engFood'
  | 'engVehicles'
  | 'engSports'
  | 'engBody'
  | 'engThings'
  | 'engNature'

/** app 自己画的图（emoji 没有的马来西亚水果），画法在 ui/topicArt.tsx */
export type TopicArt = 'durian' | 'rambutan' | 'papaya' | 'dragonfruit' | 'starfruit' | 'mangosteen'

export interface TopicWord {
  word: string
  plural: string
  article: EnArticle
  /** emoji 图；用 art 的话是空的 */
  emoji: string
  art?: TopicArt
  /** 说的时候当复数（They're grapes）；tennis、gymnastics 也是 s 结尾，但说 It's tennis */
  they?: true
  accept: string[]
  easy?: boolean
}

export const TOPIC_SKILLS: TopicSkill[] = [
  'engAnimals',
  'engFruits',
  'engFood',
  'engVehicles',
  'engSports',
  'engBody',
  'engThings',
  'engNature',
]

const ANIMALS: TopicWord[] = [
  { word: 'dog', plural: 'dogs', article: 'a', emoji: '🐶', accept: ['dog', 'dogs', 'doggy', 'doggie', 'puppy'], easy: true },
  { word: 'cow', plural: 'cows', article: 'a', emoji: '🐮', accept: ['cow', 'cows'], easy: true },
  { word: 'pig', plural: 'pigs', article: 'a', emoji: '🐷', accept: ['pig', 'pigs', 'piggy', 'piglet', 'big'], easy: true },
  { word: 'bird', plural: 'birds', article: 'a', emoji: '🐦', accept: ['bird', 'birds', 'birdie', 'birdy'], easy: true },
  { word: 'rabbit', plural: 'rabbits', article: 'a', emoji: '🐰', accept: ['rabbit', 'rabbits', 'bunny', 'bunnies'], easy: true },
  { word: 'monkey', plural: 'monkeys', article: 'a', emoji: '🐵', accept: ['monkey', 'monkeys'], easy: true },
  { word: 'elephant', plural: 'elephants', article: 'an', emoji: '🐘', accept: ['elephant', 'elephants'], easy: true },
  { word: 'tiger', plural: 'tigers', article: 'a', emoji: '🐯', accept: ['tiger', 'tigers'], easy: true },
  { word: 'horse', plural: 'horses', article: 'a', emoji: '🐴', accept: ['horse', 'horses', 'pony', 'ponies', 'horsey'] },
  // 小孩常把 sheep 说成 ship
  { word: 'sheep', plural: 'sheep', article: 'a', emoji: '🐑', accept: ['sheep', 'sheeps', 'lamb', 'lambs', 'ship'] },
  {
    word: 'chicken',
    plural: 'chickens',
    article: 'a',
    emoji: '🐔',
    accept: ['chicken', 'chickens', 'hen', 'hens', 'chick', 'chicks', 'rooster', 'kitchen'],
  },
  { word: 'lion', plural: 'lions', article: 'a', emoji: '🦁', accept: ['lion', 'lions'] },
  { word: 'frog', plural: 'frogs', article: 'a', emoji: '🐸', accept: ['frog', 'frogs', 'froggy', 'fog'] },
  // bee 很短，语音识别常常只给一个字母 b
  { word: 'bee', plural: 'bees', article: 'a', emoji: '🐝', accept: ['bee', 'bees', 'b', 'be', 'honeybee', 'bumblebee'] },
  { word: 'butterfly', plural: 'butterflies', article: 'a', emoji: '🦋', accept: ['butterfly', 'butterflies'] },
  { word: 'turtle', plural: 'turtles', article: 'a', emoji: '🐢', accept: ['turtle', 'turtles', 'tortoise', 'tortoises'] },
  { word: 'bear', plural: 'bears', article: 'a', emoji: '🐻', accept: ['bear', 'bears', 'bare', 'teddy'] },
  { word: 'mouse', plural: 'mice', article: 'a', emoji: '🐭', accept: ['mouse', 'mice', 'mouses'] },
  { word: 'giraffe', plural: 'giraffes', article: 'a', emoji: '🦒', accept: ['giraffe', 'giraffes', 'giraf', 'giraff'] },
  { word: 'zebra', plural: 'zebras', article: 'a', emoji: '🦓', accept: ['zebra', 'zebras'] },
]

const FRUITS: TopicWord[] = [
  { word: 'apple', plural: 'apples', article: 'an', emoji: '🍎', accept: ['apple', 'apples'], easy: true },
  { word: 'banana', plural: 'bananas', article: 'a', emoji: '🍌', accept: ['banana', 'bananas'], easy: true },
  { word: 'orange', plural: 'oranges', article: 'an', emoji: '🍊', accept: ['orange', 'oranges'], easy: true },
  {
    word: 'watermelon',
    plural: 'watermelons',
    article: 'a',
    emoji: '🍉',
    accept: ['watermelon', 'watermelons', 'melon', 'melons'],
    easy: true,
  },
  { word: 'strawberry', plural: 'strawberries', article: 'a', emoji: '🍓', accept: ['strawberry', 'strawberries'], easy: true },
  { word: 'mango', plural: 'mangoes', article: 'a', emoji: '🥭', accept: ['mango', 'mangoes', 'mangos'], easy: true },
  { word: 'pineapple', plural: 'pineapples', article: 'a', emoji: '🍍', accept: ['pineapple', 'pineapples'], easy: true },
  // 一串葡萄：They're grapes
  { word: 'grapes', plural: 'grapes', article: '', emoji: '🍇', they: true, accept: ['grapes', 'grape'] },
  { word: 'coconut', plural: 'coconuts', article: 'a', emoji: '🥥', accept: ['coconut', 'coconuts'] },
  { word: 'pear', plural: 'pears', article: 'a', emoji: '🍐', accept: ['pear', 'pears', 'pair', 'pare'] },
  { word: 'lemon', plural: 'lemons', article: 'a', emoji: '🍋', accept: ['lemon', 'lemons'] },
  { word: 'cherry', plural: 'cherries', article: 'a', emoji: '🍒', accept: ['cherry', 'cherries'] },
  { word: 'peach', plural: 'peaches', article: 'a', emoji: '🍑', accept: ['peach', 'peaches'] },
  { word: 'kiwi', plural: 'kiwis', article: 'a', emoji: '🥝', accept: ['kiwi', 'kiwis', 'kiwi fruit', 'kiwifruit'] },
  // 马来西亚的水果：emoji 没有，用 app 自己画的图。语音识别常把 durian 听成 Dorian、during
  { word: 'durian', plural: 'durians', article: 'a', emoji: '', art: 'durian', accept: ['durian', 'durians', 'dorian', 'during'] },
  {
    word: 'rambutan',
    plural: 'rambutans',
    article: 'a',
    emoji: '',
    art: 'rambutan',
    accept: ['rambutan', 'rambutans', 'rambootan', 'ram bhutan', 'rambhutan'],
  },
  { word: 'papaya', plural: 'papayas', article: 'a', emoji: '', art: 'papaya', accept: ['papaya', 'papayas', 'pawpaw', 'paw paw'] },
  {
    word: 'dragon fruit',
    plural: 'dragon fruits',
    article: 'a',
    emoji: '',
    art: 'dragonfruit',
    accept: ['dragon fruit', 'dragon fruits', 'dragonfruit', 'dragonfruits', 'dragon'],
  },
  {
    word: 'starfruit',
    plural: 'starfruits',
    article: 'a',
    emoji: '',
    art: 'starfruit',
    accept: ['starfruit', 'starfruits', 'star fruit', 'star fruits', 'carambola'],
  },
  {
    word: 'mangosteen',
    plural: 'mangosteens',
    article: 'a',
    emoji: '',
    art: 'mangosteen',
    accept: ['mangosteen', 'mangosteens', 'mango steen'],
  },
]

const FOOD: TopicWord[] = [
  { word: 'egg', plural: 'eggs', article: 'an', emoji: '🥚', accept: ['egg', 'eggs', 'eg'], easy: true },
  { word: 'milk', plural: 'milk', article: '', emoji: '🥛', accept: ['milk', 'milks'], easy: true },
  { word: 'rice', plural: 'rice', article: '', emoji: '🍚', accept: ['rice'], easy: true },
  { word: 'cake', plural: 'cakes', article: 'a', emoji: '🎂', accept: ['cake', 'cakes'], easy: true },
  // 英式英文：an ice cream（一个冰淇淋）
  {
    word: 'ice cream',
    plural: 'ice creams',
    article: 'an',
    emoji: '🍦',
    accept: ['ice cream', 'ice creams', 'icecream', 'icecreams', 'i scream'],
    easy: true,
  },
  { word: 'pizza', plural: 'pizzas', article: 'a', emoji: '🍕', accept: ['pizza', 'pizzas'], easy: true },
  {
    word: 'burger',
    plural: 'burgers',
    article: 'a',
    emoji: '🍔',
    accept: ['burger', 'burgers', 'hamburger', 'hamburgers', 'cheeseburger'],
    easy: true,
  },
  { word: 'bread', plural: 'bread', article: '', emoji: '🍞', accept: ['bread', 'breads'] },
  // 一碗面：They're noodles
  { word: 'noodles', plural: 'noodles', article: '', emoji: '🍜', they: true, accept: ['noodles', 'noodle'] },
  { word: 'cookie', plural: 'cookies', article: 'a', emoji: '🍪', accept: ['cookie', 'cookies', 'biscuit', 'biscuits'] },
  { word: 'chocolate', plural: 'chocolate', article: '', emoji: '🍫', accept: ['chocolate', 'chocolates'] },
  { word: 'carrot', plural: 'carrots', article: 'a', emoji: '🥕', accept: ['carrot', 'carrots'] },
  { word: 'tomato', plural: 'tomatoes', article: 'a', emoji: '🍅', accept: ['tomato', 'tomatoes', 'tomatos'] },
  // 一包薯条：They're fries（英式的 chips 也算对）
  {
    word: 'fries',
    plural: 'fries',
    article: '',
    emoji: '🍟',
    they: true,
    accept: ['fries', 'fry', 'french fries', 'frenchfries', 'french fry', 'chips'],
  },
  {
    word: 'hot dog',
    plural: 'hot dogs',
    article: 'a',
    emoji: '🌭',
    accept: ['hot dog', 'hot dogs', 'hotdog', 'hotdogs', 'sausage', 'sausages'],
  },
  { word: 'sandwich', plural: 'sandwiches', article: 'a', emoji: '🥪', accept: ['sandwich', 'sandwiches'] },
  { word: 'doughnut', plural: 'doughnuts', article: 'a', emoji: '🍩', accept: ['doughnut', 'doughnuts', 'donut', 'donuts'] },
  { word: 'juice', plural: 'juice', article: '', emoji: '🧃', accept: ['juice', 'juices', 'juice box'] },
  { word: 'cheese', plural: 'cheese', article: '', emoji: '🧀', accept: ['cheese', 'cheeses', 'cheesy'] },
  { word: 'corn', plural: 'corn', article: '', emoji: '🌽', accept: ['corn', 'corns', 'sweetcorn', 'sweet corn'] },
]

const VEHICLES: TopicWord[] = [
  { word: 'car', plural: 'cars', article: 'a', emoji: '🚗', accept: ['car', 'cars'], easy: true },
  { word: 'bus', plural: 'buses', article: 'a', emoji: '🚌', accept: ['bus', 'buses', 'busses', 'boss'], easy: true },
  { word: 'train', plural: 'trains', article: 'a', emoji: '🚂', accept: ['train', 'trains'], easy: true },
  {
    word: 'plane',
    plural: 'planes',
    article: 'a',
    emoji: '✈️',
    accept: ['plane', 'planes', 'plain', 'aeroplane', 'aeroplanes', 'airplane', 'airplanes'],
    easy: true,
  },
  { word: 'boat', plural: 'boats', article: 'a', emoji: '⛵', accept: ['boat', 'boats', 'sailboat', 'sailboats'], easy: true },
  { word: 'bike', plural: 'bikes', article: 'a', emoji: '🚲', accept: ['bike', 'bikes', 'bicycle', 'bicycles'], easy: true },
  {
    word: 'fire engine',
    plural: 'fire engines',
    article: 'a',
    emoji: '🚒',
    accept: ['fire engine', 'fire engines', 'fireengine', 'fire truck', 'fire trucks', 'firetruck', 'firetrucks'],
    easy: true,
  },
  // 马来西亚、英国都说 lorry；美式的 truck 也算对。语音识别常听成名字 Laurie
  {
    word: 'lorry',
    plural: 'lorries',
    article: 'a',
    emoji: '🚚',
    accept: ['lorry', 'lorries', 'truck', 'trucks', 'laurie', 'lori', 'lowry'],
  },
  { word: 'taxi', plural: 'taxis', article: 'a', emoji: '🚕', accept: ['taxi', 'taxis', 'teksi', 'cab'] },
  { word: 'van', plural: 'vans', article: 'a', emoji: '🚐', accept: ['van', 'vans', 'minivan', 'minibus'] },
  { word: 'ship', plural: 'ships', article: 'a', emoji: '🚢', accept: ['ship', 'ships'] },
  {
    word: 'motorbike',
    plural: 'motorbikes',
    article: 'a',
    emoji: '🏍️',
    accept: ['motorbike', 'motorbikes', 'motorcycle', 'motorcycles', 'motor'],
  },
  { word: 'scooter', plural: 'scooters', article: 'a', emoji: '🛴', accept: ['scooter', 'scooters'] },
  { word: 'ambulance', plural: 'ambulances', article: 'an', emoji: '🚑', accept: ['ambulance', 'ambulances'] },
  { word: 'helicopter', plural: 'helicopters', article: 'a', emoji: '🚁', accept: ['helicopter', 'helicopters', 'chopper'] },
  { word: 'rocket', plural: 'rockets', article: 'a', emoji: '🚀', accept: ['rocket', 'rockets'] },
  { word: 'tractor', plural: 'tractors', article: 'a', emoji: '🚜', accept: ['tractor', 'tractors'] },
  { word: 'canoe', plural: 'canoes', article: 'a', emoji: '🛶', accept: ['canoe', 'canoes', 'kayak', 'kayaks'] },
  { word: 'skateboard', plural: 'skateboards', article: 'a', emoji: '🛹', accept: ['skateboard', 'skateboards', 'skate board'] },
  { word: 'parachute', plural: 'parachutes', article: 'a', emoji: '🪂', accept: ['parachute', 'parachutes'] },
]

// 运动的名字不用冠词：It's football. 听了以后点图问 Which one is football?
const SPORTS: TopicWord[] = [
  { word: 'football', plural: 'football', article: '', emoji: '⚽', accept: ['football', 'soccer', 'footballs'], easy: true },
  { word: 'basketball', plural: 'basketball', article: '', emoji: '🏀', accept: ['basketball', 'basket ball', 'basket'], easy: true },
  // 常有人说成 badmington
  { word: 'badminton', plural: 'badminton', article: '', emoji: '🏸', accept: ['badminton', 'badmington'], easy: true },
  { word: 'swimming', plural: 'swimming', article: '', emoji: '🏊', accept: ['swimming', 'swim', 'swimmer'], easy: true },
  { word: 'running', plural: 'running', article: '', emoji: '🏃', accept: ['running', 'run', 'runner', 'jogging'], easy: true },
  {
    word: 'cycling',
    plural: 'cycling',
    article: '',
    emoji: '🚴',
    accept: ['cycling', 'cycle', 'bike', 'biking', 'bicycle', 'bicycling'],
    easy: true,
  },
  { word: 'tennis', plural: 'tennis', article: '', emoji: '🎾', accept: ['tennis', 'tenis'], easy: true },
  {
    word: 'ping pong',
    plural: 'ping pong',
    article: '',
    emoji: '🏓',
    accept: ['ping pong', 'pingpong', 'table tennis'],
  },
  { word: 'volleyball', plural: 'volleyball', article: '', emoji: '🏐', accept: ['volleyball', 'volley ball', 'volley'] },
  { word: 'rugby', plural: 'rugby', article: '', emoji: '🏉', accept: ['rugby'] },
  { word: 'hockey', plural: 'hockey', article: '', emoji: '🏑', accept: ['hockey', 'field hockey'] },
  { word: 'golf', plural: 'golf', article: '', emoji: '⛳', accept: ['golf', 'golfing'] },
  { word: 'bowling', plural: 'bowling', article: '', emoji: '🎳', accept: ['bowling'] },
  { word: 'boxing', plural: 'boxing', article: '', emoji: '🥊', accept: ['boxing', 'boxer'] },
  // 图是武术的衣服：说 taekwondo 也算对
  {
    word: 'karate',
    plural: 'karate',
    article: '',
    emoji: '🥋',
    accept: ['karate', 'taekwondo', 'martial arts', 'judo', 'kung fu'],
  },
  { word: 'surfing', plural: 'surfing', article: '', emoji: '🏄', accept: ['surfing', 'surf', 'surfer'] },
  { word: 'gymnastics', plural: 'gymnastics', article: '', emoji: '🤸', accept: ['gymnastics', 'gymnastic', 'cartwheel', 'gym'] },
  { word: 'fishing', plural: 'fishing', article: '', emoji: '🎣', accept: ['fishing', 'fish', 'fisherman'] },
  { word: 'archery', plural: 'archery', article: '', emoji: '🏹', accept: ['archery', 'bow and arrow', 'arrow'] },
  { word: 'yoga', plural: 'yoga', article: '', emoji: '🧘', accept: ['yoga'] },
]

const BODY: TopicWord[] = [
  { word: 'nose', plural: 'noses', article: 'a', emoji: '👃', accept: ['nose', 'noses', 'knows'], easy: true },
  // eye 听起来跟 I 一样
  { word: 'eye', plural: 'eyes', article: 'an', emoji: '👁️', accept: ['eye', 'eyes', 'i', 'aye', 'ai'], easy: true },
  { word: 'ear', plural: 'ears', article: 'an', emoji: '👂', accept: ['ear', 'ears', 'year'], easy: true },
  // 小孩常把 mouth 说成 mouse；图是嘴唇，说 lips 也算对
  {
    word: 'mouth',
    plural: 'mouths',
    article: 'a',
    emoji: '👄',
    accept: ['mouth', 'mouths', 'lips', 'lip', 'mouse'],
    easy: true,
  },
  { word: 'hand', plural: 'hands', article: 'a', emoji: '✋', accept: ['hand', 'hands'], easy: true },
  { word: 'foot', plural: 'feet', article: 'a', emoji: '🦶', accept: ['foot', 'feet', 'foots'], easy: true },
  { word: 'tooth', plural: 'teeth', article: 'a', emoji: '🦷', accept: ['tooth', 'teeth', 'tooths'], easy: true },
  { word: 'leg', plural: 'legs', article: 'a', emoji: '🦵', accept: ['leg', 'legs', 'lag'] },
  { word: 'tongue', plural: 'tongues', article: 'a', emoji: '👅', accept: ['tongue', 'tongues', 'tong'] },
  { word: 'finger', plural: 'fingers', article: 'a', emoji: '☝️', accept: ['finger', 'fingers'] },
  // 说 thumbs up 也算对
  { word: 'thumb', plural: 'thumbs', article: 'a', emoji: '👍', accept: ['thumb', 'thumbs'] },
  { word: 'bone', plural: 'bones', article: 'a', emoji: '🦴', accept: ['bone', 'bones'] },
]

const THINGS: TopicWord[] = [
  // 足球的图给「运动」的 football 用了，这里用另一个球
  { word: 'ball', plural: 'balls', article: 'a', emoji: '🥎', accept: ['ball', 'balls', 'football', 'bowl'], easy: true },
  { word: 'book', plural: 'books', article: 'a', emoji: '📖', accept: ['book', 'books'], easy: true },
  { word: 'hat', plural: 'hats', article: 'a', emoji: '👒', accept: ['hat', 'hats'], easy: true },
  {
    word: 'shoe',
    plural: 'shoes',
    article: 'a',
    emoji: '👟',
    accept: ['shoe', 'shoes', 'shoo', 'sneaker', 'sneakers', 'trainer', 'trainers'],
    easy: true,
  },
  {
    word: 'bag',
    plural: 'bags',
    article: 'a',
    emoji: '🎒',
    accept: ['bag', 'bags', 'back', 'backpack', 'backpacks', 'schoolbag'],
    easy: true,
  },
  { word: 'bed', plural: 'beds', article: 'a', emoji: '🛏️', accept: ['bed', 'beds', 'bad'], easy: true },
  { word: 'chair', plural: 'chairs', article: 'a', emoji: '🪑', accept: ['chair', 'chairs', 'share'], easy: true },
  {
    word: 'teddy bear',
    plural: 'teddy bears',
    article: 'a',
    emoji: '🧸',
    accept: ['teddy bear', 'teddy bears', 'teddybear', 'teddy', 'teddies', 'bear', 'bears'],
    easy: true,
  },
  { word: 'sock', plural: 'socks', article: 'a', emoji: '🧦', accept: ['sock', 'socks', 'sox'] },
  { word: 'shirt', plural: 'shirts', article: 'a', emoji: '👕', accept: ['shirt', 'shirts', 'tshirt', 'tshirts'] },
  { word: 'dress', plural: 'dresses', article: 'a', emoji: '👗', accept: ['dress', 'dresses'] },
  { word: 'cup', plural: 'cups', article: 'a', emoji: '☕', accept: ['cup', 'cups', 'mug', 'mugs', 'teacup'] },
  { word: 'pencil', plural: 'pencils', article: 'a', emoji: '✏️', accept: ['pencil', 'pencils'] },
  { word: 'clock', plural: 'clocks', article: 'a', emoji: '⏰', accept: ['clock', 'clocks', "o'clock"] },
  { word: 'key', plural: 'keys', article: 'a', emoji: '🔑', accept: ['key', 'keys', 'ki', 'kee'] },
  { word: 'umbrella', plural: 'umbrellas', article: 'an', emoji: '☂️', accept: ['umbrella', 'umbrellas', 'brolly'] },
  // 马来西亚常说 handphone
  {
    word: 'phone',
    plural: 'phones',
    article: 'a',
    emoji: '📱',
    accept: ['phone', 'phones', 'handphone', 'handphones', 'telephone', 'mobile'],
  },
  { word: 'kite', plural: 'kites', article: 'a', emoji: '🪁', accept: ['kite', 'kites'] },
]

const NATURE: TopicWord[] = [
  { word: 'sun', plural: 'suns', article: 'the', emoji: '☀️', accept: ['sun', 'suns', 'son', 'sunny', 'sunshine'], easy: true },
  { word: 'moon', plural: 'moons', article: 'the', emoji: '🌙', accept: ['moon', 'moons'], easy: true },
  // 小孩常把 tree 说成 three
  { word: 'tree', plural: 'trees', article: 'a', emoji: '🌳', accept: ['tree', 'trees', 'three'], easy: true },
  { word: 'house', plural: 'houses', article: 'a', emoji: '🏠', accept: ['house', 'houses', 'home'], easy: true },
  { word: 'cloud', plural: 'clouds', article: 'a', emoji: '☁️', accept: ['cloud', 'clouds', 'cloudy'], easy: true },
  { word: 'rainbow', plural: 'rainbows', article: 'a', emoji: '🌈', accept: ['rainbow', 'rainbows'], easy: true },
  { word: 'leaf', plural: 'leaves', article: 'a', emoji: '🍁', accept: ['leaf', 'leaves', 'leafs', 'leave'], easy: true },
  { word: 'mountain', plural: 'mountains', article: 'a', emoji: '⛰️', accept: ['mountain', 'mountains', 'hill', 'hills'] },
  // sea 很短，语音识别常常给 see 或 C
  { word: 'sea', plural: 'seas', article: 'the', emoji: '🌊', accept: ['sea', 'seas', 'see', 'c', 'ocean', 'wave', 'waves'] },
  { word: 'beach', plural: 'beaches', article: 'a', emoji: '🏖️', accept: ['beach', 'beaches'], easy: true },
  { word: 'island', plural: 'islands', article: 'an', emoji: '🏝️', accept: ['island', 'islands'] },
  { word: 'volcano', plural: 'volcanoes', article: 'a', emoji: '🌋', accept: ['volcano', 'volcanoes', 'volcanos'] },
]

export const TOPIC_WORDS: Record<TopicSkill, TopicWord[]> = {
  engAnimals: ANIMALS,
  engFruits: FRUITS,
  engFood: FOOD,
  engVehicles: VEHICLES,
  engSports: SPORTS,
  engBody: BODY,
  engThings: THINGS,
  engNature: NATURE,
}

/** 跟着说用的简单的字 */
export function easyTopicWords(skill: TopicSkill): TopicWord[] {
  return TOPIC_WORDS[skill].filter((w) => w.easy)
}

/** 只有复数的（一碗 noodles、一串 grapes、一包 fries）：They're noodles / Where are the noodles? */
export function pluralOnly(w: Pick<TopicWord, 'they'>): boolean {
  return w.they === true
}

/** 示范的句子：It's a dog / It's milk / It's football / They're noodles */
export function topicModel(w: TopicWord): string {
  return pluralOnly(w) ? `They're ${w.word}` : itIs(w.word, w.article)
}

/** 点错图的时候说那一张是什么：That's a cat / That's milk / Those are noodles */
export function topicThat(w: TopicWord): string {
  return pluralOnly(w) ? `Those are ${w.word}` : thatIs(w.word, w.article)
}

/** 听了以后点图怎么问：Where is the dog?（没写）/ Where are the noodles?（are）/ 运动：Which one is football?（which） */
export function findHow(skill: TopicSkill, w: TopicWord): 'which' | 'are' | undefined {
  if (skill === 'engSports') return 'which'
  return pluralOnly(w) ? 'are' : undefined
}
