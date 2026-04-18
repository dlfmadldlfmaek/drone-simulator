/**
 * 키보드 → 드론 조종 입력 매핑 (Mode 2)
 *
 * ┌─────────────────┐  ┌─────────────────┐
 * │   Left Stick    │  │   Right Stick   │
 * │  Throttle / Yaw │  │  Pitch  / Roll  │
 * │                 │  │                 │
 * │    W ↑ Throt+   │  │    I ↑ Pitch-   │
 * │ A← Yaw-  →D    │  │ J← Roll-  →L   │
 * │    S ↓ Throt-   │  │    K ↓ Pitch+   │
 * └─────────────────┘  └─────────────────┘
 *
 * Pitch-: 기수 앞으로 기울임 → 전진
 * Roll- : 왼쪽 기울임 → 좌측 이동
 */

import { useEffect, useRef, useCallback } from "react";

export interface DroneInput {
  /** -1 ~ +1, +1 = 상승 */
  readonly throttle: number;
  /** -1 ~ +1, +1 = 반시계(좌회전) */
  readonly yaw: number;
  /** -1 ~ +1, +1 = 기수 들어올림(후진) */
  readonly pitch: number;
  /** -1 ~ +1, +1 = 오른쪽 기울임 */
  readonly roll: number;
}

const ZERO_INPUT: DroneInput = { throttle: 0, yaw: 0, pitch: 0, roll: 0 };

export function useKeyboard(): DroneInput {
  const keysRef = useRef(new Set<string>());
  const inputRef = useRef<DroneInput>(ZERO_INPUT);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    keysRef.current.add(e.key.toLowerCase());
  }, []);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    keysRef.current.delete(e.key.toLowerCase());
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  // 매 프레임 호출되도록 ref를 갱신 (useFrame에서 .current 참조)
  const keys = keysRef.current;
  const has = (k: string) => keys.has(k);

  // Left stick
  const throttle = (has("w") ? 1 : 0) + (has("s") ? -1 : 0);
  const yaw = (has("a") ? 1 : 0) + (has("d") ? -1 : 0);

  // Right stick
  const pitch = (has("k") ? 1 : 0) + (has("i") ? -1 : 0);
  const roll = (has("l") ? 1 : 0) + (has("j") ? -1 : 0);

  inputRef.current = { throttle, yaw, pitch, roll };
  return inputRef.current;
}
