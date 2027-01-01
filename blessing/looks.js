// 배경 색깔과 분위기 13가지. 순서는 편지 링크에 번호로 담기므로 바꾸지 말고 끝에 더하세요.
// n 이름, deep 카드 무대, mid 보내기 바탕, awn 차양, bg 밝은 바탕, gold 강조, sky 첫 화면 위→아래, box 카드 상자와 단추, bits 흩날리는 조각(sky.js의 paint)
const LOOKS = [
  { n: '청록 밤', deep: '#0e3433', mid: '#185853', awn: '#1f6a64', bg: '#f5efe3', gold: '#f2cf73', sky: ['#081c26', '#1b6159'], bits: ['leaf', 'heart'], box: '#2fb8a6' },
  { n: '새해 해돋이', deep: '#5c1f2c', mid: '#8f3230', awn: '#a93f32', bg: '#fff1de', gold: '#ffd583', sky: ['#4a1733', '#e0623c'], bits: ['heart', 'star'], box: '#f2725c' },
  { n: '눈 내린 아침', deep: '#1d3f60', mid: '#2f5f88', awn: '#386c97', bg: '#edf4fa', gold: '#ffe29a', sky: ['#17324f', '#5b93bf'], bits: ['snow', 'snow', 'star'], box: '#86c2f0' },
  { n: '벚꽃 길', deep: '#6b2742', mid: '#93395a', awn: '#a54667', bg: '#fdeff2', gold: '#ffdf9e', sky: ['#5a2140', '#d3718c'], bits: ['petal', 'petal', 'heart'], box: '#f28bb0' },
  { n: '푸른 숲', deep: '#173a22', mid: '#2b5a34', awn: '#356b3e', bg: '#f0f4e4', gold: '#f4d774', sky: ['#0e2617', '#3f7d48'], bits: ['leaf', 'leaf', 'star'], box: '#6dc06a' },
  { n: '별이 쏟아지는 밤', deep: '#141a44', mid: '#27306b', awn: '#323d82', bg: '#ecedf8', gold: '#ffe08a', sky: ['#080b26', '#2c3780'], bits: ['star'], box: '#919bff' },
  { n: '단풍 든 언덕', deep: '#4c2413', mid: '#7d3d1c', awn: '#944a21', bg: '#fbeeda', gold: '#ffd277', sky: ['#3a190f', '#b85a26'], bits: ['fall', 'fall', 'heart'], box: '#e58a3e' },
  { n: '갈릴리 바다', deep: '#0b3a54', mid: '#135d7c', awn: '#176a8c', bg: '#e8f5f6', gold: '#ffdf8f', sky: ['#06283f', '#1f86a6'], bits: ['bubble', 'bubble', 'heart'], box: '#38b2da' },
  { n: '라벤더 들판', deep: '#38265c', mid: '#57408a', awn: '#654b9b', bg: '#f4effb', gold: '#ffe198', sky: ['#261844', '#7d62b8'], bits: ['violet', 'violet', 'star'], box: '#b499f2' },
  { n: '황금 들녘', deep: '#4a3508', mid: '#75560f', awn: '#846214', bg: '#fcf4d9', gold: '#ffe07a', sky: ['#38270a', '#b88a22'], bits: ['leaf', 'star'], box: '#e9b934' },
  { n: '포도원', deep: '#3f1238', mid: '#6b2459', awn: '#7c2d66', bg: '#f8eef4', gold: '#f6d684', sky: ['#280a26', '#8a3470'], bits: ['leaf', 'violet', 'heart'], box: '#dc78b8' },
  { n: '한지와 먹', deep: '#23272c', mid: '#3f454c', awn: '#4d545c', bg: '#f6f2e8', gold: '#f0d9a4', sky: ['#14171a', '#5a626b'], bits: ['ink', 'petal'], box: '#c9c3b4' },
  { n: '새해 등불', deep: '#111312', mid: '#1b1e1e', awn: '#33383a', bg: '#fff6ea', gold: '#ffd9a8', sky: ['#111312', '#33383a'], bits: ['heart', 'star'], box: '#ff5a2b' },
];
