import type { Card } from '@/types'

export const TEST_DECK: Card[] = [
  // ── СЛОВА (10) ────────────────────────────────────────────────────────────
  { id:'w1',  type:'word', text:'학교',   translation:'школа',         level:'1급', topic:'место',        example:'저는 학교에 가요.',       notes:'' },
  { id:'w2',  type:'word', text:'친구',   translation:'друг',          level:'1급', topic:'люди',         example:'친구를 만났어요.',         notes:'' },
  { id:'w3',  type:'word', text:'음식',   translation:'еда',           level:'1급', topic:'еда',          example:'한국 음식을 좋아해요.',     notes:'' },
  { id:'w4',  type:'word', text:'도서관', translation:'библиотека',    level:'1급', topic:'место',        example:'도서관에서 공부해요.',      notes:'' },
  { id:'w5',  type:'word', text:'주말',   translation:'выходные',      level:'1급', topic:'время',        example:'주말에 쉬어요.',           notes:'' },
  { id:'w6',  type:'word', text:'커피',   translation:'кофе',          level:'1급', topic:'напитки',      example:'커피를 마셔요.',           notes:'' },
  { id:'w7',  type:'word', text:'집',     translation:'дом',           level:'1급', topic:'место',        example:'집에 있어요.',             notes:'' },
  { id:'w8',  type:'word', text:'공원',   translation:'парк',          level:'1급', topic:'место',        example:'공원에서 산책해요.',        notes:'' },
  { id:'w9',  type:'word', text:'영화',   translation:'фильм',         level:'2급', topic:'культура',     example:'영화를 봐요.',             notes:'' },
  { id:'w10', type:'word', text:'여행',   translation:'путешествие',   level:'2급', topic:'отдых',        example:'여행을 좋아해요.',         notes:'' },
  // ── ГРАММАТИКА (10) ───────────────────────────────────────────────────────
  { id:'g1',  type:'grammar', text:'-고 싶다',           translation:'хочу...',              level:'1급', topic:'желания',             example:'밥을 먹고 싶어요.',        notes:'используется с глаголом' },
  { id:'g2',  type:'grammar', text:'-(으)러 가다',        translation:'идти, чтобы...',       level:'1급', topic:'цель движения',       example:'밥을 먹으러 가요.',        notes:'цель движения' },
  { id:'g3',  type:'grammar', text:'-지만',              translation:'но, хотя',             level:'1급', topic:'противопоставление',  example:'바쁘지만 행복해요.',       notes:'противопоставление' },
  { id:'g4',  type:'grammar', text:'-아/어서',            translation:'поэтому / и затем',    level:'1급', topic:'причина',             example:'피곤해서 쉬어요.',         notes:'причина или последовательность' },
  { id:'g5',  type:'grammar', text:'-(으)면',             translation:'если, когда',          level:'1급', topic:'условие',             example:'시간이 있으면 가요.',      notes:'условие' },
  { id:'g6',  type:'grammar', text:'-아/어도 되다',       translation:'можно...',             level:'2급', topic:'разрешение',          example:'들어가도 돼요?',           notes:'разрешение' },
  { id:'g7',  type:'grammar', text:'-고 있다',            translation:'сейчас делаю...',      level:'1급', topic:'процесс',             example:'공부하고 있어요.',         notes:'настоящее длительное' },
  { id:'g8',  type:'grammar', text:'-ㄹ/을 거예요',       translation:'буду делать...',       level:'2급', topic:'будущее',             example:'여행할 거예요.',           notes:'будущее время' },
  { id:'g9',  type:'grammar', text:'-는 것을 좋아하다',   translation:'любить делать...',     level:'2급', topic:'предпочтения',        example:'요리하는 것을 좋아해요.', notes:'хобби и предпочтения' },
  { id:'g10', type:'grammar', text:'-기 전에',            translation:'до того как...',       level:'2급', topic:'время',               example:'자기 전에 씻어요.',        notes:'последовательность действий' },
]
