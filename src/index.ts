#!/usr/bin/env node

import { Watcher } from "./watcher";
import { Runner } from "./runner";
import { Filter } from "./filter";
import { Formatter, LogLevel } from "./formatter";

interface CLIOptions {
  command: string;
  watch: string[];
  ext: string[];
  ignore: string[];
  delay: number;
  signal: NodeJS.Signals;
  clear: boolean;
  logLevel: LogLevel;
}

function parseArgs(argv: string[]): CLIOptions {
  const args = argv.slice(2);
  const options: CLIOptions = {
    command: "",
    watch: ["."],
    ext: [],
    ignore: [],
    delay: 300,
    signal: "SIGTERM",
    clear: false,
    logLevel: "normal",
  };

  let i = 0;
  while (i < args.length) {
    const arg = args[i];

    if (arg === "--watch" || arg === "-w") {
      i++;
      if (i < args.length) options.watch = args[i].split(",");
    } else if (arg === "--ext" || arg === "-e") {
      i++;
      if (i < args.length) options.ext = args[i].split(",").map((s) => s.trim());
    } else if (arg === "--ignore" || arg === "-i") {
      i++;
      if (i < args.length) options.ignore = args[i].split(",").map((s) => s.trim());
    } else if (arg === "--delay" || arg === "-d") {
      i++;
      if (i < args.length) options.delay = parseInt(args[i], 10) || 300;
    } else if (arg === "--signal" || arg === "-s") {
      i++;
      if (i < args.length) options.signal = args[i].toUpperCase() as NodeJS.Signals;
    } else if (arg === "--clear" || arg === "-c") {
      options.clear = true;
    } else if (arg === "--quiet" || arg === "-q") {
      options.logLevel = "quiet";
    } else if (arg === "--verbose" || arg === "-V") {
      options.logLevel = "verbose";
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    } else if (arg === "--version" || arg === "-v") {
      console.log("hotreload v1.0.0");
      process.exit(0);
    } else if (!arg.startsWith("-") && !options.command) {
      options.command = arg;
    }
    i++;
  }

  if (!options.command) {
    console.error("Error: no command specified.\n");
    printHelp();
    process.exit(1);
  }

  return options;
}

function printHelp(): void {
  console.log(`
\x1b[1mhotreload\x1b[0m - Universal hot reload for any process

\x1b[33mUSAGE:\x1b[0m
  hotreload <command> [options]

\x1b[33mEXAMPLES:\x1b[0m
  hotreload "python app.py"
  hotreload "go run main.go" --ext go
  hotreload "npm start" --watch src
  hotreload "cargo run" --ignore target,dist
  hotreload "node server.js" --delay 500
  hotreload "python app.py" --signal SIGTERM

\x1b[33mOPTIONS:\x1b[0m
  -w, --watch <dirs>     Directories to watch (comma-separated) [default: .]
  -e, --ext <exts>       File extensions to watch (comma-separated)
  -i, --ignore <names>   Patterns to ignore (comma-separated)
  -d, --delay <ms>       Debounce delay in ms [default: 300]
  -s, --signal <signal>  Kill signal [default: SIGTERM]
  -c, --clear            Clear terminal on restart
  -q, --quiet            Minimal output
  -V, --verbose          Show watched directories
  -h, --help             Show this help
  -v, --version          Show version
`);
}

function main(): void {
  const options = parseArgs(process.argv);
  const fmt = new Formatter(options.logLevel);
  const startTime = Date.now();
  let restartCount = 0;

  const filter = new Filter({
    extensions: options.ext,
    ignore: options.ignore,
  });

  const runner = new Runner({
    command: options.command,
    signal: options.signal,
    killTimeout: 5000,
    clear: options.clear,
    formatter: fmt,
  });

  const watcher = new Watcher({
    paths: options.watch,
    filter,
    delay: options.delay,
    onChange: async (filePath: string) => {
      restartCount++;
      await runner.restart(filePath, restartCount);
    },
  });

  // Start watching
  const watchedDirs = watcher.start();
  fmt.watching(options.watch);
  fmt.watchingFiles(watchedDirs);

  // Start the process
  runner.start();

  // Graceful shutdown
  const shutdown = async () => {
    fmt.shutdown(restartCount, startTime);
    watcher.stop();
    await runner.stop();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main();
