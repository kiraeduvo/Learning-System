# 视频：Bobo 和朋友们

像 Dino AI 那样：主页的 Bobo 会动（呼吸、眨眼、挥手、说话、听、欢呼）；每一个单元有一个**客串的朋友**演小短片，
Bobo 在旁边当老师。角色全部是我们自己设计的（不是 Dino AI 的 Chef Boo、Max，也不是任何卡通的角色）。

## 角色

| 角色 | 是谁 | 用在哪里 |
|---|---|---|
| **Bobo** 🦖 | 薄荷绿小恐龙，黄色围巾（`mascot-art.md`） | 主页、每一课当老师、聊天 |
| **Tapi** 🍉 | 马来貘宝宝，在巴刹（菜市场）卖水果 | 第一单元「Tapi 的水果摊」：apple、banana、watermelon |
| 以后的单元（先不用做） | Oki 红毛猩猩（动物）、Kiki 鼠鹿（颜色）、Rangi 犀鸟开巴士（交通工具） | 第一课在手机上试过、好的话再做 |

## 先选画风（很重要）

Bobo 的 10 张图、所有视频、以后的角色**都用同一个**画风（`mascot-art.md` 里也是这两个）。每一个 prompt 最前面先贴这一段。

**A：3D 卡通（像 Dino AI，推荐）**

```
Cute 3D animated cartoon style, like a modern animated family film: soft rounded shapes,
smooth slightly glossy materials, soft warm lighting, big shiny expressive eyes,
bright friendly colours, made for young children.
```

**B：日系 2D（跟故事的 Lily、Tom、Pip 一样）**

```
Cute anime style for a children's learning app, soft clean line art, gentle cel shading,
pastel colours, big shiny eyes, friendly and kind.
```

## 怎么做（每一段视频都一样）

1. **先做一张「开头画面」图**（用 Gemini 生图，上传角色的图当参考），下面都写好了。
2. **用这张图做视频**：
   - 最好用 **Flow 的 Frames to Video**：开头和结尾都放**同一张图**，视频最后会回到一开始的样子。
     这样视频可以一直循环播，几段视频也可以无缝接起来（Bobo 从「呼吸」换到「挥手」不会跳）。
   - Gemini app 上传图片做视频也可以（只能放开头那张，循环的时候会跳一下，没关系）。
3. **横的 16:9**，720p 或 1080p，每段 **8 秒**（写 4–6 秒的可以短一点）。
4. **声音不用管**：app 会关掉视频的声音，用我们自己录的英文 / 中文 / 马来文来讲。
5. **画面不要有字**（AI 写的字常常是乱的）。每个 prompt 已经写了 no text。
6. 每段生成 2 次挑好的。角色一直闪、变形、多了手脚、颜色变了的不要用。
7. 存档名字照表格；上传到 https://github.com/kiraeduvo/Learning-System/upload/ccr-229f2d28-bi1yzf/art-inbox
   （说明栏打 `[skip ci]`）。不方便改名的话，照表格的顺序上传，我看画面来认。

Gemini / Flow 每天能生成的视频有限，可以分几天做。顺序：
**① Bobo 的 10 张图（`mascot-art.md`）→ ② Bobo 主页 → ③ Tapi 的水果摊。**

每一段视频的 prompt = **画风** + **「视频共同的一段」** + **那一段自己的动作**：

```
Animate this picture. The camera stays completely still: no zoom, no pan, no cuts.
Smooth, gentle, cute movements, not too fast. Keep exactly the same character, colours
and background the whole time. No text, no letters, no subtitles, no logos,
no extra characters. No talking sounds needed.
```

---

## 一、Bobo 的主页（6 段，一直循环播）

### 开头画面：`bobo-home.png`

先贴画风，再贴这一段，**上传 `bobo-happy.png`**：

```
Use the uploaded picture of Bobo as the character reference: the same baby dinosaur,
same colours, same yellow scarf.
Wide 16:9 picture. Bobo stands in the exact centre of the picture, full body, facing
the viewer, about 55% of the picture height, feet on the grass, smiling.
Background: a sunny, peaceful tropical garden in Malaysia: soft green grass, a few
coconut palms and banana trees, red hibiscus flowers, gentle hills and fluffy white
clouds far away. Keep the area right around Bobo simple and uncluttered.
Nothing important near the left and right edges. No text, no letters, no logos.
```

> 为什么 Bobo 要在正中间：手机直着拿的时候，app 会切掉左右两边，只看到中间。

