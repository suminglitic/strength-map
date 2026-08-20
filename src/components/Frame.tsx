/** 앱 셸 — 별 배경과 앰비언트 광원은 장식 전용 레이어(.deco)로 분리돼 있다.
 *  프로토타입에서 이걸 본문과 같은 레이어에 두었다가 결과 화면 아래가 통째로 잘렸다. */
export function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="frame">
      <div className="deco" aria-hidden="true">
        <div className="stars" />
        <div className="ambient a" />
        <div className="ambient b" />
      </div>
      {children}
    </div>
  );
}
