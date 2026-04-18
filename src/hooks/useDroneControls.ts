/**
 * 드론 물리 제어 훅
 *
 * 4-모터 추력 모델:
 *
 *       Front
 *    M1 ╲   ╱ M2        M1, M2 = 전방 좌/우
 *        ╲ ╱             M3, M4 = 후방 좌/우
 *        ╱╲
 *    M3 ╱   ╲ M4        CW: M1, M4  /  CCW: M2, M3
 *       Back
 *
 * ● Thrust (상승)  = Σ(Fi)   — 4개 모터 추력 합
 * ● Yaw   (회전)  = (CW 합) - (CCW 합)   — 반토크 차이
 * ● Roll  (좌우)  = (우측 합) - (좌측 합) — M2+M4 vs M1+M3
 * ● Pitch (전후)  = (후방 합) - (전방 합) — M3+M4 vs M1+M2
 *
 * PID 컨트롤러가 사용자 입력(setpoint)과 현재 자세(measured)의
 * 오차를 줄이는 방향으로 각 모터 추력을 조절한다.
 */

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RapierRigidBody } from "@react-three/rapier";
import { Euler, Quaternion, Vector3 } from "three";
import { pidStep, INITIAL_PID_STATE, PIDState, PIDGains } from "./pid";
import { DroneInput } from "./useKeyboard";

// ── 물리 상수 ────────────────────────────────────────────────
const DRONE_MASS = 1.5; // kg
const GRAVITY = 9.81;
const HOVER_THRUST = DRONE_MASS * GRAVITY; // 호버링에 필요한 총 추력

const MAX_THRUST = HOVER_THRUST * 2.0; // 최대 총 추력
const MAX_TILT_ANGLE = Math.PI / 6; // 30° 최대 기울기
const MAX_YAW_RATE = Math.PI; // rad/s 최대 회전 속도

// ── PID 게인 ─────────────────────────────────────────────────
const PITCH_GAINS: PIDGains = { kp: 8.0, ki: 0.5, kd: 3.0 };
const ROLL_GAINS: PIDGains = { kp: 8.0, ki: 0.5, kd: 3.0 };
const YAW_GAINS: PIDGains = { kp: 6.0, ki: 0.3, kd: 2.0 };
const ALT_GAINS: PIDGains = { kp: 5.0, ki: 1.0, kd: 3.5 };

// ── 모터 추력 계산 ───────────────────────────────────────────
interface MotorThrusts {
  readonly m1: number;
  readonly m2: number;
  readonly m3: number;
  readonly m4: number;
}

/**
 * 제어 출력(정규화된 throttle/yaw/pitch/roll)으로부터
 * 4개 모터 개별 추력을 계산한다.
 *
 * base = throttle × MAX_THRUST / 4  (각 모터 기본 추력)
 * 각 모터에 yaw/pitch/roll 보정을 더하고 0 이상으로 클램핑.
 */
function computeMotorThrusts(
  throttle: number,
  yaw: number,
  pitch: number,
  roll: number,
): MotorThrusts {
  const base = (throttle * MAX_THRUST) / 4;

  // M1: 전방좌 (CW)  — pitch↓, roll↓, yaw↑
  const m1 = Math.max(0, base - pitch - roll + yaw);
  // M2: 전방우 (CCW) — pitch↓, roll↑, yaw↓
  const m2 = Math.max(0, base - pitch + roll - yaw);
  // M3: 후방좌 (CCW) — pitch↑, roll↓, yaw↓
  const m3 = Math.max(0, base + pitch - roll - yaw);
  // M4: 후방우 (CW)  — pitch↑, roll↑, yaw↑
  const m4 = Math.max(0, base + pitch + roll + yaw);

  return { m1, m2, m3, m4 };
}

// ── PID 상태 모음 ────────────────────────────────────────────
interface AllPIDStates {
  pitch: PIDState;
  roll: PIDState;
  yaw: PIDState;
  altitude: PIDState;
}

// ── 쿼터니언에서 오일러 추출 헬퍼 ───────────────────────────
const _euler = new Euler();
const _quat = new Quaternion();

