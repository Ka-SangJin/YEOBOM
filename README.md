# 여봄 (YEOBOM)

> 가격은 살펴보고, 여행은 안심하고.

외국인 관광객이 메뉴판과 영수증을 촬영하여
가격 차이를 확인하고 대응할 수 있도록 돕는 AI 기반 웹 서비스입니다.

## 개발 배경

외국인 관광객은 언어 장벽과 현지 물가에 대한 정보 부족으로
상품이나 음식의 가격이 적절한지 판단하기 어렵습니다.

여봄은 메뉴판과 영수증을 AI로 분석하고,
공공데이터를 활용한 참고 가격을 제공하여
관광객의 합리적인 소비를 돕기 위해 개발했습니다.

## 주요 기능

- 메뉴판 및 영수증 이미지 분석
- 모바일 카메라 촬영 및 다중 이미지 업로드
- AI 기반 동일 품목 매칭
- 메뉴판과 영수증의 가격 차이 분석
- 중량 단위 환산 및 추가 요금 분류
- 공공데이터 기반 지역별 가격 비교
- AI 가격 차이 대응 안내
- 직원에게 전달할 한국어 문장 생성 및 TTS
- 한국어, 영어, 일본어, 중국어 지원
- 분석 결과 이미지 저장
- 데모 체험

## 기술 스택

| 구분        | 기술                         |
| ----------- | ---------------------------- |
| Frontend    | React, TypeScript, Vite      |
| Backend     | Node.js, Express             |
| Database    | Supabase, PostgreSQL         |
| Vision AI   | Google Gemini API            |
| Embedding   | Multilingual E5 Small        |
| AI Runtime  | Hugging Face Transformers.js |
| Translation | Gemini API, i18next          |
| TTS         | Web Speech API               |

## AI 분석 방식

이미지 인식에만 의존하지 않고,
AI 임베딩과 규칙 기반 분석을 결합한
하이브리드 품목 매칭 방식을 사용합니다.

1. Gemini를 활용한 메뉴명, 수량, 가격 추출
2. 메뉴명 정규화 및 별칭 매칭
3. Multilingual E5를 활용한 의미 유사도 분석
4. 음식 종류, 재료, 판매 단위 검증
5. 동일 품목의 가격 비교
6. AI 기반 가격 차이 대응 안내

신뢰도가 낮거나 판매 단위가 다른 품목은
무조건 같은 품목으로 판단하지 않고 별도로 분류합니다.

## 활용 데이터

| 데이터                 | 출처                      |
| ---------------------- | ------------------------- |
| 지역별 외식비 평균     | 한국소비자원 참가격       |
| 착한가격업소 등록 가격 | 행정안전부 공공데이터포털 |

- 16개 지역, 8개 공식 외식비 조사 품목
- 착한가격업소 원본 가격 데이터 19,608건
- 5,522개 고유 메뉴명 임베딩 인덱스 구축
- 384차원 메뉴 임베딩 벡터 사용

참고 가격은 실제 적정가격이나 부당 청구 여부를
확정하는 기준으로 사용하지 않습니다.

## 시스템 구조

```mermaid
flowchart TD
    A[사용자] --> B[React Web]
    B --> C[Express API]
    C --> D[Gemini AI]
    C --> E[Multilingual E5]
    C --> F[Supabase PostgreSQL]
    D --> G[이미지 분석 및 대응 안내]
    E --> H[품목 매칭]
    F --> I[지역별 참고 가격]
    G --> B
    H --> B
    I --> B
```

## 실행 방법

### Frontend

```bash
npm ci
npm run dev
```

### Backend

```bash
cd server
npm ci
node index.mjs
```

### 환경 변수

`server/.env.example`을 참고하여
`server/.env` 파일을 생성합니다.

```env
GEMINI_API_KEY=
GEMINI_MODEL=
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
PORT=3001
```

지역별 가격 비교 기능을 사용하려면
Supabase에 관련 가격 데이터가 구축되어 있어야 합니다.

최초 실행 시 임베딩 모델 다운로드가 필요할 수 있습니다.

## 테스트

```bash
cd server
node --test menu-matching-rules.test.mjs
node evaluate-menu-matching.mjs
```

품목명 오탈자, 별칭, 판매 단위 차이,
서로 다른 음식 및 추가 요금에 대한 매칭을 검증합니다.

평가용 예제의 결과는 실제 관광 환경에서의
전체 분석 정확도를 의미하지 않습니다.

## 프로젝트 한계

- 촬영 상태에 따라 이미지 인식 오류가 발생할 수 있습니다.
- 공공데이터가 제공되지 않는 품목은 지역 가격 비교가 제한됩니다.
- 가격 차이만으로 바가지요금 여부를 확정하지 않습니다.
- 이미지 분석을 위해 Gemini API를 사용합니다.

## 개발자

- GitHub: [Ka-SangJin](https://github.com/Ka-SangJin)


## License

Copyright (c) 2026 Ka Sang Jin.
All rights reserved.

Unauthorized copying, modification, redistribution,
or commercial use is prohibited without prior written permission.

See [LICENSE](./LICENSE) for details.
Third-party components retain their respective licenses.
## Third-Party Licenses

Third-party software remains subject to its respective licenses.

- [Frontend software notices](./THIRD_PARTY_FRONTEND.txt)
- [Backend software notices](./server/THIRD_PARTY_BACKEND.txt)
- [Multilingual E5 Small](https://huggingface.co/intfloat/multilingual-e5-small)
- [Xenova Multilingual E5 Small](https://huggingface.co/Xenova/multilingual-e5-small)
- [Gemini API Terms](https://ai.google.dev/gemini-api/terms)
- [Korea Consumer Agency - Price Information](https://www.price.go.kr/)
- [Good Price Stores - Public Data Portal](https://www.data.go.kr/data/3045247/fileData.do)

The proprietary license of YEOBOM does not override
the licenses or usage terms of third-party components.

