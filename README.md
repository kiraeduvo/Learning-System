# 学习乐园（Learning System）

给自己孩子用的学习 app。第一版是**学前数学（4–5 岁）**，跟着马来西亚学前课纲 Matematik Awal 的三个部分：
Pranombor（数前概念）、Konsep Nombor（数的概念）、Bentuk dan Ruang（形状与空间）。

- 不用上网（只有「跟小熊聊天」要上网）、不用登录、没有广告，资料只存在手机里
- 全程有语音读题（中文 / Bahasa Melayu / English）
- 题目是自动生成的，可以一直练；会按孩子的表现自动调难度

## 🏠 主页（照 Dino AI 的样子）

底下 4 个分页：
- **Bobo**：小恐龙站在风景里（AI 生成的影片，`public/bobo/`），会呼吸、挥手打招呼、说话时会动；说话气泡告诉孩子下一步做什么（今天还没练习 → 今天的练习；
  练过了 → 闯下一关；今天练够了 → 听故事），只有一个大按钮；大的 🎤 按钮跟它聊天
- **课程**：数学 / 英文、开始练习、闯关地图、动画课、每一种练习
- **探索**：故事、儿歌、聊天、打卡、贴纸册
- **游戏**：小游戏、盲盒、换装

从别的画面回来会停在刚才的分页。

## 🗺️ 闯关地图

「课程」分页按「闯关」：一条弯弯的小路，一关一关走（英文 45 关、数学 66 关，分成动物森林、水果农场、字母谷、文法城堡……）。

- 每一关 5 题，是一个游戏的一个难度；全对 3 颗星、错 1 题 2 颗、其他 1 颗
- 过了才开下一关；每一区最后一关是 👑 挑战关
- 过关以后按「下一关」直接玩下去；想拿更多星星可以回地图重玩
- 闯关的进度跟主页的游戏图块分开记录；今天的练习次数上限也算闯关

## 🎬 动画课

第一课是英文的「🍉 Tapi 的水果摊」：看马来貘 Tapi 的短片学 apple、banana、watermelon，Bobo 在左下角教，接着点图、跟着说、跟 Tapi 小对话（想要 apple 还是 banana？），一开口就加金币，最后有给家长看的小报告。

数学页的「🎬 动画课」：立体形状、看时钟、认识钱。小老师一句一句讲，白板上的东西跟着跳出来、滚、转（时钟的针会慢慢转），讲完做 4 题，上完课多 5 个金币。

## 📅 每日打卡

每天玩完一次（练习、闯关、故事、小游戏、聊天都算）就自动盖一个小动物章。
连续 7 天送 20 个金币（14 天、21 天……每满 7 天再送）。主页「📅 打卡」看月历，今天盖过会打勾。

## 📊 每周报告（家长区）

家长区最上面：最近 7 天玩了几天、几分钟、做了几题、第一次就对的比例（跟上一周比），
每个游戏做得好不好、要多练什么，可以一键分享到 WhatsApp。

## 🎮 小游戏

- 翻牌配对：找两张一样的图，翻开的时候用英文念出来
- 戳气球：听英文（颜色、动物、数字），戳对的气球
- 跟怪兽赛跑：答对一题小伙伴往前跳一格，怪兽慢慢走，先到终点的赢
- 玩完有星星和金币

## 📖 2D 小故事

英文主页的「故事」：一页一页用英文念，中间停下来问问题（点卡片或点画面里的东西），讲完有星星和金币。
角色和背景的图（anime 风格）用 Gemini 生成，怎么做写在 [docs/story-art.md](docs/story-art.md)；
还没有图的时候先用 emoji 代替。

## 🎁 金币和盲盒

- 玩游戏得金币：每答对一题 1 个；闯关多拿到一颗星 +5；第一次过 👑 关 +10
- 主页「盲盒」：一盒 30 个金币，四套小动物（森林、海洋、恐龙、天空）各 6 只
- 不会抽到一样的；有稀有、超稀有；打开时念出英文名字（Wow! A dragon!）

## 英文：跟小熊聊天（AI）

英文那一页的第一个图块。孩子选一个话题（动物、食物、颜色、身体、玩具、外面），小熊用很短的英文问问题，
孩子用说的（手机内建的语音识别）或点图回答，小熊再接着聊。照 4 岁的程度：

