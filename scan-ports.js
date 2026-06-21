const net = require('net');

const HOST = '192.168.0.10';
const ports = [35000, 23, 2323, 6789, 80, 8080, 50000, 10001, 10002, 10000];

console.log(`Scanning common OBD ports on ${HOST}...`);

async function scan() {
  for (const port of ports) {
    await new Promise((resolve) => {
      const client = new net.Socket();
      client.setTimeout(1000);
      
      client.connect(port, HOST, () => {
        console.log(`\n>>> PORT ${port} IS OPEN! <<<`);
        client.destroy();
        resolve();
      });

      client.on('error', () => {
        client.destroy();
        resolve();
      });

      client.on('timeout', () => {
        client.destroy();
        resolve();
      });
    });
  }
  console.log('Scan complete.');
}

scan();
