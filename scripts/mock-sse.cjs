const http = require('http');
// Minimal OpenAI-compatible SSE mock on :9899
const srv = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const chunks = ['Hello', ' from', ' X-Chat', ' stream', '!'];
    chunks.forEach((c, i) =>
      setTimeout(() => {
        res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: c } }] }) + '\n\n');
        if (i === chunks.length - 1) {
          res.write('data: [DONE]\n\n');
          res.end();
        }
      }, i * 60)
    );
  });
});
srv.listen(9899, () => console.log('MOCK_UP'));
