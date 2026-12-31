// 진숲 어린이 마을 — 내 집 꾸미기 물건 (방, 마당, 밭)과 집 넓히기(거실, 주방, 방 2, 방 3, 화장실)
// 상점, 내 집 화면, 체험판, 서버 SQL이 모두 이 목록을 쓴다. 값을 바꾸면 sql도 함께 바꾼다.
// w, d: 차지하는 칸 수 (가로, 세로). floor: 바닥에 까는 것(다른 가구를 위에 놓을 수 있다).
// zone: 'room'은 집 안 어느 방에나(내 방, 거실, 주방, 방 2, 방 3, 화장실), 'kitchen'은 주방에만, 'bath'는 화장실에만, 'yard'는 마당, 'garden'은 밭.
// grp: 상점과 꾸미기 판에서 묶어 보이는 칸 (bed 방, living 거실, kitchen 주방, bath 화장실). v2: 집 넓히기와 함께 생긴 물건, bath: 화장실과 함께 생긴 물건
// 씨앗(s_)은 밭 한 칸에 하나씩 심고, 다 자란 채소를 거두면 없어진다. 꽃은 다 자라면 피고, 꽃을 따도 밭에 남아 다시 핀다.

export const HOME_ITEMS = {
  // 방
  h_bed: { zone: 'room', grp: 'bed', name: '침대', desc: '포근한 이불이 덮인 침대예요.', price: 8, w: 2, d: 3 },
  h_desk: { zone: 'room', grp: 'bed', name: '책상', desc: '공책을 펴고 말씀을 따라 쓰기 좋은 책상이에요.', price: 5, w: 2, d: 1 },
  h_chair: { zone: 'room', grp: 'bed', name: '의자', desc: '책상이나 탁자 옆에 두는 나무 의자예요.', price: 2, w: 1, d: 1 },
  h_sofa: { zone: 'room', grp: 'living', name: '소파', desc: '친구와 나란히 앉을 수 있는 폭신한 소파예요.', price: 7, w: 2, d: 1 },
  h_shelf: { zone: 'room', grp: 'bed', name: '책장', desc: '좋아하는 책을 가득 꽂아 둔 책장이에요. 누르면 하나님 나라 이야기를 다시 꺼내 읽어요.', price: 6, w: 2, d: 1 },
  h_table: { zone: 'room', grp: 'living', name: '동그란 탁자', desc: '찻잔을 올려 둔 작은 탁자예요.', price: 3, w: 1, d: 1 },
  h_rug: { zone: 'room', grp: 'bed', name: '동그란 러그', desc: '바닥에 까는 알록달록한 깔개예요. 위에 가구를 놓을 수 있어요.', price: 4, w: 2, d: 2, floor: true },
  h_lamp: { zone: 'room', grp: 'bed', name: '스탠드', desc: '밤이 되면 따뜻하게 빛나요.', price: 3, w: 1, d: 1, glow: true },
  h_pot: { zone: 'room', grp: 'living', name: '화분', desc: '잎이 넓은 초록 식물이에요.', price: 2, w: 1, d: 1 },
  h_toys: { zone: 'room', grp: 'bed', name: '장난감 상자', desc: '곰 인형과 공이 들어 있어요.', price: 3, w: 1, d: 1 },
  h_piano: { zone: 'room', grp: 'living', name: '작은 피아노', desc: '의자에 앉아 건반을 누르면 진짜로 연주할 수 있어요. 찬송가 따라 치기도 있어요.', price: 9, w: 2, d: 1 },
  h_bunk: { zone: 'room', grp: 'bed', name: '2층 침대', desc: '사다리가 달린 2층 침대예요. 아래 칸에도, 사다리를 타고 위 칸에도 누울 수 있어요.', price: 10, w: 2, d: 3, v2: true },
  h_drawer: { zone: 'room', grp: 'bed', name: '서랍장', desc: '옷과 물건을 넣어 두는 세 칸 서랍장이에요.', price: 5, w: 2, d: 1, v2: true },
  h_dresser: { zone: 'room', grp: 'bed', name: '화장대', desc: '동그란 거울이 달린 화장대와 작은 의자예요.', price: 6, w: 2, d: 1, v2: true },
  h_globe: { zone: 'room', grp: 'bed', name: '지구본', desc: '빙글빙글 천천히 도는 지구본이에요.', price: 3, w: 1, d: 1, v2: true },
  // 거실
  h_bigsofa: { zone: 'room', grp: 'living', name: '큰 소파', desc: '셋이 나란히 앉을 수 있는 커다란 소파예요.', price: 9, w: 3, d: 1, v2: true },
  h_coffee: { zone: 'room', grp: 'living', name: '거실 탁자', desc: '소파 앞에 두는 낮은 탁자예요. 과일 접시와 책이 놓여 있어요.', price: 4, w: 2, d: 1, v2: true },
  h_tv: { zone: 'room', grp: 'living', name: '텔레비전', desc: '낮은 장 위에 놓인 텔레비전이에요. 누르면 켜지고 꺼져요.', price: 7, w: 2, d: 1, v2: true },
  h_fishtank: { zone: 'room', grp: 'living', name: '어항', desc: '작은 물고기 세 마리가 헤엄치고 물방울이 보글보글 올라와요.', price: 8, w: 2, d: 1, v2: true },
  h_clock: { zone: 'room', grp: 'living', name: '괘종시계', desc: '시계추가 똑딱똑딱 흔들리고, 바늘이 이 기기의 지금 시각을 가리켜요.', price: 6, w: 1, d: 1, v2: true },
  h_rocking: { zone: 'room', grp: 'living', name: '흔들의자', desc: '쿠션을 얹은 나무 흔들의자예요. 앉아서 쉴 수 있어요.', price: 5, w: 1, d: 1, v2: true },
  h_beanbag: { zone: 'room', grp: 'living', name: '빈백', desc: '푹 파묻혀 앉는 말랑말랑한 의자예요.', price: 4, w: 1, d: 1, v2: true },
  h_bigrug: { zone: 'room', grp: 'living', name: '네모 러그', desc: '거실에 까는 커다란 네모 깔개예요. 위에 가구를 놓을 수 있어요.', price: 5, w: 3, d: 2, floor: true, v2: true },
  h_tallplant: { zone: 'room', grp: 'living', name: '큰 화분', desc: '잎이 넓적한 키 큰 초록 식물이에요.', price: 3, w: 1, d: 1, v2: true },
  h_fireplace: { zone: 'room', grp: 'living', name: '벽난로', desc: '빨간 벽돌 벽난로예요. 장작불이 일렁일렁 타올라요.', price: 9, w: 2, d: 1, v2: true },
  // 주방 (식탁은 어느 방에나, 나머지는 주방에만)
  h_dtable: { zone: 'room', grp: 'kitchen', name: '식탁', desc: '의자 네 개가 딸린 식탁이에요. 넷이 둘러앉을 수 있어요.', price: 8, w: 2, d: 3, v2: true },
  h_fridge: { zone: 'kitchen', grp: 'kitchen', name: '냉장고', desc: '누르면 문이 열려서 안에 든 음식이 보여요.', price: 7, w: 1, d: 1, v2: true },
  h_sink: { zone: 'kitchen', grp: 'kitchen', name: '싱크대', desc: '누르면 수도꼭지에서 물이 나와요.', price: 6, w: 2, d: 1, v2: true },
  h_cupboard: { zone: 'kitchen', grp: 'kitchen', name: '그릇장', desc: '접시와 컵을 가지런히 넣어 둔 그릇장이에요.', price: 6, w: 2, d: 1, v2: true },
  h_oven: { zone: 'kitchen', grp: 'kitchen', name: '오븐', desc: '유리창으로 안이 보이는 오븐이에요. 밤이 되면 안에 불이 켜져요.', price: 5, w: 1, d: 1, glow: true, v2: true },
  // 화장실 (화장실에만. 매트는 어느 방에나). bath: 화장실과 함께 생긴 물건
  h_toilet: { zone: 'bath', grp: 'bath', name: '변기', desc: '누르면 쏴아 하고 물이 내려가요. 앉을 수도 있어요.', price: 5, w: 1, d: 1, bath: true },
  h_washbasin: { zone: 'bath', grp: 'bath', name: '세면대', desc: '거울이 달린 세면대예요. 누르면 물이 나와요.', price: 5, w: 1, d: 1, bath: true },
  h_bathtub: { zone: 'bath', grp: 'bath', name: '욕조', desc: '거품이 보글보글한 욕조예요. 고무 오리가 둥둥 떠 있고, 들어가 앉을 수 있어요.', price: 9, w: 2, d: 3, bath: true },
  h_shower: { zone: 'bath', grp: 'bath', name: '샤워기', desc: '누르면 샤워기에서 물줄기가 쏟아져요.', price: 7, w: 1, d: 1, bath: true },
  h_laundry: { zone: 'bath', grp: 'bath', name: '세탁기', desc: '누르면 동그란 창 안에서 빨래가 빙글빙글 돌아요.', price: 6, w: 1, d: 1, bath: true },
  h_towel: { zone: 'bath', grp: 'bath', name: '수건걸이', desc: '보송보송한 수건 두 장이 걸려 있어요.', price: 2, w: 1, d: 1, bath: true },
  h_bathmat: { zone: 'room', grp: 'bath', name: '발 매트', desc: '폭신한 물방울 무늬 매트예요. 위에 다른 물건을 놓을 수 있어요.', price: 2, w: 2, d: 1, floor: true, bath: true },
  // 애완동물 집: 데리고 다니지 않는(집에서 쉬는) 동물이 맞는 집에 와서 쉰다. pet: 쉴 수 있는 동물 종류, rest: 쉬는 자리 [x, y, z, 자세] (물건 기준, 앞이 +z)
  // 자세 lie(엎드려 잠), sit(앉아 쉼), perch(횃대에 앉음). pethouse: 서버에 애완동물 집이 있을 때만 보인다
  h_cattower: { zone: 'room', grp: 'pet', name: '캣타워', desc: '층층이 올라가는 고양이 놀이탑이에요. 데리고 다니지 않는 고양이가 꼭대기에서 쉬어요.', price: 8, w: 1, d: 1, pet: ['cat'], rest: [0, 1.27, 0, 'lie'], pethouse: true },
  h_birdcage: { zone: 'room', grp: 'pet', name: '새장', desc: '그네가 달린 동그란 새장이에요. 데리고 다니지 않는 앵무새가 횃대에 앉아 쉬어요.', price: 6, w: 1, d: 1, pet: ['parrot'], rest: [0, 1.04, 0, 'perch'], pethouse: true },
  h_petbed: { zone: 'room', grp: 'pet', name: '동물 쿠션', desc: '폭신한 동그란 쿠션이에요. 데리고 다니지 않는 강아지, 고양이, 토끼, 병아리, 사자, 호랑이, 곰, 티라노, 기린 누구나 와서 쉬어요.', price: 4, w: 1, d: 1, pet: ['dog', 'cat', 'rabbit', 'chick', 'lion', 'tiger', 'bear', 'trex', 'giraffe'], rest: [0, 0.1, 0, 'lie'], pethouse: true },
  // 마당
  y_bench: { zone: 'yard', name: '벤치', desc: '마당에서 쉬어 가는 나무 벤치예요.', price: 5, w: 2, d: 1 },
  y_lamp: { zone: 'yard', name: '정원등', desc: '밤이 되면 마당을 환하게 밝혀요.', price: 3, w: 1, d: 1, glow: true },
  y_swing: { zone: 'yard', name: '그네', desc: "앉아서 '힘껏 구르기'를 누를수록 높이 올라가는 그네예요.", price: 8, w: 3, d: 2 },
  y_fountain: { zone: 'yard', name: '분수', desc: '맑은 물이 퐁퐁 솟는 작은 분수예요.', price: 9, w: 2, d: 2 },
  y_birdhouse: { zone: 'yard', name: '새집', desc: '작은 새가 쉬어 가는 나무 새집이에요.', price: 3, w: 1, d: 1 },
  y_picnic: { zone: 'yard', name: '피크닉 탁자', desc: '가족과 친구가 둘러앉는 나무 탁자예요.', price: 7, w: 2, d: 2 },
  y_tree: { zone: 'yard', name: '작은 나무', desc: '마당에 심는 동그란 나무예요.', price: 6, w: 1, d: 1 },
  y_slide: { zone: 'yard', name: '미끄럼틀', desc: '누르면 사다리를 올라가서 쭉 미끄러져 내려와요.', price: 8, w: 1, d: 3 },
  y_mailbox: { zone: 'yard', name: '우체통', desc: '빨간 우체통이에요.', price: 2, w: 1, d: 1 },
  // 상자 텃밭 (2026-12-15): 마당에 놓는 밭. 놓은 여섯 칸에 씨앗을 심는다 (bed). 상점에서는 '밭' 칸에서 판다 (shop). 한 아이가 BED_MAX개까지
  y_gbed: { zone: 'yard', bed: true, shop: 'garden', name: '상자 텃밭', desc: '마당에 놓는 나무 상자 밭이에요. 여섯 칸에 씨앗을 심어 우리 밭처럼 가꿔요.', price: 10, w: 3, d: 2 },
  y_doghouse: { zone: 'yard', name: '강아지 집', desc: '빨간 지붕 나무 강아지 집이에요. 데리고 다니지 않는 강아지가 집 앞에서 낮잠을 자요.', price: 8, w: 2, d: 2, pet: ['dog'], rest: [0, 0, 0.55, 'lie'], pethouse: true },
  y_hutch: { zone: 'yard', name: '토끼장', desc: '지붕 있는 나무 토끼장이에요. 데리고 다니지 않는 토끼가 당근 옆에서 쉬어요.', price: 6, w: 2, d: 1, pet: ['rabbit'], rest: [-0.25, 0.42, 0.02, 'sit'], pethouse: true },
  y_nest: { zone: 'yard', name: '병아리 둥지', desc: '보송보송한 지푸라기 둥지예요. 데리고 다니지 않는 병아리가 쏙 들어가 쉬어요.', price: 4, w: 1, d: 1, pet: ['chick'], rest: [0, 0.1, 0, 'sit'], pethouse: true },
  // 성탄 꾸미기 (xmas: 상점 '🎄 성탄' 칸에서 크리스마스 기간에만 판다. 산 것은 언제나 놓을 수 있다. 모양은 js/xmas.js의 homeDeco)
  h_xtree: { zone: 'room', grp: 'xmas', xmas: true, name: '크리스마스 트리', desc: '방울과 반짝이는 전구, 꼭대기 별을 단 작은 트리예요.', price: 3, w: 1, d: 1 },
  h_xgifts: { zone: 'room', grp: 'xmas', xmas: true, name: '선물 상자', desc: '리본을 맨 선물 상자 세 개예요. 트리 옆에 두면 잘 어울려요.', price: 1, w: 1, d: 1 },
  h_xadvent: { zone: 'room', grp: 'xmas', xmas: true, name: '대림절 초', desc: '작은 탁자 위 화환에 초 넷과 가운데 흰 초를 꽂았어요. 대림절 주일마다 초가 하나씩 더 켜지고(셋째 주일은 분홍 초), 성탄 전날부터 12월 31일까지는 가운데 흰 초까지 모두 켜져요.', price: 2, w: 1, d: 1 },
  h_xcrib: { zone: 'room', grp: 'xmas', xmas: true, name: '성탄 구유', desc: '구유에 누운 아기 예수님과 마리아, 요셉, 목자, 양이 있는 작은 마구간 모형이에요.', price: 3, w: 2, d: 2 },
  h_xwreath: { zone: 'room', grp: 'xmas', xmas: true, name: '화환 받침', desc: '빨간 매듭과 따뜻한 전구를 단 화환을 나무 받침에 걸었어요.', price: 1, w: 1, d: 1 },
  y_xsnowman: { zone: 'yard', xmas: true, name: '눈사람', desc: '목도리를 두르고 털모자를 쓴 눈사람이에요. 녹지 않아요.', price: 2, w: 1, d: 1 },
  y_xtree: { zone: 'yard', xmas: true, name: '마당 트리', desc: '마당에 세우는 커다란 크리스마스 트리예요. 나무 밑에 선물 상자가 있어요.', price: 3, w: 2, d: 2 },
  y_xarch: { zone: 'yard', xmas: true, name: '전구 아치', desc: '사탕 줄무늬 기둥에 알록달록 전구가 반짝이는 초록 아치예요.', price: 2, w: 2, d: 1 },
  y_xsanta: { zone: 'yard', xmas: true, noSet: true, name: '산타 할아버지', desc: '빨간 옷에 하얀 수염, 등에 선물 자루를 멘 산타 할아버지 인형이에요. 한 손을 흔들어요.', price: 2, w: 1, d: 1 },
  // 밭 (씨앗과 모종)
  s_carrot: { zone: 'garden', name: '당근 씨앗', grown: '당근', kind: 'veg', desc: '심고 이틀이 지나면 당근 3개를 거둬요.', price: 1, w: 1, d: 1 },
  s_tomato: { zone: 'garden', name: '토마토 씨앗', grown: '토마토', kind: 'veg', desc: '사흘이 지나면 토마토가 열려요. 따고 나면 하루 반 뒤에 또 열려서 세 번 거둬요.', price: 1, w: 1, d: 1 },
  s_cabbage: { zone: 'garden', name: '배추 씨앗', grown: '배추', kind: 'veg', desc: '나흘이 지나면 커다란 배추 2포기를 거둬요.', price: 1, w: 1, d: 1 },
  s_strawberry: { zone: 'garden', name: '딸기 모종', grown: '딸기', kind: 'veg', desc: '닷새가 지나면 딸기가 열려요. 따고 나면 이틀 뒤에 또 열려서 세 번 거둬요.', price: 2, w: 1, d: 1 },
  s_potato: { zone: 'garden', name: '씨감자', grown: '감자', kind: 'veg', desc: '씨감자를 심고 사흘이 지나면 땅속에서 감자 4개를 캐요.', price: 1, w: 1, d: 1 },
  s_corn: { zone: 'garden', name: '옥수수 씨앗', grown: '옥수수', kind: 'veg', desc: '나흘이 지나면 키 큰 옥수숫대에서 옥수수 2개를 따요.', price: 1, w: 1, d: 1 },
  s_pumpkin: { zone: 'garden', name: '호박 씨앗', grown: '호박', kind: 'veg', desc: '닷새가 지나면 덩굴에 호박 2개가 열려요. 따고 나면 이틀 뒤에 한 번 더 열려요.', price: 1, w: 1, d: 1 },
  s_watermelon: { zone: 'garden', name: '수박 모종', grown: '수박', kind: 'veg', desc: '엿새가 지나면 커다란 수박 3통을 거둬요.', price: 2, w: 1, d: 1 },
  s_sunflower: { zone: 'garden', name: '해바라기 씨앗', grown: '해바라기', kind: 'flower', desc: '사흘이 지나면 키 큰 해바라기가 피어요. 꽃을 따면 이틀 뒤에 또 피어요.', price: 1, w: 1, d: 1 },
  s_tulip: { zone: 'garden', name: '튤립 알뿌리', grown: '튤립', kind: 'flower', desc: '이틀이 지나면 예쁜 튤립이 피어요. 꽃을 따면 이틀 뒤에 또 피어요.', price: 2, w: 1, d: 1 },
  s_rose: { zone: 'garden', name: '장미 모종', grown: '장미', kind: 'flower', desc: '나흘이 지나면 빨간 장미가 피어요. 꽃을 따면 이틀 뒤에 또 피어요.', price: 2, w: 1, d: 1 },
  s_mum: { zone: 'garden', name: '국화 모종', grown: '국화', kind: 'flower', desc: '사흘이 지나면 노란 국화가 소복하게 피어요. 꽃을 따면 이틀 뒤에 또 피어요.', price: 1, w: 1, d: 1 },
  s_cosmos: { zone: 'garden', name: '코스모스 씨앗', grown: '코스모스', kind: 'flower', desc: '이틀이 지나면 하늘하늘 코스모스가 피어요. 꽃을 따면 하루 반 뒤에 또 피어요.', price: 1, w: 1, d: 1 },
  s_hydrangea: { zone: 'garden', name: '수국 모종', grown: '수국', kind: 'flower', desc: '닷새가 지나면 동글동글 큰 수국 꽃송이가 피어요. 꽃을 따면 사흘 뒤에 또 피어요.', price: 2, w: 1, d: 1 },
  s_lavender: { zone: 'garden', name: '라벤더 모종', grown: '라벤더', kind: 'flower', desc: '사흘이 지나면 보랏빛 라벤더가 피어요. 꽃을 따면 이틀 뒤에 또 피어요.', price: 1, w: 1, d: 1 },
  s_lily: { zone: 'garden', name: '백합 알뿌리', grown: '백합', kind: 'flower', desc: '나흘이 지나면 하얀 백합이 피어요. 꽃을 따면 사흘 뒤에 또 피어요.', price: 2, w: 1, d: 1 },
  s_daisy: { zone: 'garden', name: '데이지 씨앗', grown: '데이지', kind: 'flower', desc: '하루 반이 지나면 작은 데이지가 피어요. 꽃을 따면 하루 반 뒤에 또 피어요.', price: 1, w: 1, d: 1 },
  s_carnation: { zone: 'garden', name: '카네이션 모종', grown: '카네이션', kind: 'flower', desc: '사흘이 지나면 카네이션이 피어요. 꽃을 따면 이틀 뒤에 또 피어요.', price: 1, w: 1, d: 1 },
  // 진숲 장터의 친구 가게(꽃집, 소품 가게)에서 산 것 (2026-12-25). 열매 상점에서는 팔지 않는다(market: true, 값 없음). id는 h_ 뒤에 장터 물건 이름(js/store-data.js GOODS)
  h_f_rose: { zone: 'room', grp: 'living', name: '장미 꽃병', desc: '친구네 꽃집에서 산 장미 한 다발을 꽃병에 꽂았어요.', price: 0, w: 1, d: 1, market: true },
  h_f_sun: { zone: 'room', grp: 'living', name: '해바라기 화분', desc: '친구네 꽃집에서 산 해바라기예요.', price: 0, w: 1, d: 1, market: true },
  h_f_tulip: { zone: 'room', grp: 'living', name: '튤립 꽃병', desc: '친구네 꽃집에서 산 튤립 꽃다발을 꽃병에 꽂았어요.', price: 0, w: 1, d: 1, market: true },
  h_f_cosmos: { zone: 'room', grp: 'living', name: '코스모스 바구니', desc: '친구네 꽃집에서 산 코스모스 바구니예요.', price: 0, w: 1, d: 1, market: true },
  h_c_lav: { zone: 'room', grp: 'living', name: '라벤더 향주머니', desc: '친구네 소품 가게에서 산 향주머니예요. 라벤더 향이 솔솔 나요.', price: 0, w: 1, d: 1, market: true },
  h_c_card: { zone: 'room', grp: 'living', name: '말린 꽃 카드', desc: '친구네 소품 가게에서 산 카드예요. 말린 꽃을 붙였어요.', price: 0, w: 1, d: 1, market: true },
  h_c_basket: { zone: 'room', grp: 'living', name: '밀짚 바구니', desc: '친구네 소품 가게에서 산 바구니예요. 밀짚을 엮어 만들었어요.', price: 0, w: 1, d: 1, market: true },
  h_c_wreath: { zone: 'room', grp: 'living', name: '수국 리스', desc: '친구네 소품 가게에서 산 수국 리스예요.', price: 0, w: 1, d: 1, market: true },
  // 직업 작품 (2026-12-25): 자격증을 딴 아이가 작업실에서 일주일에 하나 만든다. 사고팔지 않는다. craft: 직업, lv: 0 견습생, 1 숙련공, 2 장인 (서버 kids__craft_items와 같다)
  h_j_horse: { zone: 'room', grp: 'living', name: '흔들목마', desc: '나무를 깎고 다듬어 만든 흔들목마예요.', price: 0, w: 1, d: 1, market: true, craft: 'wood', lv: 0 },
  h_j_train: { zone: 'room', grp: 'living', name: '나무 기차', desc: '나무토막과 통나무를 실은 기차예요. 짐칸이 두 개예요.', price: 0, w: 2, d: 1, market: true, craft: 'wood', lv: 1 },
  h_j_harp: { zone: 'room', grp: 'living', name: '다윗의 수금', desc: '다윗이 타던 수금을 떠올리며 만든 악기예요. 줄이 일곱이에요.', price: 0, w: 1, d: 1, market: true, craft: 'wood', lv: 2 },
  h_j_star: { zone: 'room', grp: 'living', name: '별빛 전등', desc: '별 모양 전등이에요. 누르면 켜고 끌 수 있어요.', price: 0, w: 1, d: 1, market: true, craft: 'power', lv: 0, glow: true },
  y_j_string: { zone: 'yard', name: '반짝이 줄 전구', desc: '마당 기둥 사이에 전구 열일곱 개를 걸었어요. 누르면 켜고 끌 수 있어요.', price: 0, w: 2, d: 1, market: true, craft: 'power', lv: 1, glow: true },
  h_j_menorah: { zone: 'room', grp: 'living', name: '일곱 등잔 등대', desc: '성막에 있던 등대를 떠올리며 만들었어요. 등잔 일곱에 불이 켜져요.', price: 0, w: 1, d: 1, market: true, craft: 'power', lv: 2, glow: true },
  h_j_car: { zone: 'room', grp: 'living', name: '모형 자동차', desc: '바퀴와 불빛까지 꼼꼼히 만든 빨간 모형 자동차예요.', price: 0, w: 1, d: 1, market: true, craft: 'car', lv: 0 },
  h_j_gear: { zone: 'room', grp: 'living', name: '톱니바퀴 장식', desc: '커다란 톱니바퀴가 천천히 도는 벽 장식이에요.', price: 0, w: 1, d: 1, market: true, craft: 'car', lv: 1 },
  h_j_show: { zone: 'room', grp: 'living', name: '자동차 전시대', desc: '노란 경주차가 전시대 위에서 빙글빙글 돌아요.', price: 0, w: 1, d: 1, market: true, craft: 'car', lv: 2 },
  y_j_stone: { zone: 'yard', name: '마당 돌길', desc: '납작한 돌을 놓아 만든 길이에요. 밟고 지나갈 수 있어요.', price: 0, w: 1, d: 2, market: true, craft: 'build', lv: 0, floor: true },
  y_j_wall: { zone: 'yard', name: '벽돌 꽃담', desc: '벽돌을 엇갈리게 쌓고 위에 꽃을 심었어요.', price: 0, w: 2, d: 1, market: true, craft: 'build', lv: 1 },
  y_j_gate: { zone: 'yard', name: '돌 아치문', desc: '돌을 둥글게 맞물려 쌓은 문이에요. 가운데 금빛 돌이 아치를 잡아 줘요.', price: 0, w: 2, d: 1, market: true, craft: 'build', lv: 2 },
  h_j_boat: { zone: 'room', grp: 'living', name: '모형 돛단배', desc: '하얀 돛과 살구색 돛을 단 돛단배예요.', price: 0, w: 1, d: 1, market: true, craft: 'ship', lv: 0 },
  h_j_bottle: { zone: 'room', grp: 'living', name: '병 속의 배', desc: '유리병 안에 작은 배가 떠 있어요.', price: 0, w: 1, d: 1, market: true, craft: 'ship', lv: 1 },
  h_j_ark: { zone: 'room', grp: 'living', name: '노아의 방주 모형', desc: '기린과 코끼리, 비둘기가 탄 방주예요.', price: 0, w: 2, d: 1, market: true, craft: 'ship', lv: 2 },
  h_j_cake: { zone: 'room', grp: 'living', name: '딸기 케이크', desc: '하얀 크림에 딸기를 올린 케이크예요. 보기만 해도 배가 불러요.', price: 0, w: 1, d: 1, market: true, craft: 'bake', lv: 0 },
  h_j_bread: { zone: 'room', grp: 'living', name: '빵 바구니', desc: '갓 구운 빵을 가득 담은 바구니예요.', price: 0, w: 1, d: 1, market: true, craft: 'bake', lv: 1 },
  h_j_house: { zone: 'room', grp: 'living', name: '과자 집', desc: '과자로 벽을 세우고 하얀 크림 지붕에 사탕을 붙였어요.', price: 0, w: 1, d: 1, market: true, craft: 'bake', lv: 2 },
  h_j_lamp: { zone: 'room', grp: 'living', name: '기름 등잔', desc: '흙으로 빚은 등잔에 기름을 채웠어요. 누르면 켜고 끌 수 있어요.', price: 0, w: 1, d: 1, market: true, craft: 'oil', lv: 0, glow: true },
  h_j_drop: { zone: 'room', grp: 'living', name: '기름 방울 시계', desc: '기름은 물과 섞이지 않고 물보다 가벼워요. 분홍 기름이 방울방울 떠올라요.', price: 0, w: 1, d: 1, market: true, craft: 'oil', lv: 1 },
  h_j_five: { zone: 'room', grp: 'living', name: '슬기로운 다섯 등불', desc: '기름을 넉넉히 준비한 슬기로운 다섯 처녀의 등불이에요. 누르면 켜고 끌 수 있어요.', price: 0, w: 1, d: 1, market: true, craft: 'oil', lv: 2, glow: true },
};
export const HOME_IDS = Object.keys(HOME_ITEMS);
export const CRAFT_IDS = HOME_IDS.filter((id) => HOME_ITEMS[id].craft); // 작업실에서만 만드는 직업 작품
export const MARKET_IDS = HOME_IDS.filter((id) => HOME_ITEMS[id].market && !HOME_ITEMS[id].craft); // 장터에서만 사는 것
// 성탄 꾸미기 세트: 한 번 사면 여덟 가지를 하나씩 받는다 (서버 kids_shop_buy의 hx_set과 같다). 따로 사면 열매 17개
// 산타 할아버지(noSet, 2026-12-16에 더함)는 세트에 들지 않고 따로 산다
export const XMAS_IDS = HOME_IDS.filter((id) => HOME_ITEMS[id].xmas);
export const XMAS_SET = { id: 'hx_set', name: '성탄 꾸미기 세트', price: 10, items: XMAS_IDS.filter((id) => !HOME_ITEMS[id].noSet) };
export const ZONE_NAMES = { room: '방', yard: '마당', garden: '밭', kitchen: '주방', bath: '화장실' };
export const GROUP_NAMES = { bed: '🛏️ 방', living: '🛋️ 거실', kitchen: '🍳 주방', bath: '🛁 화장실', pet: '🐾 동물 집' };
export const isSeed = (id) => String(id).startsWith('s_');
export const isBed = (id) => !!(HOME_ITEMS[id] && HOME_ITEMS[id].bed);
export const BED_MAX = 6; // 상자 텃밭은 한 아이가 여섯 개까지 (서버 kids_shop_buy의 BED_MAX와 같다)

