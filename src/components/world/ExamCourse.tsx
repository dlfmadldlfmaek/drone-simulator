"use client";

import { useMemo } from "react";
import { RigidBody } from "@react-three/rapier";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import {
  EXAM_FIELD,
  LANDING_PAD,
  HOVER_POINT,
  POLES,
  CONES,
  FLIGHT_PATH,
} from "@/constants/course";

// ── 이착륙장 ────────────────────────────────────────────────
function LandingPad() {
  const r = LANDING_PAD.diameter / 2;
  const [x, , z] = LANDING_PAD.position;

  return (
    <group position={[x, 0.01, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[r - 0.1, r, 32]} />
        <meshBasicMaterial color={LANDING_PAD.borderColor} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r - 0.1, 32]} />
        <meshBasicMaterial color={LANDING_PAD.color} />
      </mesh>
      {/* H 마킹 — 3개 박스로 표현 */}
      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <mesh position={[-0.25, 0, 0]}>
          <planeGeometry args={[0.08, 0.6]} />
          <meshBasicMaterial color={LANDING_PAD.borderColor} />
        </mesh>
        <mesh position={[0.25, 0, 0]}>
          <planeGeometry args={[0.08, 0.6]} />
          <meshBasicMaterial color={LANDING_PAD.borderColor} />
        </mesh>
        <mesh>
          <planeGeometry args={[0.42, 0.08]} />
          <meshBasicMaterial color={LANDING_PAD.borderColor} />
        </mesh>
      </group>
    </group>
  );
}

// ── 호버링 지점 마커 ────────────────────────────────────────
function HoverMarker() {
  const [x, , z] = HOVER_POINT.position;

  return (
    <group position={[x, 0.01, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.4, 0.5, 16]} />
        <meshBasicMaterial color={HOVER_POINT.color} />
      </mesh>
    </group>
  );
}

// ── 폴대 ────────────────────────────────────────────────────
function PoleObstacle({ position, height, radius, color }: typeof POLES[number]) {
  const [x, , z] = position;

  return (
    <RigidBody type="fixed" colliders="cuboid" position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[radius * 2, height, radius * 2]} />
        <meshBasicMaterial color="#888888" />
      </mesh>
      <mesh position={[0, height + 0.06, 0]}>
        <boxGeometry args={[0.15, 0.15, 0.15]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </RigidBody>
  );
}

// ── 콘 ──────────────────────────────────────────────────────
function ConeMark({ position, height, color }: typeof CONES[number]) {
  const [x, , z] = position;

  return (
    <mesh position={[x, height / 2, z]}>
      <coneGeometry args={[0.12, height, 4]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

// ── 바닥 ────────────────────────────────────────────────────
function FieldGround() {
  const hw = EXAM_FIELD.width / 2;
  const hd = EXAM_FIELD.depth / 2;

  return (
    <RigidBody type="fixed" colliders="cuboid">
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[EXAM_FIELD.width, EXAM_FIELD.depth]} />
        <meshBasicMaterial color="#4a7c59" />
      </mesh>
      <Line
        points={[
          [-hw, 0.02, -hd],
          [hw, 0.02, -hd],
          [hw, 0.02, hd],
          [-hw, 0.02, hd],
          [-hw, 0.02, -hd],
        ]}
        color="white"
        lineWidth={1}
      />
    </RigidBody>
  );
}

// ── 비행 경로 ───────────────────────────────────────────────
function FlightPathLine() {
  const points = useMemo(
    () => FLIGHT_PATH.map((wp) => new THREE.Vector3(...wp.position)),
    [],
  );

  return (
    <Line
      points={points}
      color="#00e5ff"
      lineWidth={1}
      dashed
      dashSize={0.4}
      dashScale={1}
      gapSize={0.2}
    />
  );
}

// ── 메인 ────────────────────────────────────────────────────
export default function ExamCourse() {
  return (
    <group>
      <FieldGround />
      <LandingPad />
      <HoverMarker />

      {POLES.map((pole) => (
        <PoleObstacle key={pole.label} {...pole} />
      ))}

      {CONES.map((cone) => (
        <ConeMark key={cone.label} {...cone} />
      ))}

      <FlightPathLine />
    </group>
  );
}
