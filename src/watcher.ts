import * as fs from "fs";
import * as path from "path";
import { Filter } from "./filter";

export interface WatcherOptions {
  paths: string[];
  filter: Filter;
  delay: number;
  onChange: (filePath: string) => void;
}

export class Watcher {
  private watchers: fs.FSWatcher[] = [];
  private paths: string[];
  private filter: Filter;
  private delay: number;
  private onChange: (filePath: string) => void;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private watchedDirs: string[] = [];

  constructor(options: WatcherOptions) {
    this.paths = options.paths;
    this.filter = options.filter;
    this.delay = options.delay;
    this.onChange = options.onChange;
  }

  start(): string[] {
    for (const watchPath of this.paths) {
      const resolved = path.resolve(watchPath);
      this.watchDir(resolved);
    }
    return this.watchedDirs;
  }

  private watchDir(dir: string): void {
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return;

    const basename = path.basename(dir);
    if (this.filter.shouldIgnoreDir(basename) && dir !== path.resolve(this.paths[0])) return;

    this.watchedDirs.push(dir);

    try {
      const watcher = fs.watch(dir, { persistent: true }, (eventType, filename) => {
        if (!filename) return;
        const fullPath = path.join(dir, filename);

        if (!this.filter.shouldWatch(fullPath)) return;

        // Debounce
        if (this.debounceTimer) clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.onChange(fullPath);

          // Check if new directories were created
          try {
            if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
              this.watchDir(fullPath);
            }
          } catch {}
        }, this.delay);
      });

      this.watchers.push(watcher);
    } catch {}

    // Recurse into subdirectories
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory() && !this.filter.shouldIgnoreDir(entry.name)) {
          this.watchDir(path.join(dir, entry.name));
        }
      }
    } catch {}
  }

  stop(): void {
    for (const w of this.watchers) {
      try { w.close(); } catch {}
    }
    this.watchers = [];
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
  }
}