// ---------- 집 넓히기: 복도 있는 집 (방은 모두 가로 8, 세로 6) ----------
// 앞줄(z -10~-4)은 동쪽부터 내 방, 거실, 복도, 주방이고, 뒷줄(z -16~-10)은 화장실(내 방 뒤), 방 2(거실 뒤), 복도, 방 3(주방 뒤)이다.
// 복도(너비 2)는 처음 방을 지을 때 앞줄 길이만큼 생기고, 뒷줄 방을 지으면 뒤까지 이어진다. 현관은 복도 앞이다.
// 방마다 복도 쪽 벽에 문이 있고, 거실과 내 방 사이에도 문이 있다. 내 방은 예전처럼 동쪽 옆문으로 마당에 나간다.
// 화장실은 복도에 닿지 않고 내 방 뒤 벽의 문으로 드나든다(화장실만 지으면 복도와 현관은 생기지 않는다).
// (2026-11-16 전에는 지은 차례대로 내 방 왼쪽에 한 줄로 붙었다. 서버에서 그때 놓은 가구를 방과 함께 새 자리로 옮겼다)
// price는 열매 (선생님 할인을 받는다). 서버 kids__build_price와 같다
export const SPACES = {
  room: { name: '내 방', icon: '🛏️' },
  living: { name: '거실', icon: '🛋️', price: 20, desc: '소파와 텔레비전을 두고 친구들과 모여 노는 방이에요.' },
  kitchen: { name: '주방', icon: '🍳', price: 20, desc: '조리대와 화덕이 함께 생겨서 요리 놀이를 할 수 있어요. 냉장고, 싱크대 같은 주방 물건은 주방에만 놓아요.' },
  room2: { name: '방 2', icon: '🛏️', price: 15, desc: '침대와 책상을 하나 더 둘 수 있는 방이에요.' },
  room3: { name: '방 3', icon: '🛏️', price: 15, desc: '방이 하나 더 있으면 좋겠다 싶을 때 지어요.' },
  bath: { name: '화장실', icon: '🛁', price: 15, desc: '내 방 뒤에 생기고 내 방에서 문으로 들어가요. 변기, 세면대, 욕조 같은 화장실 물건은 화장실에만 놓아요.' },
  up: { name: '2층 방', icon: '🪜', price: 25, desc: '내 방 위에 2층 방이 생겨요. 집 동쪽 바깥 나무 계단으로 올라가요. 방 가구를 놓을 수 있어요.' },
};
// ---------- 2층 (2026-12-15) ----------
// 2층 방은 내 방 바로 위(가로 8, 세로 6)이고, 집 동쪽 바깥 나무 계단(남쪽 아래에서 북쪽 위로)과 층계참으로 올라간다.
// 2층 문은 2층 동쪽 벽(x = -2)의 북쪽 끝에 있고 층계참으로 나간다. 2층에 놓은 물건은 f: 1을 단다 (서버는 그대로 저장한다).
// 지었는지는 서버 kids_homes.rooms에 'up'이 있는지로 안다 (BUILD_IDS와 따로: 1층 방 줄, 복도, 문은 그대로).
export const UP = { id: 'up', x0: -10, x1: -2, z0: -10, z1: -4 };
export const UP_Y = 2.66; // 2층 바닥 높이 (1층 벽 2.4와 바닥 두께)
export const STAIR = { x0: 0, x1: 1, z0: -8.4, z1: -3.8 }; // 계단 (z1 쪽이 땅, z0 쪽이 층계참)
export const STAIR_BOTTOM = { x: 0.5, z: -3.15 }; // 계단 아래 서는 곳
export const STAIR_TOP = { x: 0.5, z: -9.1 }; // 층계참 위 서는 곳
export const LANDING = { x0: -2, x1: 1, z0: -10, z1: -8.4 }; // 2층 문 앞 층계참 (2층 높이)
export const UP_DOOR = { w: -2, c: -9.2 }; // 2층 동쪽 벽의 문 (가운데 z)
let UP_ON = false;
export const upOn = () => UP_ON;
const upRes = new Set(['-3,-10', '-3,-9']); // 2층 문 안쪽 두 칸은 비워 둔다
export function cellZoneUp(x, z) {
  if (!UP_ON || upRes.has(`${x},${z}`)) return null;
  return x >= UP.x0 && x < UP.x1 && z >= UP.z0 && z < UP.z1 ? 'up' : null;
}
// 지을 수 있는 방 (서버에 화장실이 있으면 setBathOn(true)로 'bath'가 더해진다. 같은 배열을 여러 곳이 함께 본다)
export const BUILD_IDS = ['living', 'kitchen', 'room2', 'room3'];
export const INDOOR = ['room', ...BUILD_IDS];
export function setBathOn(on) {
  for (const list of [BUILD_IDS, INDOOR]) {
    const i = list.indexOf('bath');
    if (on && i < 0) list.splice(list.indexOf('up') >= 0 ? list.indexOf('up') : list.length, 0, 'bath');
    if (!on && i >= 0) list.splice(i, 1);
  }
}
// 지금 보고 있는 집에 2층이 있는지 (집을 그릴 때 정한다). 2층 방은 집 안 방(INDOOR)이라 방 가구를 놓는다
export function setUp(on) {
  UP_ON = !!on;
  const i = INDOOR.indexOf('up');
  if (UP_ON && i < 0) INDOOR.push('up');
  if (!UP_ON && i >= 0) INDOOR.splice(i, 1);
}
// 불을 켜고 끄는 곳 (2026-12-16). 차례가 친구와 주고받는 비트 차례다: 뒤에만 더한다
export const LIGHT_IDS = ['room', 'living', 'kitchen', 'room2', 'room3', 'bath', 'up', 'hall'];
export const hasUp = (rooms) => Array.isArray(rooms) && rooms.includes('up');
export const isIndoor = (z) => INDOOR.includes(z);
export const SLOT_W = 8;
export const PLAN = {
  room: { x0: -10, x1: -2, z0: -10, z1: -4 },
  living: { x0: -18, x1: -10, z0: -10, z1: -4 },
  kitchen: { x0: -28, x1: -20, z0: -10, z1: -4 },
  room2: { x0: -18, x1: -10, z0: -16, z1: -10 },
  room3: { x0: -28, x1: -20, z0: -16, z1: -10 },
  bath: { x0: -10, x1: -2, z0: -16, z1: -10 },
};
export const HALL = { x0: -20, x1: -18, z0: -16, mid: -10, z1: -4, door: -19 }; // 복도 (door: 현관 가운데 x)
export const HALL_STYLE = { w: 'cream', f: 'light' };
export const BATH_DOOR = -6; // 화장실 문 가운데 x (내 방 뒤 벽 z -10)
const BACK_ROOMS = ['room2', 'room3'];
const hallRooms = (R) => R.filter((id) => id !== 'bath'); // 복도에 닿는 방
// 벽지와 바닥 (서버 kids_home_style과 같은 이름)
export const WALLS = {
  cream: { name: '크림', c: '#F6E3C2' }, mint: { name: '민트', c: '#CDEBD9' }, sky: { name: '하늘', c: '#CFE6F7' },
  pink: { name: '분홍', c: '#F9D5E0' }, lemon: { name: '레몬', c: '#FBEFB2' }, lilac: { name: '라벤더', c: '#E1D7F2' },
  stripe: { name: '줄무늬', c: '#FFF4E2', c2: '#F6C9CF', pat: 'stripe' }, dots: { name: '물방울', c: '#D8ECF8', c2: '#FFFFFF', pat: 'dots' },
};
export const FLOORS = {
  wood: { name: '나무', c: '#D9A86C', c2: '#C48F55', pat: 'plank' }, light: { name: '밝은 나무', c: '#EBCB98', c2: '#D6B07A', pat: 'plank' },
  dark: { name: '진한 나무', c: '#A8744A', c2: '#8E5F3A', pat: 'plank' }, tile: { name: '바둑판 타일', c: '#FFFDF7', c2: '#BFDDEB', pat: 'check' },
  mintc: { name: '민트 카펫', c: '#A9DCC4', c2: '#9CD2B9', pat: 'soft' }, pinkc: { name: '분홍 카펫', c: '#F4BCCB', c2: '#EDAFC0', pat: 'soft' },
  bluec: { name: '파란 카펫', c: '#A9CBEB', c2: '#9BBFE3', pat: 'soft' },
};
export const STYLE_DEFAULT = {
  room: { w: 'cream', f: 'wood' }, living: { w: 'cream', f: 'light' }, kitchen: { w: 'mint', f: 'tile' },
  room2: { w: 'sky', f: 'wood' }, room3: { w: 'pink', f: 'wood' }, bath: { w: 'sky', f: 'tile' }, up: { w: 'lemon', f: 'light' },
};
export function styleOf(style, id) {
  const s = (style && style[id]) || {};
  const d = STYLE_DEFAULT[id] || STYLE_DEFAULT.room;
  return { w: WALLS[s.w] ? s.w : d.w, f: FLOORS[s.f] ? s.f : d.f };
}

