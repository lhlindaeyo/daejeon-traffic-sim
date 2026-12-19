// 🎨 지도 위 검은 안내 말풍선
interface Props {
  /** 싣는 중인 대여소 이름. 없으면 첫 안내 */
  loadingFrom: string | null;
  onCancel: () => void;
}

export function MapHint({ loadingFrom, onCancel }: Props) {
  return (
    <div className="map-hint" role="status">
      {loadingFrom ? (
        <>
          <span>{loadingFrom}에서 싣기. 채울 대여소를 누르세요</span>
          <button onClick={onCancel}>취소</button>
        </>
      ) : (
        <span>자전거가 남는 파란 대여소를 누르세요</span>
      )}
    </div>
  );
}
