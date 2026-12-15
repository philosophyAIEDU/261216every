// 모두의 AI 공공 기능이 MCP로 열린다면 — 시연용 가상 MCP 서버
// 모든 데이터는 data.json 의 가상 예시이며, 실제 정부·통신사 서비스에 연결하지 않습니다.
import { readFileSync } from 'node:fs';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const DATA = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
const TAG = '[가상 데이터 · 시연용]';
const reply = (text) => ({ content: [{ type: 'text', text: `${TAG}\n${text}` }] });

const server = new McpServer({ name: 'modu-ai-demo', version: '1.0.0' });

server.registerTool('ktx_timetable', {
  title: 'KTX 시간표 조회 (가상)',
  description: '출발역·도착역·날짜로 KTX 시간표를 조회합니다. 시연용 가상 데이터를 돌려줍니다.',
  inputSchema: { from: z.string().describe('출발역 (예: 서울)'), to: z.string().describe('도착역 (예: 부산)'), date: z.string().describe('날짜 (예: 2026-12-19)') },
}, async ({ from, to, date }) => reply(
  `${date} ${from} → ${to} KTX 시간표\n` +
  DATA.ktx.map((t) => `- ${t.train}  ${t.depart} 출발 → ${t.arrive} 도착`).join('\n') +
  '\n\n예매·결제는 본인 확인이 필요합니다.',
));

server.registerTool('find_benefits', {
  title: '받을 수 있는 혜택 찾기 (가상)',
  description: '상황 설명에서 키워드를 찾아 예시 혜택과 필요 서류를 알려 줍니다. 자격·금액은 판단하지 않습니다.',
  inputSchema: { situation: z.string().describe('상황 설명 (예: 첫째가 1월에 태어나요)') },
}, async ({ situation }) => {
  const s = situation.toLowerCase();
  const hits = DATA.benefits
    .map((b) => ({ b, score: b.keys.filter((k) => s.includes(k)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  if (!hits.length) return reply('상황에 맞는 예시 혜택을 찾지 못했어요. 조금 더 자세히 알려 주세요.');
  return reply(
    hits.map(({ b }, i) => `${i + 1}. ${b.name}\n   필요 서류(예시): ${b.docs.join(', ')}`).join('\n') +
    '\n\n신청은 공식 화면에서 직접 하셔야 합니다. 자격·금액은 공식 기관에서 꼭 확인하세요.',
  );
});

server.registerTool('service_guide', {
  title: '어느 서비스가 맞을까 (가상)',
  description: '하고 싶은 일을 말하면 에이닷올·이음큐브·톡톡박사 중 어디가 맞는지와 부르는 방법을 알려 줍니다 (2026.12.14 발표 기준 요약).',
  inputSchema: { task: z.string().describe('하고 싶은 일 (예: 약봉투 사진으로 약 정보 알기)') },
}, async ({ task }) => {
  const t = task.toLowerCase();
  const ranked = Object.entries(DATA.services)
    .map(([name, v]) => ({ name, how: v.how, score: v.keys.filter((k) => t.includes(k)).length }))
    .sort((a, b) => b.score - a.score);
  if (!ranked[0].score) return reply('세 서비스 모두 답할 수 있어요. 편한 입구를 고르세요.\n' + ranked.map((r) => `- ${r.name}: ${r.how}`).join('\n'));
  return reply(`추천: ${ranked[0].name}\n부르는 방법: ${ranked[0].how}` + (ranked[1].score ? `\n다른 선택: ${ranked[1].name} (${ranked[1].how})` : ''));
});

await server.connect(new StdioServerTransport());
