# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-15

### Added

#### Core Features
- ✨ HTML to Vue3 SFC conversion
  - Parse HTML files and convert to Vue3 single file components
  - Automatic template structure extraction
  - Inline style to `<style scoped>` conversion
  - Inline script to `<script setup>` conversion

- ✨ Vue file upgrade functionality
  - Vue2 to Vue3 migration support
  - Options API to Composition API conversion
  - Vue2 lifecycle hooks to Vue3 hooks mapping
  - Automatic TypeScript type generation

- ✨ Element Plus integration
  - Auto-detect HTML elements and convert to Element Plus components
  - Smart component mapping (input → el-input, button → el-button, etc.)
  - Auto-import Element Plus components
  - Icon component conversion

- ✨ TypeScript support
  - Auto-generate Props interfaces
  - Auto-generate Emits interfaces
  - Reactive data type inference
  - Strict type checking support

#### CSS to SCSS Conversion (New!)
- 🎨 Convert CSS to SCSS format
  - Automatic variable extraction for colors and spacing
  - Nested rule generation
  - Pseudo-class nesting (&:hover, &:active, etc.)
  - Media query nesting support
  - Comment preservation

#### CLI Commands
- `html2vue convert` - Convert HTML files to Vue3 SFC
- `html2vue upgrade` - Upgrade Vue files to Vue3 + TypeScript + Element Plus
- `html2vue info` - Analyze Vue file structure
- `html2vue css-to-scss` - Convert CSS files to SCSS format
- `html2vue init` - Generate configuration file

#### API
- Programmatic API for integration
  - `convertHTML()` - Quick HTML conversion
  - `upgradeVue()` - Quick Vue upgrade
  - `cssToSCSS()` - Quick CSS to SCSS conversion
  - `batchConvert()` - Batch file processing
  - `batchUpgrade()` - Batch Vue upgrade

### Documentation
- 📚 Chinese documentation (README.zh.md)
- 📚 API documentation
- 📚 CLI command reference
- 📚 Configuration guide
- 📚 Troubleshooting guide

### Testing
- ✅ Unit tests for HTML parser
- ✅ Unit tests for Vue parser
- ✅ Unit tests for HTML to Vue converter
- ✅ Unit tests for Vue upgrader
- ✅ Unit tests for TypeScript generator
- ✅ Unit tests for CSS to SCSS converter

---

## Future Plans

### [1.1.0] - Planned
- [ ] Support for Less and Stylus preprocessing
- [ ] Vue 2.7 Composition API migration
- [ ] Custom component mapping configuration UI
- [ ] VS Code extension
- [ ] Online playground

### [1.2.0] - Planned
- [ ] AI-assisted code conversion
- [ ] Automatic test generation
- [ ] Performance optimization for large projects
- [ ] Plugin system for custom converters

---

## Version History

| Version | Date | Description |
|---------|------|-------------|
| 1.0.0 | 2024-01-15 | Initial release with core features |

---

[1.0.0]: https://github.com/your-username/html-to-vue-converter/releases/tag/v1.0.0
