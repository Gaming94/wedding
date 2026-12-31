# 카오르 · 병철의 청첩장

GitHub Pages용 정적 모바일 청첩장입니다. 별도의 설치나 빌드가 필요하지 않습니다.

## 정보 수정

| 바꿀 내용 | 수정 위치 |
| --- | --- |
| 두 사람 이름, 예식 정보, 초대 문구 | `wedding.js` |
| 대표 사진 | `assets/`에 사진을 추가하고 `cover.src`와 `cover.alt` 수정 |
| 첫 만남, 대화, 파티 초대장 | `firstMeet`, `firstChat`, `photos` |
| 게임별 사진첩 | `albums`의 게임별 `files`에 `assets/` 안의 파일명 입력 |
| 낙서, 추억 영상 | `keepsake`, `video` |
| 참석 여부 제출 | `rsvpUrl`에 응답을 받는 HTTPS 양식 주소 입력 |
| 공유 카드 제목, 설명, 이미지 | `index.html`의 `og:title`, `og:description`, `og:image` 수정 |

예식은 날짜만 넣을 수도 있습니다. 예식 시각이 정해졌다면 `ceremony.start`에 `YYYY-MM-DDTHH:mm:ss+09:00` 형식으로 넣으면 한국 시간으로 표시되고 캘린더 저장 버튼이 생깁니다. 종료 시각을 비워 두면 캘린더에 1시간 일정으로 저장됩니다. 실제 주소를 넣으면 주소 복사와 네이버 지도 검색이 활성화됩니다. 별도로 공유받은 지도 링크가 있으면 `mapUrl`에 입력하면 됩니다.

## GitHub Pages

저장소에서 **Settings → Pages → Build and deployment**를 열고 **Deploy from a branch**를 선택합니다. 브랜치를 `main`, 폴더를 `/ (root)`로 설정한 뒤 저장합니다.
