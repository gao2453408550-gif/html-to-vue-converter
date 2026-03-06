# HTML to Vue Converter

<p align="center">
  <strong>A powerful tool to convert HTML/Vue files to Vue3 + TypeScript + Element Plus components</strong>
</p>

<p align="center">
  <a href="#installation">Installation</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#features">Features</a> •
  <a href="#api">API</a> •
  <a href="#configuration">Configuration</a>
</p>

---

## Overview

**html-to-vue-converter** is a professional code conversion tool designed to help developers quickly migrate traditional HTML pages or legacy Vue components to the modern Vue3 tech stack.

### Why use this tool?

- **Reduce migration costs**: Manually converting large amounts of HTML or Vue2 code is time-consuming and error-prone
- **Maintain code consistency**: Auto-generated code follows Vue3 best practices
- **Improve development efficiency**: Batch process files, focus on business logic instead of repetitive work
- **Learning reference**: Learn Vue3 and TypeScript best practices through conversion results

---

## Features

### Core Features

| Feature | Description |
|---------|-------------|
| HTML → Vue3 SFC | Convert standard HTML files to Vue single-file components |
| Vue Upgrade | Upgrade Vue2/Vue3 components to Vue3 + TypeScript + Element Plus |
| Element Plus Integration | Auto-convert HTML elements to Element Plus components |
| TypeScript Generation | Auto-generate type definitions for Props, Emits, and reactive data |
| CSS → SCSS | Convert CSS to SCSS with variable extraction and nesting |

### Component Mappings

| Original Element | Converted Component |
|------------------|---------------------|
| `<input>` | `<el-input>` |
| `<select>` | `<el-select>` |
| `<button>` | `<el-button>` |
| `<form>` | `<el-form>` |
| `<table>` | `<el-table>` |

---

## Installation

### Requirements

- Node.js >= 18.0.0
- npm >= 9.0.0 or yarn >= 1.22.0

### Install

```bash
# Global installation (recommended)
npm install -g html-to-vue-converter

# Local installation
npm install --save-dev html-to-vue-converter

# Use with npx (no installation needed)
npx html-to-vue-converter convert ./your-file.html
```

### Verify Installation

```bash
html2vue --version
html2vue --help
```

---

## Quick Start

### Convert HTML File

```bash
# Convert single file
html2vue convert page.html

# Convert to specified directory
html2vue convert page.html -o ./src/components

# Batch convert directory
html2vue convert ./pages -o ./src/views
```

### Upgrade Vue File

```bash
# Upgrade single file
html2vue upgrade old-component.vue

# Batch upgrade directory
html2vue upgrade ./src -o ./src-new
```

### CSS to SCSS

```bash
# Convert CSS file
html2vue css-to-scss ./styles.css

# Convert to specified directory
html2vue css-to-scss ./styles.css -o ./scss
```

---

## CLI Commands

### convert

Convert HTML files to Vue3 single-file components.

```bash
html2vue convert <input> [options]
```

| Option | Short | Default | Description |
|--------|-------|---------|-------------|
| `--output` | `-o` | `./output` | Output directory |
| `--typescript` | `-t` | `true` | Use TypeScript |
| `--no-typescript` | - | - | Disable TypeScript |
| `--element-plus` | `-e` | `true` | Auto-import Element Plus |
| `--no-element-plus` | - | - | Disable Element Plus |
| `--prettier` | `-p` | `true` | Format output |
| `--scoped` | `-s` | `true` | Use scoped styles |
| `--scss` | - | `false` | Convert CSS to SCSS |
| `--overwrite` | `-w` | `false` | Overwrite existing files |
| `--verbose` | `-v` | `false` | Show detailed logs |

### upgrade

Upgrade Vue files to Vue3 + TypeScript + Element Plus.

```bash
html2vue upgrade <input> [options]
```

Options are the same as `convert` command.

### css-to-scss

Convert CSS files to SCSS format.

```bash
html2vue css-to-scss <input> [options]
```

