/**
 * PID Controller
 *
 * 오차(error) = 목표값(setpoint) - 현재값(measured)을 줄이기 위해
 * P(비례) + I(적분) + D(미분) 항을 합산하여 제어 출력을 계산한다.
 *
 *   output = Kp * e + Ki * ∫e·dt + Kd * (de/dt)
 */

export interface PIDGains {
  readonly kp: number;
  readonly ki: number;
  readonly kd: number;
}

export interface PIDState {
  readonly integral: number;
  readonly prevError: number;
}

export const INITIAL_PID_STATE: PIDState = {
  integral: 0,
  prevError: 0,
};

export interface PIDResult {
  readonly output: number;
  readonly state: PIDState;
}

/**
 * 순수 함수로 구현한 PID 스텝.
 * 기존 state를 변이하지 않고 새로운 state를 반환한다.
 */
export function pidStep(
  gains: PIDGains,
  state: PIDState,
  setpoint: number,
  measured: number,
  dt: number,
  integralLimit: number = 10,
): PIDResult {
  const error = setpoint - measured;

  // 적분 항 — anti-windup 클램핑
  const rawIntegral = state.integral + error * dt;
  const integral = Math.max(-integralLimit, Math.min(integralLimit, rawIntegral));

  // 미분 항
  const derivative = dt > 0 ? (error - state.prevError) / dt : 0;

  const output = gains.kp * error + gains.ki * integral + gains.kd * derivative;

  return {
    output,
    state: { integral, prevError: error },
  };
}
