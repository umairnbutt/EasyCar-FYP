const net = require('net');

const HOST = '192.168.0.10';
const PORT = 35000;

console.log(`Connecting to OBD adapter at ${HOST}:${PORT}...`);

const client = new net.Socket();
let buffer = '';

client.connect(PORT, HOST, () => {
  console.log('TCP CONNECTED! Sending ATZ (reset)...');
  client.write('ATZ\r');
});

client.on('data', (data) => {
  const str = data.toString('ascii');
  buffer += str;
  console.log(`RAW RESPONSE: "${str.replace(/\r/g, '\\r').replace(/\n/g, '\\n')}"`);
  
  if (buffer.includes('>')) {
    console.log(`FULL RESPONSE: "${buffer.trim()}"`);
    buffer = '';
    
    // After ATZ, send a test PID command for RPM
    setTimeout(() => {
      console.log('\nSending 010C (RPM request)...');
      client.write('010C\r');
      
      // After RPM, try engine temp
      setTimeout(() => {
        if (buffer.includes('>')) {
          console.log(`RPM RESPONSE: "${buffer.trim()}"`);
          buffer = '';
        }
        console.log('\nSending 0105 (Engine Temp)...');
        client.write('0105\r');
        
        setTimeout(() => {
          console.log(`TEMP RESPONSE: "${buffer.trim()}"`);
          console.log('\nDONE! OBD adapter is working.');
          client.destroy();
        }, 3000);
      }, 3000);
    }, 2000);
  }
});

client.on('error', (err) => {
  console.error('CONNECTION ERROR:', err.message);
});

client.on('close', () => {
  console.log('Connection closed.');
  process.exit(0);
});

// Timeout after 15 seconds
setTimeout(() => {
  console.log('TIMEOUT - no full response received. Buffer so far:', buffer);
  client.destroy();
  process.exit(1);
}, 15000);
