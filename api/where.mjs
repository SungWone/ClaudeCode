// 접속한 나라(두 글자)를 알려 준다. Vercel 이 IP 주소로 찾아 준 값을 그대로 돌려줄 뿐, 저장하거나 기록하지 않는다.
export function GET(request) {
  return Response.json({ country: request.headers.get('x-vercel-ip-country') || '' }, { headers: { 'cache-control': 'private, no-store' } });
}