- 一句 3–6 个字，一次只问一个问题，每次都有两个图可以点（yes 👍 / no 👎、dog 🐶 / cat 🐱）
- 说错了不纠正，用对的说法再说一次（"Yes! A big dog!"）
- 会玩小游戏：数数、动物叫声、"Touch your nose!"
- 孩子听不懂、说中文、或按「?」时，小熊用中文（或马来文）帮忙；家长区可以关掉
- 没听到会先重复问题；还是没有就问更简单的问题；一直没回答就等孩子自己按麦克风
- 每次 5 分钟、每天最多 15 分钟（家长区可以改）。时间到小熊说再见，照回答的次数给星星
- 名字是中文的话，小熊用拼音叫（英文的声音读不出中文字）

**需要 Anthropic 的 API key**（Claude 的 API，要付费，用多少付多少）：

1. 用电脑或手机打开 **console.anthropic.com**，注册或登入（跟 claude.ai 的帐号是分开的）
2. Billing 充值（例如 US$5）；建议在 Limits 设定每月的花费上限
3. API Keys → Create Key，复制
4. 在 app 里：主页右上角「家长」（旧版是淡淡的 ⚙︎ 齿轮）→ 答一题加法 → AI 聊天 → 贴上 → 保存 → 测试连接

费用（估计，每次 5 分钟）：Opus 5.5（默认，最聪明）大约 US$0.10–0.25；Sonnet 5.5 大约一半；
Haiku 5.5（最快、最便宜）大约 US$0.01。家长区的聊天记录有每一次的费用。觉得小熊回答太慢，可以换 Haiku 5.5。

隐私和安全：

- key 只存在这台手机：不会放进备份，GitHub 和 APK 里都没有
- 聊天时，孩子的名字和说的话会送到 Anthropic（用来产生回答）
- 每一句都存在手机里给家长看（家长区 → 聊天记录）。孩子说了让人担心的话（受伤、害怕……），小熊会叫孩子告诉爸爸妈妈，记录上标示 ⚠️
- 没有自己的伺服器，key 存在手机里：请设定花费上限；手机不见了，到 Console 把 key 删掉

## 英文为主

- 打开 app，主页先到「ABC 英文」（数学还在，按「123 数学」切过去）
- **英文默认不用开口说**：全部是「听一听，点出来」，不用麦克风。
  想要孩子开口说：家长区 → 英文的声音 → 打开「要孩子开口说英文」（难度 2 跟着说、难度 3 自己说）

## 英文文法（听一听，点出来）

| 游戏 | 题目 | 玩法 |
|---|---|---|
| a / an / the（10 题） | apple、egg、elephant、dog、sun、moon… | 图卡写着 a apple / an apple，小熊照顺序念「A apple, or an apple?」，点对的 |
| I / you / we / they / he / she / it（20 题） | Where is he? / Where is she? / Where are they? / Where am I? | 点对的人：男生、女生、东西、一群人；I 是小熊、you 是小朋友、we 是小熊跟小朋友 |

点错：a / an 说「Listen: an apple.」再问一次；人物说那一张是什么（That's a girl.）再问一次。

## 🔤 英文：字母 ABC

- 字母：听「Which one is the letter B?」，点对的字母卡（难度 1：A–J 三张；2：A–Z 四张；3：小写）
- 开头的字母：听「Which one starts with B?」，点对的图（熊、猫、狗……）
- 点对说「B is for bear!」；点错说那是什么（That's the letter D. / That's a cat. Cat starts with C.）再问一次
- 闯关地图多了「字母谷」

## 英文：看图说英文（11 种，160 多个字）

| 主题 | 例子 |
|---|---|
| 说出东西、颜色、数字 | cat、red、three |
| 动物（20 个） | dog、cow、elephant、giraffe、zebra… |
| 水果（20 个） | banana、mango、durian、rambutan、mangosteen… |
| 食物（20 个） | rice、noodles、pizza、burger、fries… |
| 交通工具（20 个） | bus、lorry、fire engine、taxi、helicopter… |
| 运动（20 个） | football、badminton、swimming、ping pong… |
| 身体（12 个） | nose、eye、hand、tooth… |
| 日常东西（18 个） | book、shoe、bag、umbrella、teddy bear… |
| 大自然（12 个） | sun、rainbow、sea、beach、volcano… |

八个主题的玩法（默认，不用开口说）：难度 1 三张图点一张，难度 2–3 四张图，都用这个主题**全部的字**。
说出东西、颜色、数字也一样是点图（Where is the cat? / Which one is red? / Which one is three?）。

家长区打开「要孩子开口说英文」的话：

