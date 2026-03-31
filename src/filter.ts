import * as path from "path";

const DEFAULT_IGNORE = [
  "node_modules",
  ".git",
  ".hg",
  ".svn",
  "dist",
  "build",
  ".next",
  "__pycache__",
  ".cache",
  ".turbo",
  "coverage",
  ".nyc_output",
  "*.swp",
  "*.swo",
  "*~",
  ".DS_Store",
  "Thumbs.db",
];

export interface FilterOptions {
  extensions?: string[];
  ignore?: string[];
}

export class Filter {
  private extensions: Set<string>;
  private ignorePatterns: string[];

  constructor(options: FilterOptions = {}) {
    this.extensions = new Set(
      (options.extensions || []).map((e) => (e.startsWith(".") ? e : `.${e}`))
    );
    this.ignorePatterns = [...DEFAULT_IGNORE, ...(options.ignore || [])];
  }

  shouldWatch(filePath: string): boolean {
    const basename = path.basename(filePath);
    const ext = path.extname(filePath);
    const parts = filePath.split(path.sep);

    // Check ignore patterns
    for (const pattern of this.ignorePatterns) {
      if (pattern.startsWith("*")) {
        // Glob-like: *.swp
        const suffix = pattern.slice(1);
        if (basename.endsWith(suffix)) return false;
      } else {
        // Directory or exact name match
        if (parts.includes(pattern) || basename === pattern) return false;
      }
    }

    // Check extensions filter
    if (this.extensions.size > 0) {
      if (!ext || !this.extensions.has(ext)) return false;
    }

    return true;
  }

  shouldIgnoreDir(dirName: string): boolean {
    for (const pattern of this.ignorePatterns) {
      if (!pattern.startsWith("*") && dirName === pattern) return true;
    }
    return false;
  }
}
