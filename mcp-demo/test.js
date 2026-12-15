// 서버를 띄워 도구 3개를 한 번씩 불러 보는 확인용 스크립트: npm test
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'test', version: '1.0.0' });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [new URL('./server.js', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')] }));
console.log('도구:', (await client.listTools()).tools.map((t) => t.name).join(', '));
for (const [name, args] of [
  ['ktx_timetable', { from: '서울', to: '부산', date: '2026-12-19' }],
  ['find_benefits', { situation: '첫째가 1월에 태어나요' }],
  ['service_guide', { task: '약봉투 사진으로 약 정보를 알고 싶어요' }],
]) {
  const r = await client.callTool({ name, arguments: args });
  console.log(`\n▶ ${name}\n${r.content[0].text}`);
}
await client.close();