- 难度 1「听一听，点出来」（Where is the dog?）：三张图点一张，全部的字
- 难度 2 跟着说（It's a dog. Can you say dog?）：每个主题 6–8 个最简单的字
- 难度 3 自己说（What's this?）：全部的字
- 运动问 Which one is football? / What sport is this?；一串葡萄、一碗面、一包薯条说 They're grapes / Where are the noodles?
- emoji 没有的马来西亚水果（durian、rambutan、papaya、dragon fruit、starfruit、mangosteen）是 app 自己画的图

## 换装

孩子可以选主角（小熊、小兔、小鸡、小猫），给它戴帽子、眼镜、领结（24 件）。
集到一定的星星就开放（星星不会用掉）；新开放的有 NEW。主角会出现在主页、练习和奖励画面。

## 英文：看图说英文（最早的 3 种）

主页上面可以切换「123 数学」和「ABC 英文」。英文课全部用英文读题，孩子按大大的麦克风说英文：

| 游戏 | 难度 1 | 难度 2–3 |
|---|---|---|
| 说出东西（cat、apple、ball…） | 跟着说：It's a cat. Can you say cat? | 回答：What's this? |
| 颜色（red、blue…） | 跟着说 | 回答：What colour is it? |
| 数字（one–ten） | 跟着说（1–3） | 回答：How many apples?（到 5、到 10） |

- 用手机内建的 Google 语音识别，**不用 API key、不用钱**；第一次会问麦克风权限，请选允许
- 小熊问完会**自己开始听**，不用按麦克风。麦克风变红、外面的圈跟着声音动，就是在听了，这时候说就好
  （小熊说话的时候不会听，不会把小熊自己的声音当成孩子说的）
- 一听到对的字马上下一题，不用等孩子停下来
- 小孩的发音不一定听得准，所以判断很宽松：复数、整句、常见的听错（three → tree）、
  小孩常见的发音（tat → cat、wed → red、lellow → yellow）都算对
- 没听到、说错：小熊再说一次（Listen: cat. Your turn!）又自己听，一题自动听 3 次；之后按麦克风再试
- 说不出来两次：会显示那个字，也可以按 ▶ 跳到下一题；麦克风不能用时可以按 ✓ 继续
- 家长区有「🎤 测试：说一句英文」，可以看手机听到了什么、音量条有没有跟着声音动

## 英文的声音

- 英文课的句子（It's a cat. Can you say cat?、Where is the dog?、Good job!……一共 1246 句）是**预先录好的自然人声**，
  放在 app 里（6 MB，不用上网）。用 Kokoro-82M 的 af_heart 声音产生（Apache-2.0 授权，可以免费用；美式口音）
- 照家长区的「说话速度」播快 / 播慢（音调不变）
- AI 聊天、中文、马来文用手机的语音（小熊每次说的话不一样，没办法预先录）。
  家长区 → 英文的声音：可以选手机的哪一个英文声音、按 🔊 听听看；也可以关掉录好的声音，全部用手机的语音

## 现在有的数学游戏（22 种）

| 部分 | 游戏 | 建议年龄 |
|---|---|---|
| Pranombor | 比大小、按颜色分类、按形状分类、比多少、找规律、从小排到大 | 4+ |
| Konsep Nombor | 数数 1–5、认数字 1–5、数字排顺序、数字配对 | 4+ |
| Konsep Nombor | 数数 1–10、认数字 1–10、描数字 0–9 | 5+ |
| Konsep Nombor | 认识钱（RM1–RM50 钞票、数钱 2–10 令吉）、看时钟（整点、半点） | 5+ |
| Operasi Nombor | 10 以内加法、10 以内减法（看图 → 算式） | 5+ |
| Operasi Nombor | 20 以内加法、20 以内减法（10 以内会了才开放；总数 11–20，图像十格框一行 5 个） | 5+ |
| Bentuk dan Ruang | 认识形状（圆形、三角形、正方形、长方形）、位置（上下、里外、旁边、前后） | 4+ |
| Bentuk dan Ruang | 立体形状（球体、正方体、圆柱体、圆锥体、长方体；难度 3 认生活里的东西） | 5+ |

一开始只开放 4 个最基本的游戏，孩子练得不错后会自动开放下一个（家长区可以设定全部开放）。

## 背景音乐和儿歌