| Option | Default | Description |
|--------|---------|-------------|
| `--output` | `-o` | `./output` | Output directory |
| `--extract-variables` | `true` | Extract repeated values as variables |
| `--extract-colors` | `true` | Extract colors as variables |
| `--extract-spacing` | `true` | Extract spacing as variables |
| `--enable-nesting` | `true` | Enable nested rules |
| `--overwrite` | `-w` | `false` | Overwrite existing files |

### info

Analyze Vue file and display detailed information.

```bash
html2vue info <file>
```

---

## API Usage

### Basic Import

```typescript
import {
  convertHTML,
  upgradeVue,
  cssToSCSS,
  batchConvert,
  HTMLToVueConverter,
  VueUpgrader,
  CSSToSCSSConverter,
} from 'html-to-vue-converter';
```

### convertHTML

```typescript
import { convertHTML } from 'html-to-vue-converter';

const html = `
  <form>
    <input type="text" name="username">
    <button type="submit">Submit</button>
  </form>
`;

const result = await convertHTML(html, 'LoginForm.vue', {
  typescript: true,
  elementPlus: true,
});

console.log(result.content);  // Vue SFC content
console.log(result.warnings); // Warnings
```

### upgradeVue

```typescript
import { upgradeVue } from 'html-to-vue-converter';

const vue2Code = `
<template>
  <div>{{ message }}</div>
</template>
<script>
export default {
  data() {
    return { message: 'Hello' }
  }
}
</script>
`;

const result = await upgradeVue(vue2Code, 'MyComponent.vue');
```

### cssToSCSS

```typescript
import { cssToSCSS } from 'html-to-vue-converter';

const css = `
  .container { padding: 16px; }
  .container .header { background: #409eff; }
  .button { background: #409eff; }
`;

const result = cssToSCSS(css, {
  extractVariables: true,
  extractColors: true,
  enableNesting: true,
});

console.log(result.scss);       // SCSS content
console.log(result.variables);  // Extracted variables
```

### Batch Processing

```typescript
import { batchConvert } from 'html-to-vue-converter';

const files = [
  { path: 'page1.html', content: '<html>...</html>' },
  { path: 'page2.html', content: '<html>...</html>' },
];

const result = await batchConvert(files, {
  typescript: true,
  elementPlus: true,
});

console.log(`Success: ${result.successful.length}`);
console.log(`Failed: ${result.failed.length}`);
```

---

## Configuration

Create `html2vue.config.json` in project root:

```json
{
  "outputDir": "./src/components",
  "typescript": true,
  "elementPlus": true,
  "prettier": true,
  "scoped": true,
  "componentMappings": {
    "button": "el-button",
    "input": "el-input",
    "select": "el-select"
  }
}
```

### Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `outputDir` | `string` | `./output` | Output directory |
| `typescript` | `boolean` | `true` | Use TypeScript |
| `elementPlus` | `boolean` | `true` | Auto-import Element Plus |
| `prettier` | `boolean` | `true` | Format output |
| `overwrite` | `boolean` | `false` | Overwrite existing files |
| `verbose` | `boolean` | `false` | Show detailed logs |

### Style Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `scoped` | `boolean` | `true` | Use scoped styles |
| `preprocessLang` | `string` | - | Preprocessor language (scss/less/stylus) |
| `extractVariables` | `boolean` | `true` | Extract CSS variables |
| `enableNesting` | `boolean` | `true` | Enable SCSS nesting |

---

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Development mode
npm run dev

# Run tests
npm test

# Type check
npm run typecheck

# Lint
npm run lint
```

---

## Troubleshooting

### Command not found

```bash
# Ensure global installation
npm install -g html-to-vue-converter

# Or use npx
npx html-to-vue-converter convert ./file.html
```

### Styles missing after conversion

```bash
# Use verbose mode to see warnings
html2vue convert ./file.html -v
```

---

## License

[MIT](LICENSE)

---

## Links

- [中文文档](README.zh.md)
- [GitHub](https://github.com/gao2453408550-gif/html-to-vue-converter)
- [npm](https://www.npmjs.com/package/html-to-vue-converter)

---

<p align="center">
  If this project helps you, please consider giving it a ⭐️ Star!
</p>
