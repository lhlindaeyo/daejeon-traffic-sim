# features/traffic-data

⚙️ 지도와 교통 원본 데이터입니다.

- `yuseong.json`: 행정동 경계, 대여소 386곳, 도로, 버스 9개 노선, 장식용 건물과 나무
- 좌표는 지도 칸 단위입니다 (1칸 = 40m, x 동쪽, z 남쪽).
- 행정동 경계 출처: 통계청 SGIS, vuski/admdongkor (CC BY 4.0)

실제 대여소 재고나 이용내역 API를 붙일 때는 `src/services/`에 호출 코드를 두고,
`src/mocks/demand.ts`의 예시값을 바꿔 끼우면 됩니다.
