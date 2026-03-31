import { spawn, ChildProcess, execSync } from "child_process";
import { Formatter } from "./formatter";

export interface RunnerOptions {
  command: string;
  signal: NodeJS.Signals;
  killTimeout: number;
  clear: boolean;
  formatter: Formatter;
}

export class Runner {
  private child: ChildProcess | null = null;
  private command: string;
  private signal: NodeJS.Signals;
  private killTimeout: number;
  private clear: boolean;
  private fmt: Formatter;
  private _running = false;

  constructor(options: RunnerOptions) {
    this.command = options.command;
    this.signal = options.signal;
    this.clear = options.clear;
    this.killTimeout = options.killTimeout;
    this.fmt = options.formatter;
  }

  get running(): boolean {
    return this._running;
  }

  start(): void {
    if (this.clear) this.fmt.clearScreen();

    this.fmt.starting(this.command);

    const isWin = process.platform === "win32";
    const shell = isWin ? "cmd" : "/bin/sh";
    const shellFlag = isWin ? "/c" : "-c";

    this.child = spawn(shell, [shellFlag, this.command], {
      stdio: "inherit",
      env: { ...process.env },
      detached: !isWin,
    });

    this._running = true;

    this.child.on("exit", (code, signal) => {
      this._running = false;
      if (code !== null && code !== 0) {
        this.fmt.crashed(code, signal);
      }
    });

    this.child.on("error", (err) => {
      this._running = false;
      this.fmt.crashed(null, err.message);
    });
  }

  async stop(): Promise<void> {
    if (!this.child || !this._running) return;

    return new Promise<void>((resolve) => {
      const child = this.child!;

      const forceKillTimer = setTimeout(() => {
        try {
          if (child.pid) {
            // Force kill the process group
            if (process.platform !== "win32") {
              try { process.kill(-child.pid, "SIGKILL"); } catch {}
            }
            try { child.kill("SIGKILL"); } catch {}
          }
        } catch {}
        resolve();
      }, this.killTimeout);

      child.on("exit", () => {
        clearTimeout(forceKillTimer);
        resolve();
      });

      try {
        if (child.pid && process.platform !== "win32") {
          // Kill the entire process group
          process.kill(-child.pid, this.signal);
        } else {
          child.kill(this.signal);
        }
      } catch {
        clearTimeout(forceKillTimer);
        resolve();
      }
    });
  }

  async restart(file: string, count: number): Promise<void> {
    this.fmt.restarting(file, count);
    await this.stop();
    this.start();
  }
}