- 背景音乐是用 AI 生成的原创音乐（`public/music/`，压成 ogg，一共约 6 MB）：
  主页 4 首轮流（右上角 🎵 换下一首）、闯关地图、故事、练习 / 小游戏 / 动画课（比较小声）各一首，一直循环播。
  从别的画面回到主页会接着刚才的地方播。
- 小熊说话时自动压低，孩子对着麦克风说英文时暂停；聊天、家长区不播。家长区可以关掉、调音量、设定练习时不要播。
- 「🎵 儿歌」：字母歌、数数歌、颜色歌（歌词是我们自己写的），点一首就唱、歌词跟着出来。
- 过关的时候播一小段过关音乐。

## 安装到 Android 手机

1. 用手机打开 **https://github.com/kiraeduvo/Learning-System/releases/tag/apk-latest**
2. 下载 `learning-system.apk`
3. 打开下载的文件。手机会问要不要允许"安装未知来源的应用"，选允许
4. 安装好后，桌面会出现「学习乐园」小熊图标

**更新**：每次代码有更新，GitHub 会自动打包新的 APK（大约 5–10 分钟），一样从上面的链接下载安装。

## 第一次使用

1. 输入孩子的名字、出生年份、选头像和语言
2. 点主页右上角「家长」（旧版是 ⚙︎ 齿轮）进家长区（要答一题加法，防止孩子乱改）
3. 在「语音」那里按「测试语音」。没有声音的话，到手机的
   「设置 → 系统 → 语言和输入法 → 文字转语音」下载中文 / 马来文语音资料
4. 可以设定：每次几题、每天最多几次、说话速度、奖励目标（例如集满 30 颗星星去公园）

## 设定固定签名（建议做一次）

Android 规定：新版 APK 的签名要跟旧版一样，才能直接覆盖安装。
没有设定的话，每次更新要先「导出备份 → 删除 app → 安装新版 → 还原备份」。

设定方法（只要做一次）：到 GitHub 这个 repo 的
**Settings → Secrets and variables → Actions → New repository secret**，加两个：

| 名字 | 内容 |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | 签名档（base64 文字） |
| `ANDROID_KEYSTORE_PASSWORD` | 签名档密码 |

加好后到 **Actions → Build APK → Run workflow** 重新打包一次。
签名档和密码不要放进代码里（这个 repo 是公开的）。

## 资料备份

所有进度只存在这台手机里。换手机或删除 app 之前：家长区 → 资料备份 → 导出备份
（可以发给自己的 WhatsApp 或存到 Google Drive）。新手机上第一次打开时选「我有备份，要还原」。

## 开发

```bash
npm install
npm run dev        # 浏览器里开发：http://localhost:5173
npm test           # 单元测试（题目生成器、学习流程）
npm run build      # 打包网页
npx cap sync android   # 把网页放进 Android 项目
```

- `src/core/`：技能地图（`skills.ts`）、学习流程（`learning.ts`）、三种语言（`i18n.ts`）
- `src/core/games/`：每个游戏的题目生成器一个文件（`generators.ts` 负责分派）
- `src/engines/`：八种题型：数数、选择题、拖拉分类、描数字、排顺序、数字配对、位置、加减法
- `src/screens/`：主页、练习、奖励、贴纸册、家长区
- `android/`：Capacitor 产生的 Android 项目；`scripts/make-icons.cjs` 产生图标
- `android/app/src/main/java/com/kiraeduvo/learningsystem/KidSpeechPlugin.java`：自己写的语音识别插件
  （会告诉 app 麦克风什么时候真的开始听、音量、一边听一边猜的字）；`src/services/listen.ts` 用它
- `public/voice/`：英文课录好的句子（清单在 `src/core/voicePhrases.ts`）。加了新的字、改了句子要重新录：
  `node scripts/voice-list.mjs > voice-list.json`，再照 `scripts/make-voice.py` 最上面的说明做。
  `npm test` 会检查每一句都有录音。自动念错的字（例如 rambutan）在 `make-voice.py` 的 `PHONEMES` 给正确的音标
- `src/core/englishWords.ts`：英文主题的字（图、冠词、算对的说法）；emoji 没有的图画在 `src/ui/topicArt.tsx`
- `.github/workflows/android.yml`：自动打包 APK

## 课纲说明

技能按 KSPK / KP2027 学前课纲 Matematik Awal 的分类整理，建议年龄（4+ / 5+）是大概的。
官方 DSKP 的 Standard Pembelajaran 编号还没对照，之后补上（见 [ROADMAP.md](ROADMAP.md)）。
