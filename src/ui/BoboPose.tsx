// Bobo 的动作图（白底去掉的 webp）：练习、奖励、聊天、动画课用。
// 10 张图都放在同一个位置，换图的时候 Bobo 不会跳。
// talking：平常 ↔ 张嘴 一直换（像在说话）；平常站着的时候偶尔眨眼。
import { useEffect, useState } from "react";
import "./bobo-pose.css";

export const POSES = [
  "happy",
  "talk",
  "blink",
  "cheer",
  "wow",
  "think",
  "sad",
  "wave",
  "point",
  "listen",
] as const;
export type BoboPoseName = (typeof POSES)[number];

const src = (p: BoboPoseName) =>
  `${import.meta.env.BASE_URL}bobo/bobo-${p}.webp`;

// 先载好，换图的时候才不会闪
let preloaded = false;
function preload() {
  if (preloaded || typeof Image === "undefined") return;
  preloaded = true;
  for (const p of POSES) new Image().src = src(p);
}

/** 现在要显示哪一张（说话、眨眼） */
export function shownPose(
  pose: BoboPoseName,
  talking: boolean,
  mouthOpen: boolean,
  blinking: boolean,
): BoboPoseName {
  if (talking && (pose === "happy" || pose === "talk"))
    return mouthOpen ? "talk" : "happy";
  if (pose === "happy" && blinking) return "blink";
  return pose;
}

export function BoboPose({
  size,
  pose = "happy",
  talking = false,
}: {
  size: number;
  pose?: BoboPoseName;
  talking?: boolean;
}) {
  const [mouthOpen, setMouthOpen] = useState(false);
  const [blinking, setBlinking] = useState(false);

  useEffect(preload, []);

  useEffect(() => {
    if (!talking) return;
    const t = window.setInterval(() => setMouthOpen((m) => !m), 190);
    return () => {
      window.clearInterval(t);
      setMouthOpen(false);
    };
  }, [talking]);

  useEffect(() => {
    if (talking || pose !== "happy") return;
    let off = 0;
    const t = window.setInterval(() => {
      setBlinking(true);
      off = window.setTimeout(() => setBlinking(false), 160);
    }, 3600);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(off);
      setBlinking(false);
    };
  }, [talking, pose]);

  const shown = shownPose(pose, talking, mouthOpen, blinking);
  // 欢呼、惊讶、难过：换过去的时候跳一下
  const pop = pose === "cheer" || pose === "wow" || pose === "sad";
  return (
    <span
      className="bobo-pose"
      style={{ width: size, height: size }}
      data-bobo={shown}
    >
      <img
        key={pop ? pose : "still"}
        className={pop ? `pop ${pose}` : ""}
        src={src(shown)}
        alt=""
        draggable={false}
      />
    </span>
  );
}
