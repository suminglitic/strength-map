import { layoutMap, GUIDE_COLOR, SECTOR_COLOR, CX, CY } from "@/lib/mapLayout";
import type { Votes } from "@/lib/marks";

/**
 * 지도 그리기. 좌표는 전부 `layoutMap`이 계산하고 여기서는 그리기만 한다.
 *
 * 지도는 합의/발견/나만을 색으로 구분하지 않는다 — 별자리 위에 색이 세 갈래로 흩어지면
 * "어떤 영역이 강한가"라는 지도의 질문이 흐려진다. 강조는 최다 득표 3개뿐이고,
 * 3구분은 아래 범례가 라벨 텍스트로 전달한다.
 */
export function StrengthMap({
  votes,
  selfIds,
  n,
}: {
  votes: Votes;
  selfIds: string[];
  n: number;
}) {
  const { rings, spokes, sectors, dots, labels } = layoutMap({
    votes,
    selfIds: new Set(selfIds),
    n,
  });

  return (
    <svg
      className="map"
      viewBox="0 0 400 400"
      role="img"
      aria-label="5개 영역으로 나뉜 원형 강점 지도. 여러 친구가 함께 고른 단어일수록 중심에 가깝게 표시됩니다."
    >
      <defs>
        <radialGradient id="mapGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(253,224,71,0.15)" />
          <stop offset="100%" stopColor="rgba(2,6,23,0)" />
        </radialGradient>
      </defs>

      <circle cx={CX} cy={CY} r={200} fill="url(#mapGlow)" />

      {rings.map((r) => (
        <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke={GUIDE_COLOR} strokeWidth={1} opacity={0.35} />
      ))}

      {spokes.map((s, i) => (
        <line
          key={i}
          x1={s.x1}
          y1={s.y1}
          x2={s.x2}
          y2={s.y2}
          stroke={GUIDE_COLOR}
          strokeWidth={1}
          strokeDasharray="4 4"
          opacity={0.3}
        />
      ))}

      {sectors.map((s) => (
        <text
          key={s.text}
          x={s.x}
          y={s.y}
          fill={SECTOR_COLOR}
          fontSize={11}
          textAnchor={s.anchor}
          dominantBaseline="middle"
        >
          {s.text}
        </text>
      ))}

      <circle
        cx={CX}
        cy={CY}
        r={22}
        fill="rgba(253,224,71,.12)"
        stroke="rgba(253,224,71,.4)"
        strokeWidth={1}
      />
      <text
        x={CX}
        y={CY}
        fill="var(--discovery-gold)"
        fontSize={14}
        fontWeight={700}
        textAnchor="middle"
        dominantBaseline="central"
      >
        나
      </text>

      {dots.map((d) => (
        <circle key={d.id} cx={d.x} cy={d.y} r={d.r} fill={d.fill} opacity={d.opacity} />
      ))}

      {labels.map((l) => (
        <text
          key={l.id}
          className={l.glow ? "glow" : undefined}
          x={l.x}
          y={l.y}
          fill={l.fill}
          fontSize={l.size}
          fontWeight={l.weight}
          opacity={l.opacity}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {l.text}
        </text>
      ))}
    </svg>
  );
}