// 내 집 땅 (집 안 좌표, 1칸 = 1). 방 안, 마당, 밭
export const ROOM = PLAN.room;
export const GARDEN = { x0: 2, x1: 8, z0: -10, z1: -7 };
// 마당: 대문 쪽 넓은 마당, 밭 둘레, 집 서쪽 옆마당 (집 넓히기 터와 복도에는 물건을 놓지 않는다)
export const YARD_RECTS = [{ x0: -43, x1: 11, z0: -3, z1: 9 }, { x0: -1, x1: 11, z0: -10, z1: -3 }, { x0: -43, x1: -29, z0: -12, z1: -3 }];
export const ISLAND = { x0: -44.5, x1: 12.5, z0: -17.5, z1: 10.5 };
// 앞마당(원래 마당)과 옆마당(새로 넓어진 마당): 꾸미기 판에서 따로 본다
export const YARD_PARTS = { yard: { x0: -12, x1: 11 }, yard2: { x0: -43, x1: -12 } };

// 지은 방 차례 (서버 kids_homes.rooms). 처음 보는 이름이나 겹친 것은 뺀다
export function cleanRooms(list) {
  const out = [];
  for (const id of Array.isArray(list) ? list : []) if (BUILD_IDS.includes(id) && !out.includes(id)) out.push(id);
  return out;
}
// 방들의 자리: 내 방과 지은 방 (지은 차례). 자리는 방마다 정해져 있다 (PLAN)
export function spaceList(rooms) {
  return [{ id: 'room', ...ROOM }, ...cleanRooms(rooms).map((id) => ({ id, ...PLAN[id] }))];
}
// 복도: 복도에 닿는 방을 하나라도 지었으면 앞줄 길이만큼, 뒷줄 방이 있으면 뒤까지 (화장실은 복도가 없어도 된다)
export function hallRect(rooms) {
  const r = hallRooms(cleanRooms(rooms));
  if (!r.length) return null;
  return { id: 'hall', x0: HALL.x0, x1: HALL.x1, z0: r.some((id) => BACK_ROOMS.includes(id)) ? HALL.z0 : HALL.mid, z1: HALL.z1 };
}
// 문: a와 b 사이. wall 'x'는 세로 벽(x = w), 'z'는 가로 벽(z = w), c는 문 가운데. pa는 a 쪽, pb는 b 쪽에 서는 곳
export function doorList(rooms) {
  const all = cleanRooms(rooms), R = hallRooms(all), has = (id) => R.includes(id);
  const out = [{ a: 'room', b: 'yard', wall: 'x', w: ROOM.x1, c: -6.5, pa: { x: -2.7, z: -6.5 }, pb: { x: -1.0, z: -6.5 } }];
  if (has('living')) out.push({ a: 'living', b: 'room', wall: 'x', w: ROOM.x0, c: -6.5, pa: { x: ROOM.x0 - 0.75, z: -6.5 }, pb: { x: ROOM.x0 + 0.75, z: -6.5 } });
  if (all.includes('bath')) out.push({ a: 'bath', b: 'room', wall: 'z', w: ROOM.z0, c: BATH_DOOR, pa: { x: BATH_DOOR, z: ROOM.z0 - 0.75 }, pb: { x: BATH_DOOR, z: ROOM.z0 + 0.75 } });
  if (R.length) out.push({ a: 'hall', b: 'yard', wall: 'z', w: HALL.z1, c: HALL.door, pa: { x: HALL.door, z: HALL.z1 - 0.75 }, pb: { x: HALL.door, z: HALL.z1 + 0.75 } });
  for (const id of R) {
    const s = PLAN[id], east = s.x0 >= HALL.x1, w = east ? HALL.x1 : HALL.x0, c = (s.z0 + s.z1) / 2;
    out.push({ a: id, b: 'hall', wall: 'x', w, c, pa: { x: w + (east ? 0.75 : -0.75), z: c }, pb: { x: (HALL.x0 + HALL.x1) / 2, z: c } });
  }
  return out;
}
// 주방 조리대(요리 놀이 자리): 주방 왼쪽 끝에서 3칸, 뒤 벽에서 2.4칸. 요리 놀이의 숲속 부엌과 같은 모양이다
export const cookAt = (s) => ({ x: s.x0 + 3, z: s.z0 + 2.4 });
// 집 넓히기 이전(지은 차례대로 한 줄)의 자리에 있던 물건을 새 자리로 (서버 이전과 같은 계산. 체험판이 쓴다)
export function migrateLayout(layout, rooms) {
  const R = cleanRooms(rooms);
  return (layout || []).map((e) => {
    const i = R.findIndex((id, k) => e.x >= ROOM.x0 - SLOT_W * (k + 1) && e.x < ROOM.x0 - SLOT_W * k && e.z >= ROOM.z0 && e.z < ROOM.z1);
    if (i < 0) return e;
    const s = PLAN[R[i]];
    return { ...e, x: e.x - (ROOM.x0 - SLOT_W * (i + 1)) + s.x0, z: e.z - ROOM.z0 + s.z0 };
  });
}

