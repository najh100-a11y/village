// 진숲 어린이 마을 — 다 올린 그림판의 메모리 돌려주기 (2026-12-29)
// 아이패드에서 정유소, 놀이동산 같은 곳의 땅과 간판, 지붕이 검게 보인다는 건의가 두 번 왔다(목사님 확인: 아이패드).
// 마을에 들어서자마자 땅 그림과 간판을 그린 그림판(canvas)이 235MB쯤 메모리를 차지했다. 이 그림은 그래픽 메모리로 한 번 올리면
// 다시 쓰지 않는데도 그림판이 그대로 남아 있었다. 메모리가 모자란 기기에서는 나중에 가 본 곳의 그림을 올리지 못해 검게 보일 수 있다.
// 그래서 한 번 올린 뒤에는 그림판을 1×1로 줄여 메모리를 돌려준다. 다시 올려야 할 때(그래픽 연결이 끊겼다 이어질 때, dispose 뒤에
// 다시 쓸 때, needsUpdate)는 three.js가 그림을 읽는 순간 redraw로 처음과 똑같이 다시 그린다.
// redraw(ctx, w, h)는 처음 그린 함수 그대로여야 하고(같은 그림을 다시 그린다), 이 그림판에 밖에서 덧그리는 곳이 없어야 한다.
export function leanTexture(tex, redraw) {
  const c = tex && tex.image, src = tex && tex.source;
  if (!c || !c.getContext || !src || src.__lean) return tex;
  const W = c.width, H = c.height;
  let cv = c, slim = false;
  src.__lean = true;
  Object.defineProperty(src, 'data', {
    configurable: true,
    enumerable: true,
    get() {
      if (slim) { slim = false; cv.width = W; cv.height = H; redraw(cv.getContext('2d'), W, H); }
      return cv;
    },
    set(v) { cv = v; slim = false; },
  });
  tex.onUpdate = () => { if (cv === c && !slim) { cv.width = cv.height = 1; slim = true; } };
  return tex;
}