function quatToEuler(q: { x: number; y: number; z: number; w: number }) {
  _quat.set(q.x, q.y, q.z, q.w);
  _euler.setFromQuaternion(_quat, "YXZ");
  return { pitch: _euler.x, yaw: _euler.y, roll: _euler.z };
}

// ── 메인 훅 ──────────────────────────────────────────────────
export function useDroneControls(
  bodyRef: React.RefObject<RapierRigidBody | null>,
  input: DroneInput,
) {
  const pidRef = useRef<AllPIDStates>({
    pitch: INITIAL_PID_STATE,
    roll: INITIAL_PID_STATE,
    yaw: INITIAL_PID_STATE,
    altitude: INITIAL_PID_STATE,
  });

  const targetAltRef = useRef(5); // 초기 목표 고도

  useFrame((_, delta) => {
    const body = bodyRef.current;
    if (!body) return;

    const dt = Math.min(delta, 0.05); // 프레임 스파이크 방어

    // ── 현재 상태 읽기 ──────────────────────────────────────
    const pos = body.translation();
    const rot = body.rotation();
    const angVel = body.angvel();
    const currentEuler = quatToEuler(rot);

    // ── 목표값 계산 ─────────────────────────────────────────
    // Throttle → 목표 고도 증감
    targetAltRef.current += input.throttle * 5.0 * dt;
    targetAltRef.current = Math.max(0.5, targetAltRef.current);

    const targetPitch = input.pitch * MAX_TILT_ANGLE;
    const targetRoll = input.roll * MAX_TILT_ANGLE;
    const targetYawRate = input.yaw * MAX_YAW_RATE;

    // ── PID 스텝 ────────────────────────────────────────────
    const pids = pidRef.current;

    const pitchResult = pidStep(
      PITCH_GAINS,
      pids.pitch,
      targetPitch,
      currentEuler.pitch,
      dt,
    );
    const rollResult = pidStep(
      ROLL_GAINS,
      pids.roll,
      targetRoll,
      currentEuler.roll,
      dt,
    );
    const yawResult = pidStep(
      YAW_GAINS,
      pids.yaw,
      targetYawRate,
      angVel.y,
      dt,
    );
    const altResult = pidStep(
      ALT_GAINS,
      pids.altitude,
      targetAltRef.current,
      pos.y,
      dt,
    );

    // PID 상태 갱신
    pidRef.current = {
      pitch: pitchResult.state,
      roll: rollResult.state,
      yaw: yawResult.state,
      altitude: altResult.state,
    };

    // ── 모터 추력 계산 ──────────────────────────────────────
    // altitude PID 출력을 0~1 범위 throttle로 변환
    const normalizedThrottle = Math.max(
      0,
      Math.min(1, 0.5 + altResult.output / MAX_THRUST),
    );

    const motors = computeMotorThrusts(
      normalizedThrottle,
      yawResult.output,
      pitchResult.output,
      rollResult.output,
    );

    // ── 합산 추력 → 월드 공간 힘/토크 적용 ─────────────────
    const totalThrust = motors.m1 + motors.m2 + motors.m3 + motors.m4;

    // 추력은 드론 로컬 Up 방향으로 작용
    const up = new Vector3(0, 1, 0);
    up.applyQuaternion(_quat.set(rot.x, rot.y, rot.z, rot.w));
    up.multiplyScalar(totalThrust);

    body.resetForces(true);
    body.resetTorques(true);

    body.addForce({ x: up.x, y: up.y, z: up.z }, true);

    // 토크: pitch(X축), yaw(Y축), roll(Z축)
    const armLength = 0.25; // 모터와 중심 사이 거리(m)
    const pitchTorque = ((motors.m3 + motors.m4) - (motors.m1 + motors.m2)) * armLength;
    const rollTorque = ((motors.m2 + motors.m4) - (motors.m1 + motors.m3)) * armLength;
    const yawTorque = (motors.m1 + motors.m4) - (motors.m2 + motors.m3);

    body.addTorque(
      { x: pitchTorque, y: yawTorque * 0.1, z: rollTorque },
      true,
    );
  });
}
