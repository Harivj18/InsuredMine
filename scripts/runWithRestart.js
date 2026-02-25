const { spawn } = require('child_process');
const path = require('path');

const serverPath = path.join(__dirname, '..', 'server.js');

function run() {
  const child = spawn(process.execPath, [serverPath], {
    stdio: 'inherit',
    env: process.env,
    cwd: path.join(__dirname, '..')
  });
  child.on('exit', (code, signal) => {
    console.log(`Server exited (code=${code}, signal=${signal}). Restarting in 2s...`);
    setTimeout(run, 2000);
  });
}

run();
