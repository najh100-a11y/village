# 효과음 출처 (audio/sfx.mp3)

비행기를 탈 때 나는 바람 소리는 녹음이 아니라 브라우저에서 잡음으로 만든다(`js/sound.js`의 engine('wind')).

`tools/make_sfx.py`가 아래 파일에서 쓸 부분만 잘라(앞뒤 조용한 부분, 긴 파일은 가장 큰 부분), 아주 낮은 울림(90Hz 아래, '뽁'·부딪힘·발소리는 150~250Hz 아래)을 덜고, 끝을 부드럽게 줄이고, 휴대폰 스피커가 내는 높이(400Hz 위)에서 잰 크기를 고르게 맞춘 뒤 한 파일에 이어 붙였다. 소리 이름은 `audio/sfx.json`의 이름이다. 2026년 12월 9일에 받은 저장소 판(커밋)과 Freesound 페이지의 라이선스를 적었다.

## CC0 (퍼블릭 도메인, 출처 표시 의무 없음. 고마움으로 적는다)

- jump, land, coin, step: Kenney, Starter Kit 3D Platformer (github.com/KenneyNL/Starter-Kit-3D-Platformer, 커밋 3fa8a04)의 `sounds/jump.ogg`, `land.ogg`, `coin.ogg`, `walking.ogg`(네 걸음을 한 걸음씩 나눴다). README: "Assets included in this package (2D sprites, 3D models and sound effects) are CC0 licensed".
- crash: Kenney, Starter Kit Racing (github.com/KenneyNL/Starter-Kit-Racing, 커밋 2f2e5f2)의 `audio/impact.ogg`. README: 같은 CC0 문장.
- eng_car, eng_moto (엔진 소리, 2026-12-09): Kenney, Starter Kit Racing (github.com/KenneyNL/Starter-Kit-Racing, 커밋 2f2e5f2)의 `audio/engine.ogg`, `audio/engine-motorcycle.ogg`. README: 같은 CC0 문장. 1초 자리부터 1.8초 안팎을 한 바퀴로 잘라 끝을 앞과 0.04초 겹쳐 이음매 없이 되풀이되게 하고, 110Hz 아래를 덜고 400~2500Hz를 조금 키웠다.
- eng_prop (경비행기 엔진 울림, 2026-12-09): APercy, pa28 (github.com/APercy/pa28, 커밋 6c11335)의 `sounds/pa28_engine.ogg`. README: "License of media (textures and sounds): CC0". 소리가 거의 다 200Hz 아래라 으르렁(growl)처럼 아주 낮은 소리를 덜고 배음을 만들었고, 끝을 앞과 겹쳐 되풀이되게 했다.
- eng_buzz (프로펠러 붕붕 소리, 2026-12-09): APercy, airutils (github.com/APercy/airutils, 커밋 5c21c92)의 `sounds/airutils_engine.ogg`. README: "Except the media listed bellow, all media licence is CC0"(따로 적힌 것은 조종사 그림 두 장뿐이다). 150Hz 아래를 덜고 끝을 앞과 겹쳐 되풀이되게 했다.
- pop: Kenney, Starter Kit City Builder (github.com/KenneyNL/Starter-Kit-City-Builder, 커밋 4535092)의 `sounds/placement-a~d.ogg`. README: 같은 CC0 문장.
- woof: HybridDog, dogblocks (github.com/HybridDog/dogblocks, 커밋 628869e)의 `dogblocks_lb.0~3.ogg`(래브라도). README는 로트와일러, 테리어, 퍼그, 비숑 프리제 소리만 CC BY 3.0이고 "the other sounds are CC0"라고 적는다.
- sand: Minetest Game (github.com/luanti-org/minetest_game, 커밋 9e895af)의 `default_sand_footstep.1~3.ogg`. 원본 worthahep88, "Running in place Dirt Tennis Shoes.wav" (freesound.org/people/worthahep88/sounds/319224, Creative Commons 0).
- dig: Minetest Game의 `default_gravel_dig.1~2.ogg`. 원본 lolamadeus, "Gravel Impacts and Falls.wav" (freesound.org/people/lolamadeus/sounds/179341, Creative Commons 0).
- purr: VoxeLibre (github.com/MineClone2/MineClone2, 커밋 4492ce6) mobs_mc의 `mobs_mc_cat_idle.2.ogg`. 원본 SelsRoyalNavy, "Echo Purring.m4a" (freesound.org/people/SelsRoyalNavy/sounds/427081, Creative Commons 0).
- chick: VoxeLibre mobs_mc의 `mobs_mc_chicken_child.ogg`. 원본 AGFX, "Chicks very young.wav" (freesound.org/people/AGFX/sounds/43380, Creative Commons 0).
- parrot: VoxeLibre mobs_mc의 `mobs_mc_parrot_random.1~2.ogg`. 원본 contramundum, "Stand Off.mp3" (무지개앵무 두 마리, freesound.org/people/contramundum/sounds/388417, Creative Commons 0).
- sniff: VoxeLibre mobs_mc의 `mobs_mc_rabbit_random.1~4.ogg`. 원본 Alshred, "19 Sniff.wav" (freesound.org/people/Alshred/sounds/403773, Creative Commons 0).

## CC BY (출처 표시)

- growl: VoxeLibre mobs_mc의 `mobs_mc_bear_growl.1~3.ogg`. 원본 tbsounddesigns (freesound.org/people/tbsounddesigns), "BEARGrowl_01.wav"(sounds/416861), "BEARGrowl_03.wav"(sounds/416859), "BEARGrowl_05.wav"(sounds/416862). 사람 목소리와 음성 변조기로 낸 곰 소리. Freesound 페이지의 라이선스는 Attribution 4.0(creativecommons.org/licenses/by/4.0)이다(VoxeLibre의 LICENSE-media.md에는 CC BY 3.0으로 적혀 있다). VoxeLibre가 줄였고, 우리는 가장 큰 1.3초만 잘라 220Hz 아래를 덜고, 살짝 찌그러뜨려 배음을 더하고, 500~2500Hz를 키우고, 끝을 줄이고 크기를 맞췄다(휴대폰 스피커에서 들리게). 사자, 호랑이, 곰, 티라노는 이 소리를 빠르기(높낮이)만 바꿔 낸다.
- eat: VoxeLibre mobs_mc의 `mobs_mc_animal_eat_generic.ogg`. 원본 "Chewing, Breadstick, Single, D.wav" by InspectorJ (www.jshaw.co.uk) of Freesound.org (freesound.org/people/InspectorJ/sounds/429591, Attribution 4.0). 크기를 맞췄다.
- splash: Minetest Game의 `default_water_footstep.1~3.ogg`. 원본 AGFX, "water splash" 묶음 (freesound.org/people/AGFX/packs/1253, 'Water slosh spashing' 아홉 파일). Minetest Game의 README는 CC BY 3.0으로 적고, 지금 Freesound 페이지는 Attribution 4.0으로 적는다. 우리는 파일마다 가장 큰 0.55초만 잘라 앞뒤를 줄이고 크기를 맞췄다.

## MIT

- meow: VoxeLibre mobs_mc의 `mobs_mc_cat_idle.1.ogg`. VoxeLibre의 mobs_mc LICENSE-media.md는 이 파일을 "TenPlus1, from `mobs_monster` or `mobs_animal` mod (MIT License)"로 적는다. 크기를 맞추고 끝을 줄였다.

MIT 라이선스 글 (TenPlus1의 소리에 해당):

```
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