### 视频（开头、结尾都放 `bobo-home.png`）

| 存档名字 | 长度 | 那一段自己的动作（贴在最后） | 用在哪里 |
|---|---|---|---|
| `bobo-idle.mp4` | 8 秒 | Bobo stands and breathes gently, blinks a few times, looks around curiously and smiles, sways a little from side to side. At the end Bobo is back in the starting pose. | 平常（没事的时候） |
| `bobo-wave.mp4` | 6–8 秒 | Bobo waves hello to the viewer with one hand, with a big happy smile and a small happy bounce, then lowers the hand back to the starting pose. | 打开 app 打招呼、再见 |
| `bobo-talk.mp4` | 4–8 秒 | Bobo talks happily to the viewer: the mouth opens and closes as if speaking, small friendly hand gestures, little nods. At the end Bobo is back in the starting pose. | Bobo 说话的时候 |
| `bobo-listen.mp4` | 4–8 秒 | Bobo puts one hand behind the ear and leans forward a little, listening carefully with a small smile, nods slowly, then goes back to the starting pose. | 等孩子说话（麦克风开着） |
| `bobo-think.mp4` | 4–8 秒 | Bobo taps the chin with one finger and looks up, thinking, tilts the head a little, then smiles with a small "I know!" and goes back to the starting pose. | 等 AI 回答、想一想 |
| `bobo-cheer.mp4` | 6–8 秒 | Bobo jumps with joy two times, both arms up, eyes happily closed, a few small sparkles around, then lands back in the starting pose. | 答对、过关 |

---

## 二、第一单元：Tapi 的水果摊（5 段）

### 角色图：`tapi.png`

先贴画风，再贴这一段：

```
Full body, standing, facing the viewer, centred, the whole body inside the picture
with space around it. Plain pure white background, no shadow, no floor, no text.
Character: an original baby Malayan tapir named Tapi, about 3 heads tall, round chubby
body. Coloured like a real Malayan tapir: black head, black front legs and back legs,
and a big white band across the middle of the body like a blanket. Small round ears
with white tips, a short soft rounded snout, big shiny friendly eyes, rosy cheeks.
Wears a little straw hat and a small green apron with a tiny red hibiscus flower on it.
Smiling happily.
```

### 开头画面：`tapi-stall.png`

先贴画风，再贴这一段，**上传 `tapi.png`**：

```
Use the uploaded picture of Tapi as the character reference: the same baby tapir,
same colours, same straw hat and green apron.
Wide 16:9 picture. A colourful, cheerful fruit stall at a Malaysian morning market,
under a striped awning, warm morning light. Tapi stands behind the wooden counter in
the centre, facing the viewer, smiling. On the counter, clearly apart from each other:
a basket of shiny red apples on the left, a bunch of yellow bananas in the middle,
and on the right one big whole green watermelon next to a plate of ready-cut red
watermelon slices. Simple background.
No text, no letters, no price tags, no signs, no logos.
```

### 视频（开头放 `tapi-stall.png`；结尾不用放）

| 存档名字 | 长度 | 那一段自己的动作（贴在最后） | 课里讲什么 |
|---|---|---|---|
| `tapi-hello.mp4` | 8 秒 | Tapi waves hello to the viewer with both hands and bounces happily, then turns and proudly shows the fruits on the counter with one hand. | Hi! I'm Tapi. This is my fruit stall! |
| `tapi-apple.mp4` | 8 秒 | Tapi picks up one shiny red apple from the basket, holds it up high to show the viewer, rubs it on the apron so it shines, then takes a big crunchy bite and smiles while chewing. | apple |
| `tapi-banana.mp4` | 8 秒 | Tapi picks up one yellow banana, peels it slowly, takes a bite and makes a happy "yummy" face, rubbing the tummy. | banana |
| `tapi-watermelon.mp4` | 8 秒 | Tapi pats the big whole watermelon (it sounds hollow), then picks up a red slice from the plate, takes a big juicy bite, a little juice drips, and Tapi laughs happily. | watermelon |
| `tapi-bye.mp4` | 8 秒 | Tapi puts one apple, one banana and one slice of watermelon on a plate, pushes the plate towards the viewer like a present, then waves goodbye with a big smile. | 复习三个字、再见 |

课的流程（我来做）：看 Tapi 的短片 → Bobo 教这个字 → 听音点图 → 跟着说 → Tapi 问「你要 apple 还是 banana？」小对话 → 奖励。
