const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const GRAY = "\x1b[90m";

export type LogLevel = "quiet" | "normal" | "verbose";

export class Formatter {
  private level: LogLevel;

  constructor(level: LogLevel = "normal") {
    this.level = level;
  }

  private color(c: string, text: string): string {
    return `${c}${text}${RESET}`;
  }

  private prefix(): string {
    const now = new Date();
    const ts = now.toLocaleTimeString("en-US", { hour12: false });
    return this.color(DIM, `[${ts}]`);
  }

  watching(paths: string[]): void {
    if (this.level === "quiet") return;
    console.log(`${this.prefix()} ${this.color(CYAN, BOLD + "hotreload")} ${this.color(DIM, "watching:")} ${paths.join(", ")}`);
  }

  watchingFiles(files: string[]): void {
    if (this.level !== "verbose") return;
    for (const f of files) {
      console.log(`${this.prefix()} ${this.color(DIM, "  + " + f)}`);
    }
  }

  starting(cmd: string): void {
    if (this.level === "quiet") return;
    console.log(`${this.prefix()} ${this.color(GREEN, "starting")} ${this.color(DIM, cmd)}`);
  }

  restarting(file: string, count: number): void {
    if (this.level === "quiet") return;
    console.log(`${this.prefix()} ${this.color(YELLOW, "restarting")} ${this.color(DIM, `due to: ${file}`)} ${this.color(GRAY, `(#${count})`)}`);
  }

  crashed(code: number | null, signal: string | null): void {
    const reason = signal ? `signal ${signal}` : `exit code ${code}`;
    console.log(`${this.prefix()} ${this.color(RED, "crashed")} ${this.color(DIM, reason)}`);
  }

  stopped(): void {
    if (this.level === "quiet") return;
    console.log(`${this.prefix()} ${this.color(YELLOW, "stopped")}`);
  }

  info(msg: string): void {
    if (this.level === "quiet") return;
    console.log(`${this.prefix()} ${this.color(CYAN, msg)}`);
  }

  uptime(startTime: number): string {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    if (elapsed < 60) return `${elapsed}s`;
    if (elapsed < 3600) return `${Math.floor(elapsed / 60)}m${elapsed % 60}s`;
    return `${Math.floor(elapsed / 3600)}h${Math.floor((elapsed % 3600) / 60)}m`;
  }

  shutdown(restartCount: number, startTime: number): void {
    console.log(
      `${this.prefix()} ${this.color(CYAN, "shutting down")} ${this.color(DIM, `${restartCount} restarts, uptime ${this.uptime(startTime)}`)}`
    );
  }

  clearScreen(): void {
    process.stdout.write("\x1b[2J\x1b[H");
  }
}
