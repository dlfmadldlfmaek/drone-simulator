/**
 * 한국교통안전공단 초경량비행장치 조종자 실기시험 코스 규격
 *
 * 근거: 「초경량비행장치 조종자 증명 운영세칙」
 *       멀티콥터 표준 코스 (8자 비행)
 *
 * 좌표계: Three.js 기준 (X: 우측, Y: 위, Z: 후방)
 *         코스 중심(이착륙장)을 원점(0, 0, 0)으로 설정
 *
 *  ┌──────────────── 20m ────────────────┐
 *  │                                      │
 *  │    [좌측폴대]           [우측폴대]    │  ← 전방 10m
 *  │        ●                    ●        │
 *  │         \                  /         │
 *  │          \                /          │
 *  │           \     [A]     /           │  ← 전방 5m (호버링)
 *  │            \    ●      /            │
 *  │             \  / \   /              │
 *  │              \/   \ /               │
 *  │              /\   /\                │
 *  │             /  \ /  \               │
 *  │            /    X    \              │  ← 8자 교차점
 *  │           /   / \    \             │
 *  │          /   /   \    \            │
 *  │                                      │
 *  │              [이착륙장]               │  ← 원점 (0, 0, 0)
 *  │                 ⊙                    │
 *  │              지름 3m                  │
 *  │                                      │  20m
 *  └──────────────────────────────────────┘
 */

// ── 시험장 전체 ─────────────────────────────────────────────
export const EXAM_FIELD = {
  width: 20, // m (X축)
  depth: 20, // m (Z축)
} as const;

// ── 이착륙장 ────────────────────────────────────────────────
export const LANDING_PAD = {
  position: [0, 0, 0] as const, // 원점
  diameter: 3, // m
  color: "#ffffff",
  borderColor: "#e74c3c",
} as const;

// ── 호버링 지점 (A) ─────────────────────────────────────────
export const HOVER_POINT = {
  label: "A",
  position: [0, 0, -5] as const, // 전방 5m
  altitude: 5, // m — 호버링 고도
  markerRadius: 0.15,
  color: "#f1c40f",
} as const;

// ── 폴대 (장애물) ───────────────────────────────────────────
export interface Pole {
  readonly label: string;
  readonly position: readonly [number, number, number];
  readonly height: number;
  readonly radius: number;
  readonly color: string;
}

export const POLES: readonly Pole[] = [
  {
    label: "좌측 폴대",
    position: [-5, 0, -10], // 전방 10m, 좌측 5m
    height: 1.5,
    radius: 0.04,
    color: "#e74c3c",
  },
  {
    label: "우측 폴대",
    position: [5, 0, -10], // 전방 10m, 우측 5m
    height: 1.5,
    radius: 0.04,
    color: "#3498db",
  },
] as const;

// ── 경유 콘 (코스 경계 및 가이드) ───────────────────────────
export interface Cone {
  readonly label: string;
  readonly position: readonly [number, number, number];
  readonly height: number;
  readonly color: string;
}

export const CONES: readonly Cone[] = [
  // 코스 경계 콘 — 시험장 네 모서리
  { label: "경계 FL", position: [-10, 0, -10], height: 0.5, color: "#e67e22" },
  { label: "경계 FR", position: [10, 0, -10], height: 0.5, color: "#e67e22" },
  { label: "경계 BL", position: [-10, 0, 10], height: 0.5, color: "#e67e22" },
  { label: "경계 BR", position: [10, 0, 10], height: 0.5, color: "#e67e22" },

  // 8자 비행 경유 콘 — 좌/우 폴대 주변 가이드
  { label: "좌 전방", position: [-5, 0, -13], height: 0.5, color: "#f39c12" },
  { label: "좌 외측", position: [-8, 0, -10], height: 0.5, color: "#f39c12" },
  { label: "좌 후방", position: [-5, 0, -7], height: 0.5, color: "#f39c12" },
  { label: "우 전방", position: [5, 0, -13], height: 0.5, color: "#f39c12" },
  { label: "우 외측", position: [8, 0, -10], height: 0.5, color: "#f39c12" },
  { label: "우 후방", position: [5, 0, -7], height: 0.5, color: "#f39c12" },
] as const;

// ── 비행 코스 경로 (순서대로) ────────────────────────────────
/**
 * 실기시험 비행 순서:
 * 1. 이착륙장에서 이륙 (수직 상승 → 고도 5m)
 * 2. A 지점으로 전진 → 호버링 (10초)
 * 3. 좌측 폴대 선회 (반시계)
 * 4. 중앙(A) 통과
 * 5. 우측 폴대 선회 (시계)
 * 6. 중앙(A) 복귀 → 8자 1회 완성
 * 7. 2회째 8자 반복
 * 8. A 지점 복귀 → 호버링
 * 9. 측풍비행 (좌/우 횡이동)
 * 10. 이착륙장 복귀 → 착륙
 */
export const FLIGHT_PATH = [
  { label: "이륙", position: [0, 0, 0] as const },
  { label: "상승", position: [0, 5, 0] as const },
  { label: "호버링(A)", position: [0, 5, -5] as const },
  { label: "좌측 진입", position: [-2, 5, -8] as const },
  { label: "좌측 폴대 선회", position: [-5, 5, -10] as const },
  { label: "좌측 복귀", position: [-2, 5, -8] as const },
  { label: "중앙 통과", position: [0, 5, -5] as const },
  { label: "우측 진입", position: [2, 5, -8] as const },
  { label: "우측 폴대 선회", position: [5, 5, -10] as const },
  { label: "우측 복귀", position: [2, 5, -8] as const },
  { label: "중앙 복귀", position: [0, 5, -5] as const },
  { label: "착륙 접근", position: [0, 5, 0] as const },
  { label: "착륙", position: [0, 0, 0] as const },
] as const;

// ── 비행 제한 ───────────────────────────────────────────────
export const FLIGHT_LIMITS = {
  maxAltitude: 5, // m
  hoverToleranceHorizontal: 1, // m — 호버링 시 수평 허용 오차
  hoverToleranceVertical: 1, // m — 호버링 시 수직 허용 오차
  landingPadTolerance: 1.5, // m — 착륙 시 패드 중심으로부터 허용 거리
} as const;
