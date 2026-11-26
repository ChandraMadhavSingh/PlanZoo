const { execSync } = require('child_process');

const port = process.argv[2] || process.env.PORT || '4000';

function freePort(p) {
  try {
    if (process.platform === 'win32') {
      const output = execSync(`netstat -ano | findstr :${p}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      const lines = output.trim().split('\n');
      const myPid = process.pid.toString();
      const pidsToKill = new Set();

      for (const line of lines) {
        if (line.includes('LISTENING')) {
          const parts = line.trim().split(/\s+/);
          const pid = parts[parts.length - 1];
          if (pid && pid !== '0' && pid !== myPid) {
            pidsToKill.add(pid);
          }
        }
      }

      for (const pid of pidsToKill) {
        try {
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
          console.log(`[free-port] Stopped lingering process on port ${p} (PID: ${pid})`);
        } catch {
          // ignore if process already terminated
        }
      }
    } else {
      execSync(`lsof -ti :${p} | xargs kill -9`, { stdio: 'ignore' });
    }
  } catch {
    // Port is already free
  }
}

freePort(port);
