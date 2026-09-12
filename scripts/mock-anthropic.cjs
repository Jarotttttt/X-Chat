const http = require('http');
// Minimal Anthropic-Messages SSE mock on :9898
const srv = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const parsed = JSON.parse(body);
    // Echo back how many messages we received so we can assert turn collapsing
    const n = parsed.messages.length;
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const events = [
      { type: 'message_start' },
      { type: 'content_block_delta', delta: { text: `ANTHROPIC_OK msgs=${n}` } },
      { type: 'message_delta' },
    ];
    events.forEach((e, i) =>
      setTimeout(() => {
        res.write('data: ' + JSON.stringify(e) + '\n\n');
        if (i === events.length - 1) {
          res.write('data: [DONE]\n\n');
          res.end();
        }
      }, i * 40)
    );
  });
});
srv.listen(9898, () => console.log('MOCK_ANTHROPIC_UP'));