// 비워 두는 칸: 옷장, 방문 안팎, 마당 가운데 길, 주방 조리대 둘레
const BASE_RES = new Set();
{
  const res = (x, z) => BASE_RES.add(`${x},${z}`);
  res(-10, -10); res(-10, -9);
  res(-3, -7); res(-3, -6);
  for (let z = -7; z < -3; z++) res(-1, z);
  for (let z = -3; z < 9; z++) { res(-1, z); res(0, z); }
}
function reservedFor(rooms) {
  const R = new Set(BASE_RES);
  const res = (x, z) => R.add(`${x},${z}`);
  if (UP_ON) { for (let z = -10; z < -3; z++) res(0, z); res(-1, -10); res(-1, -9); } // 2층 바깥 계단과 층계참 아래 (기둥 자리)
  for (const d of doorList(rooms)) {
    if (d.a === 'room' && d.b === 'yard') continue; // 내 방 옆문은 BASE_RES
    const k = Math.floor(d.c - 0.5);
    if (d.wall === 'x') { for (const z of [k, k + 1]) { res(d.w - 1, z); res(d.w, z); } } // 문 양쪽 두 칸씩
    else if (d.b === 'yard') for (const x of [k, k + 1]) { res(x, d.w); res(x, d.w + 1); } // 현관 앞 두 줄
    else for (const x of [k, k + 1]) { res(x, d.w - 1); res(x, d.w); } // 방과 방 사이 가로 벽 문(화장실): 문 앞뒤 한 줄씩
  }
  for (const s of spaceList(rooms).slice(1)) {
    if (s.id === 'kitchen') {
      const { x } = cookAt(s), x0 = x - 3, zb = s.z0 + 2; // zb: 뒤 벽에서 셋째 줄 (앞줄 주방이면 -8)
      for (let i = 1; i <= 4; i++) for (const zz of [zb - 1, zb]) res(x0 + i, zz); // 조리대와 그 뒤에 서는 곳 (맨 뒤 벽 앞 한 줄은 그릇장 같은 것을 둘 수 있다)
      res(x0 + 5, zb); res(x0 + 4, zb + 1); res(x0 + 5, zb + 1); // 화덕
      res(x0 + 2, zb + 1); res(x0 + 3, zb + 1); // 조리대 앞
    }
  }
  return R;
}

