# hotreload

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg) ![License](https://img.shields.io/badge/license-MIT-green.svg) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6.svg)

> Universal hot reload for any process. Like nodemon but for everything.

## Features

- CLI tool
- TypeScript support

## Tech Stack

**Runtime:**
- TypeScript v6.0.2

## Prerequisites

- Node.js >= 18.0.0
- npm or yarn

## Installation

```bash
cd hotreload
npm install
```

Or install globally:

```bash
npm install -g hotreload
```

## Usage

### CLI

```bash
hotreload
```

### Available Scripts

| Script | Command |
|--------|---------|
| `npm run build` | `tsc` |
| `npm run dev` | `tsc --watch` |

## Project Structure

```
├── src
│   ├── filter.ts
│   ├── formatter.ts
│   ├── index.ts
│   ├── runner.ts
│   └── watcher.ts
├── package.json
├── README.md
└── tsconfig.json
```

## License

This project is licensed under the **MIT** license.

## Author

**Zakaria Kone**
