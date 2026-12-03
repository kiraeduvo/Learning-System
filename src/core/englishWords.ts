// 英文主题的单字（看图说英文）：动物、水果和食物、身体、日常东西、大自然和交通
//
// 每个字：
//   word     示范说的字（英式英文、马来西亚常用的说法，例如 lorry；美式的 truck 放在 accept）
//   plural   复数；不可数的（milk、rice）跟 word 一样
//   article  It's a dog / It's an egg / It's the sun / It's rice（不可数的不用冠词）
//   emoji    图：只用 Emoji 12.0 以前的（旧一点的 Android 手机也看得到），一个字一张清楚的图
//   accept   听到这些也算对（全部小写）：单数、复数、小孩常说的（bunny）、语音识别常听错的（eye → i）；
//            两个字的放整个说法（ice cream），也放黏在一起的（icecream）和最重要的那个字（teddy）
//   easy     最简单、最常见的字（难度 1–2 只出这些）
//
// 成对的东西用单数（It's a shoe、It's a sock），不用 they're。
// 同一个主题里的字不能互相"算对"（测试会检查），例如 rain 跟 train 只差一个字母，所以不放 rain。

import type { EnArticle } from './english'

export type TopicSkill = 'engAnimals' | 'engFood' | 'engBody' | 'engThings' | 'engNature'

export interface TopicWord {
  word: string
  plural: string
  article: EnArticle
  emoji: string
  accept: string[]
  easy?: boolean
}

export const TOPIC_SKILLS: TopicSkill[] = ['engAnimals', 'engFood', 'engBody', 'engThings', 'engNature']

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
]

const FOOD: TopicWord[] = [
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
  { word: 'mango', plural: 'mangoes', article: 'a', emoji: '🥭', accept: ['mango', 'mangoes', 'mangos'] },
  { word: 'pineapple', plural: 'pineapples', article: 'a', emoji: '🍍', accept: ['pineapple', 'pineapples'] },
  { word: 'strawberry', plural: 'strawberries', article: 'a', emoji: '🍓', accept: ['strawberry', 'strawberries'] },
  { word: 'coconut', plural: 'coconuts', article: 'a', emoji: '🥥', accept: ['coconut', 'coconuts'] },
  { word: 'tomato', plural: 'tomatoes', article: 'a', emoji: '🍅', accept: ['tomato', 'tomatoes', 'tomatos'] },
  { word: 'carrot', plural: 'carrots', article: 'a', emoji: '🥕', accept: ['carrot', 'carrots'] },
  { word: 'bread', plural: 'bread', article: '', emoji: '🍞', accept: ['bread', 'breads'] },
  // 一碗面：It's noodles（复数，不放进难度 1 的 Where is the …?）
  { word: 'noodles', plural: 'noodles', article: '', emoji: '🍜', accept: ['noodles', 'noodle'] },
  { word: 'cookie', plural: 'cookies', article: 'a', emoji: '🍪', accept: ['cookie', 'cookies', 'biscuit', 'biscuits'] },
  { word: 'chocolate', plural: 'chocolate', article: '', emoji: '🍫', accept: ['chocolate', 'chocolates'] },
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
  { word: 'ball', plural: 'balls', article: 'a', emoji: '⚽', accept: ['ball', 'balls', 'football', 'bowl'], easy: true },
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
  { word: 'boat', plural: 'boats', article: 'a', emoji: '⛵', accept: ['boat', 'boats', 'ship', 'ships', 'sailboat'], easy: true },
  { word: 'cloud', plural: 'clouds', article: 'a', emoji: '☁️', accept: ['cloud', 'clouds', 'cloudy'] },
  { word: 'rainbow', plural: 'rainbows', article: 'a', emoji: '🌈', accept: ['rainbow', 'rainbows'] },
  { word: 'leaf', plural: 'leaves', article: 'a', emoji: '🍁', accept: ['leaf', 'leaves', 'leafs', 'leave'] },
  { word: 'mountain', plural: 'mountains', article: 'a', emoji: '⛰️', accept: ['mountain', 'mountains', 'hill', 'hills'] },
  { word: 'bike', plural: 'bikes', article: 'a', emoji: '🚲', accept: ['bike', 'bikes', 'bicycle', 'bicycles'] },
  // 马来西亚、英国都说 lorry；美式的 truck 也算对。语音识别常听成名字 Laurie
  {
    word: 'lorry',
    plural: 'lorries',
    article: 'a',
    emoji: '🚚',
    accept: ['lorry', 'lorries', 'truck', 'trucks', 'laurie', 'lori', 'lowry'],
  },
  {
    word: 'motorbike',
    plural: 'motorbikes',
    article: 'a',
    emoji: '🏍️',
    accept: ['motorbike', 'motorbikes', 'motorcycle', 'motorcycles', 'motor'],
  },
  {
    word: 'fire engine',
    plural: 'fire engines',
    article: 'a',
    emoji: '🚒',
    accept: ['fire engine', 'fire engines', 'fireengine', 'fire truck', 'fire trucks', 'firetruck', 'firetrucks'],
  },
  { word: 'ambulance', plural: 'ambulances', article: 'an', emoji: '🚑', accept: ['ambulance', 'ambulances'] },
  { word: 'helicopter', plural: 'helicopters', article: 'a', emoji: '🚁', accept: ['helicopter', 'helicopters', 'chopper'] },
  { word: 'rocket', plural: 'rockets', article: 'a', emoji: '🚀', accept: ['rocket', 'rockets'] },
]

export const TOPIC_WORDS: Record<TopicSkill, TopicWord[]> = {
  engAnimals: ANIMALS,
  engFood: FOOD,
  engBody: BODY,
  engThings: THINGS,
  engNature: NATURE,
}

/** 难度 1–2 用的简单的字 */
export function easyTopicWords(skill: TopicSkill): TopicWord[] {
  return TOPIC_WORDS[skill].filter((w) => w.easy)
}