// 지금 보고 있는 집 (내 집 또는 놀러 간 친구 집)의 방 차례. 화면에 집을 그릴 때 정한다
let ROOMS = [];
let SPACE_LIST = spaceList([]);
let RESERVED = reservedFor([]);
export function setRooms(rooms) {
  ROOMS = cleanRooms(rooms);
  SPACE_LIST = spaceList(ROOMS);
  RESERVED = reservedFor(ROOMS);
}
export const builtRooms = () => ROOMS.slice();
export const spaces = () => SPACE_LIST;
export const spaceById = (id) => (id === 'up' ? (UP_ON ? UP : null) : SPACE_LIST.find((s) => s.id === id) || null);
export function isReserved(x, z) { return RESERVED.has(`${x},${z}`); }

const inRect = (r, x, z) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1;
// 상자 텃밭이 차지한 칸 ('x,z' 모음). ignoreId: 옮기는 중인 텃밭은 빼고 센다
export function bedCells(layout, ignoreId = null) {
  const out = new Set();
  for (const o of layout || []) if (o.id !== ignoreId && isBed(o.k)) for (const [x, z] of cellsOf(o)) out.add(`${x},${z}`);
  return out;
}
// 지금 보고 있는 집의 상자 텃밭 칸 (HomeSpace가 물건을 놓고 뺄 때마다 고친다)
let BEDS = new Set();
export function setBeds(layout) { BEDS = bedCells(layout); }
// 칸 (x, z)가 어느 구역인지: 방 이름(room, living, kitchen, room2, room3), yard, garden, 아무 데도 아니면 null
// 상자 텃밭이 놓인 마당 칸은 밭(garden)이다
export function cellZone(x, z, beds = BEDS) {
  if (isReserved(x, z)) return null;
  for (const s of SPACE_LIST) if (inRect(s, x, z)) return s.id;
  if (inRect(GARDEN, x, z)) return 'garden';
  if (YARD_RECTS.some((r) => inRect(r, x, z))) return beds.has(`${x},${z}`) ? 'garden' : 'yard';
  return null;
}
// 칸 (x, z)에 놓인 상자 텃밭 (없으면 null)
export function bedAt(layout, x, z) {
  return (layout || []).find((o) => isBed(o.k) && cellsOf(o).some(([cx, cz]) => cx === x && cz === z)) || null;
}
// 상자 텃밭 위에 심은 식물들
export function plantsOn(layout, bed) {
  const cells = new Set(cellsOf(bed).map(([x, z]) => `${x},${z}`));
  return (layout || []).filter((o) => isSeed(o.k) && cells.has(`${o.x},${o.z}`));
}
// 상자 텃밭을 from에서 to(자리와 방향)로 옮길 때 그 위 식물이 갈 칸: 텃밭 안 자리를 그대로, 돌린 만큼 함께 돌린다
export function carryPlant(from, to, p) {
  const f0 = footprint(from.k, from.r || 0);
  let i = p.x - from.x, j = p.z - from.z, w = f0.w, d = f0.d;
  const turns = (((to.r || 0) - (from.r || 0)) % 4 + 4) % 4;
  for (let k = 0; k < turns; k++) { const ni = d - 1 - j, nj = i; i = ni; j = nj; const t = w; w = d; d = t; } // 위에서 보아 시계 방향 90도
  return { ...p, x: to.x + i, z: to.z + j };
}
// 물건이 그 구역에 놓일 수 있는지 (집 안 물건은 어느 방에나, 주방 물건은 주방에만)
export function zoneFits(itemZone, cz) {
  if (itemZone === 'room') return isIndoor(cz);
  return itemZone === cz;
}
// 돌린 뒤의 가로, 세로 칸 수
export function footprint(id, r = 0) {
  const it = HOME_ITEMS[id];
  if (!it) return { w: 1, d: 1 };
  return r % 2 ? { w: it.d, d: it.w } : { w: it.w, d: it.d };
}
// 놓인 물건 e = { k, x, z, r }가 차지하는 칸들
export function cellsOf(e) {
  const { w, d } = footprint(e.k, e.r || 0);
  const out = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) out.push([e.x + i, e.z + j]);
  return out;
}
// 놓을 수 있는지: 모든 칸이 그 물건의 구역이고, 다른 물건과 겹치지 않아야 한다 (깔개는 깔개끼리만 겹치지 않는다)
// 씨앗은 밭(우리 밭과 상자 텃밭) 빈칸에만. 상자 텃밭은 다른 텃밭과 마당 물건이 없는 마당 칸에 (옮기는 텃밭 위 식물은 함께 옮기므로 걸리지 않는다)
export function canPlace(layout, e, ignoreId = null) {
  const it = HOME_ITEMS[e.k];
  if (!it) return false;
  if (e.f === 1) { // 2층: 2층 방 칸에, 2층 물건하고만 겹치지 않게
    if (!zoneFits(it.zone, 'up') || cellsOf(e).some(([x, z]) => cellZoneUp(x, z) !== 'up')) return false;
    const taken = new Set();
    for (const o of layout) {
      if (o.id === ignoreId || o.f !== 1) continue;
      const oi = HOME_ITEMS[o.k];
      if (!oi || !!oi.floor !== !!it.floor) continue;
      for (const [x, z] of cellsOf(o)) taken.add(`${x},${z}`);
    }
    return cellsOf(e).every(([x, z]) => !taken.has(`${x},${z}`));
  }
  layout = layout.filter((o) => o.f !== 1); // 1층은 1층 물건하고만 견준다
  const beds = bedCells(layout, ignoreId);
  const zoneAt = (x, z) => cellZone(x, z, beds);
  const mine = cellsOf(e);
  if (mine.some(([x, z]) => !zoneFits(it.zone, zoneAt(x, z)))) return false;
  // 한 물건은 한 방 안에만 (방과 방 사이 벽에 걸치지 않게)
  if (isIndoor(zoneAt(mine[0][0], mine[0][1])) && mine.some(([x, z]) => zoneAt(x, z) !== zoneAt(mine[0][0], mine[0][1]))) return false;
  const seed = isSeed(e.k);
  const moving = isBed(e.k) && ignoreId ? layout.find((o) => o.id === ignoreId) : null;
  const carried = moving ? new Set(plantsOn(layout, moving).map((p) => p.id)) : null;
  const taken = new Set();
  for (const o of layout) {
    if (o.id === ignoreId || (carried && carried.has(o.id))) continue;
    const oi = HOME_ITEMS[o.k];
    if (!oi || !!oi.floor !== !!it.floor) continue;
    if (seed && oi.bed) continue; // 텃밭 위에 심는다
    for (const [x, z] of cellsOf(o)) taken.add(`${x},${z}`);
  }
  return mine.every(([x, z]) => !taken.has(`${x},${z}`));
}
// 놓인 물건이 지금 집 모양에서도 제자리에 맞는지 (집을 넓혀 문이 새로 난 자리에 있던 물건은 가방으로)
// layout을 주면 상자 텃밭 칸을 거기서 센다 (텃밭 자신은 빼고: 텃밭이 놓인 곳은 마당이어야 한다)
export function fitsZone(e, layout = null) {
  const it = HOME_ITEMS[e.k];
  if (e.f === 1) return !!it && zoneFits(it.zone, 'up') && cellsOf(e).every(([x, z]) => cellZoneUp(x, z) === 'up');
  const beds = layout ? bedCells(layout, it && it.bed ? e.id : null) : BEDS;
  return !!it && cellsOf(e).every(([x, z]) => zoneFits(it.zone, cellZone(x, z, it.bed && !layout ? new Set() : beds)));
}
// 제자리에 맞지 않게 된 방 안 물건(새로 난 문 자리 같은 곳)을 같은 방 가까운 빈자리로. 없으면 null (가방으로)
export function nudgeSpot(layout, e) {
  const it = HOME_ITEMS[e.k];
  if (!it || isSeed(e.k) || it.zone === 'yard' || it.zone === 'garden') return null;
  const c = centerOf(e);
  const sp = e.f === 1 ? (UP_ON ? UP : null) : SPACE_LIST.find((s) => c.x > s.x0 && c.x < s.x1 && c.z > s.z0 && c.z < s.z1);
  if (!sp) return null;
  let best = null;
  for (let d = 1; d <= 5 && !best; d++) {
    for (let dx = -d; dx <= d; dx++) for (let dz = -d; dz <= d; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== d) continue;
      for (let k = 0; k < 4; k++) {
        const cand = { ...e, x: e.x + dx, z: e.z + dz, r: ((e.r || 0) + k) % 4 };
        if ((e.f === 1 ? cellZoneUp(cand.x, cand.z) : cellZone(cand.x, cand.z)) !== sp.id || !canPlace(layout, cand, e.id)) continue;
        const cost = dx * dx + dz * dz + k * 0.5; // 같은 방향을 조금 더 좋아한다
        if (!best || cost < best.cost) best = { cost, cand };
      }
    }
  }
  return best ? best.cand : null;
}
// 물건 가운데 (집 안 좌표)
export function centerOf(e) {
  const { w, d } = footprint(e.k, e.r || 0);
  return { x: e.x + w / 2, z: e.z + d / 2 };
}

