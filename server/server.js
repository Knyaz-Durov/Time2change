const { createServer } = require('node:http');

const host = '127.0.0.1';
const portText = process.env.PORT ?? '3000';
const port = Number(portText);

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function handleRequest(request, response) {
  const pathname = request.url?.split('?', 1)[0];
  if (pathname !== '/health') {
    sendJson(response, 404, { error: 'not_found' });
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    sendJson(response, 405, { error: 'method_not_allowed' });
    return;
  }

  sendJson(response, 200, { status: 'ok' });
}

if (!/^\d+$/.test(portText) || port > 65535) {
  console.error('PORT must be an integer from 0 to 65535.');
  process.exitCode = 1;
} else {
  const server = createServer(handleRequest);
  server.once('error', (error) => {
    console.error(`Server failed to start: ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log(`Time2change server listening at http://${host}:${server.address().port}`);
  });
}