// 식물마다 자라는 시간 (서버 kids__crop과 같다)
// need: 심고 나서 다 자라기까지(시간), again: 딴 뒤 다시 열리기(피기)까지, picks: 거둘 수 있는 횟수(0은 끝없이: 꽃), yield: 한 번에 거두는 수
export const CROPS = {
  s_carrot: { crop: 'carrot', need: 48, again: 0, picks: 1, yield: 3 },
  s_tomato: { crop: 'tomato', need: 72, again: 36, picks: 3, yield: 3 },
  s_cabbage: { crop: 'cabbage', need: 96, again: 0, picks: 1, yield: 2 },
  s_strawberry: { crop: 'strawberry', need: 120, again: 48, picks: 3, yield: 4 },
  s_potato: { crop: 'potato', need: 72, again: 0, picks: 1, yield: 4 },
  s_corn: { crop: 'corn', need: 96, again: 0, picks: 1, yield: 2 },
  s_pumpkin: { crop: 'pumpkin', need: 120, again: 48, picks: 2, yield: 2 },
  s_watermelon: { crop: 'watermelon', need: 144, again: 0, picks: 1, yield: 3 },
  s_sunflower: { crop: 'sunflower', need: 72, again: 48, picks: 0, yield: 1 },
  s_tulip: { crop: 'tulip', need: 48, again: 48, picks: 0, yield: 2 },
  s_rose: { crop: 'rose', need: 96, again: 48, picks: 0, yield: 2 },
  s_mum: { crop: 'mum', need: 72, again: 48, picks: 0, yield: 3 },
  s_cosmos: { crop: 'cosmos', need: 48, again: 36, picks: 0, yield: 3 },
  s_hydrangea: { crop: 'hydrangea', need: 120, again: 72, picks: 0, yield: 1 },
  s_lavender: { crop: 'lavender', need: 72, again: 48, picks: 0, yield: 4 },
  s_lily: { crop: 'lily', need: 96, again: 72, picks: 0, yield: 2 },
  s_daisy: { crop: 'daisy', need: 36, again: 36, picks: 0, yield: 2 },
  s_carnation: { crop: 'carnation', need: 72, again: 48, picks: 0, yield: 2 },
};
// 수확 바구니에 모이는 것. sell: 처음 값 (열매 1개를 받으려면 몇 개를 팔아야 하는지, 서버 kids__crop_base와 같다).
// 그날 마을에서 많이 팔리면 묶음이 늘어난다 (오늘 시세: 서버 kids__market). kind: veg(먹는 것, 나눔 수레에 올린다), flower(꽃)
export const HARVEST = {
  carrot: { name: '당근', unit: '개', sell: 2, icon: '🥕', color: '#F49A4C', kind: 'veg' },
  tomato: { name: '토마토', unit: '개', sell: 3, icon: '🍅', color: '#EF4A3E', kind: 'veg' },
  cabbage: { name: '배추', unit: '포기', sell: 1, icon: '🥬', color: '#9BD971', kind: 'veg' },
  strawberry: { name: '딸기', unit: '개', sell: 4, icon: '🍓', color: '#E8394B', kind: 'veg' },
  potato: { name: '감자', unit: '개', sell: 2, icon: '🥔', color: '#C9A06E', kind: 'veg' },
  corn: { name: '옥수수', unit: '개', sell: 1, icon: '🌽', color: '#F6D55C', kind: 'veg' },
  pumpkin: { name: '호박', unit: '개', sell: 1, icon: '🎃', color: '#F08A2C', kind: 'veg' },
  watermelon: { name: '수박', unit: '통', sell: 1, icon: '🍉', color: '#3E8E4A', kind: 'veg' },
  // 곡식 (2026-12-08 마을 들판에서만 기른다. 나눔 수레에는 올리지 않고 팔거나 항구 주문에 보낸다)
  rice: { name: '쌀', unit: '봉지', sell: 2, icon: '🍚', color: '#F4EFE0', kind: 'grain' },
  wheat: { name: '밀', unit: '단', sell: 3, icon: '🌾', color: '#E2B64A', kind: 'grain' },
  sunflower: { name: '해바라기', unit: '송이', sell: 2, icon: '🌻', color: '#FFD23F', kind: 'flower' },
  tulip: { name: '튤립', unit: '송이', sell: 3, icon: '🌷', color: '#EF4A6A', kind: 'flower' },
  rose: { name: '장미', unit: '송이', sell: 2, icon: '🌹', color: '#D7263D', kind: 'flower' },
  mum: { name: '국화', unit: '송이', sell: 4, icon: '🏵️', color: '#F7C531', kind: 'flower' },
  cosmos: { name: '코스모스', unit: '송이', sell: 5, icon: '🌸', color: '#F59AC0', kind: 'flower' },
  hydrangea: { name: '수국', unit: '송이', sell: 1, icon: '💠', color: '#7EA6F2', kind: 'flower' },
  lavender: { name: '라벤더', unit: '줄기', sell: 6, icon: '💜', color: '#9C7BD6', kind: 'flower' },
  lily: { name: '백합', unit: '송이', sell: 2, icon: '💮', color: '#FFFDF4', kind: 'flower' },
  daisy: { name: '데이지', unit: '송이', sell: 5, icon: '🌼', color: '#FFFFFF', kind: 'flower' },
  carnation: { name: '카네이션', unit: '송이', sell: 3, icon: '💐', color: '#F25C7A', kind: 'flower' },
};
export const CROP_IDS = Object.keys(HARVEST);
export const VEG_IDS = CROP_IDS.filter((id) => HARVEST[id].kind === 'veg');
export const FLOWER_IDS = CROP_IDS.filter((id) => HARVEST[id].kind === 'flower');
export const GRAIN_IDS = CROP_IDS.filter((id) => HARVEST[id].kind === 'grain');
// 물: 12시간에 한 번, 줄 때마다 6시간만큼 빨리 자란다. 심은 지 10분이면 싹이 난다
export const GROW = { sprout: 1 / 6, water: 6, waterEvery: 12 };
// 자람은 서버 시각으로 잰다 (기기 시계가 틀려도 같게)
let skew = 0;
export function setServerNow(ms) { if (Number.isFinite(ms)) skew = ms - Date.now(); }
export const serverNow = () => Date.now() + skew;
export function needHours(e) {
  const c = e && CROPS[e.k];
  if (!c) return 48;
  return (e.n || 0) > 0 ? c.again : c.need;
}
export function growHours(e, now = serverNow()) {
  if (!e || !e.t) return 0;
  return Math.max(0, (now - e.t) / 3600000) + (e.g || 0);
}
// 0: 씨앗 심은 흙, 1: 싹, 2: 자라는 중(열매를 딴 뒤 다시 맺는 중), 3: 다 자람
export function growStage(e, now = serverNow()) {
  const hrs = growHours(e, now), need = needHours(e);
  if (hrs >= need) return 3;
  if ((e.n || 0) > 0) return 2;
  return hrs >= need * 0.5 ? 2 : hrs >= GROW.sprout ? 1 : 0;
}
// 물을 준 지 12시간(다시 줄 수 있을 때)이 안 되었고 아직 다 자라지 않았으면 흙이 젖어 보인다
export function wetPlant(e, now = serverNow()) {
  return !!(e && e.w) && now - e.w < GROW.waterEvery * 3600000 && growStage(e, now) < 3;
}
export function canWater(e, now = serverNow()) {
  return growStage(e, now) < 3 && (!e.w || now - e.w >= GROW.waterEvery * 3600000);
}
// 남은 시간을 아이가 읽기 쉽게: '1일 5시간', '3시간', '40분'
export function leftText(hours) {
  const hrs = Math.max(0, hours);
  if (hrs < 1) return `${Math.max(1, Math.ceil(hrs * 60))}분`;
  const d = Math.floor(hrs / 24), hh = Math.ceil(hrs - d * 24);
  if (hh === 24) return `${d + 1}일`;
  return d ? (hh ? `${d}일 ${hh}시간` : `${d}일`) : `${hh}시간`;
}
