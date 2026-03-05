import { describe, it, expect } from 'vitest';
import { HTMLToVueConverter } from '../src/converter';
import type { ConvertOptions } from '../src/types';

describe('HTMLToVueConverter', () => {
  const defaultOptions: ConvertOptions = {
    typescript: true,
    elementPlus: true,
    prettier: false,
  };

  describe('convert', () => {
    it('should convert basic HTML to Vue SFC', () => {
      const html = `
        <div class="container">
          <h1>Hello World</h1>
          <p>This is a paragraph.</p>
        </div>
      `;
      
      const converter = new HTMLToVueConverter(defaultOptions);
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.content).toContain('<template>');
      expect(result.content).toContain('<script');
      expect(result.content).toContain('lang="ts"');
      expect(result.content).toContain('</template>');
      expect(result.content).toContain('</script>');
    });

    it('should generate component name from file name', () => {
      const html = '<div>Test</div>';
      
      const converter = new HTMLToVueConverter(defaultOptions);
      const result = converter.convert(html, 'MyComponent.html', 'MyComponent.vue');
      
      expect(result.content).toContain("name: 'MyComponent'");
    });

    it('should convert inline event handlers', () => {
      const html = `
        <button onclick="handleClick()">Click</button>
        <input onchange="handleChange()">
      `;
      
      const converter = new HTMLToVueConverter(defaultOptions);
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.content).toContain('@click');
      expect(result.content).toContain('@change');
    });

    it('should extract and convert styles', () => {
      const html = `
        <html>
          <head>
            <style>
              .container { padding: 20px; }
            </style>
          </head>
          <body>
            <div class="container">Test</div>
          </body>
        </html>
      `;
      
      const converter = new HTMLToVueConverter(defaultOptions);
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.content).toContain('<style');
      expect(result.content).toContain('.container');
    });

    it('should convert element IDs to refs', () => {
      const html = `
        <div id="main">
          <input id="username">
        </div>
      `;
      
      const converter = new HTMLToVueConverter(defaultOptions);
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.content).toContain('ref="main"');
      expect(result.content).toContain('ref="username"');
    });

    it('should include TypeScript imports', () => {
      const html = '<div>Test</div>';
      
      const converter = new HTMLToVueConverter({ ...defaultOptions, typescript: true });
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.content).toContain("import { defineComponent");
    });

    it('should not include TypeScript when disabled', () => {
      const html = '<div>Test</div>';
      
      const converter = new HTMLToVueConverter({ ...defaultOptions, typescript: false });
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.content).not.toContain('lang="ts"');
    });
  });

  describe('Element Plus integration', () => {
    it('should detect Element Plus components when enabled', () => {
      const html = `
        <el-button type="primary">Click</el-button>
        <el-input v-model="value"></el-input>
      `;
      
      const converter = new HTMLToVueConverter({ ...defaultOptions, elementPlus: true });
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.elementPlusComponents.length).toBeGreaterThan(0);
      expect(result.elementPlusComponents.some(c => c.tag === 'el-button')).toBe(true);
      expect(result.elementPlusComponents.some(c => c.tag === 'el-input')).toBe(true);
    });

    it('should not convert to Element Plus when disabled', () => {
      const html = `
        <button>Click</button>
        <input type="text">
      `;
      
      const converter = new HTMLToVueConverter({ ...defaultOptions, elementPlus: false });
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(result.content).toContain('<button>');
      expect(result.content).toContain('<input');
    });
  });

  describe('error handling', () => {
    it('should return warnings array', () => {
      const html = '<div>Test</div>';
      
      const converter = new HTMLToVueConverter(defaultOptions);
      const result = converter.convert(html, 'test.html', 'test.vue');
      
      expect(Array.isArray(result.warnings)).toBe(true);
      expect(Array.isArray(result.errors)).toBe(true);
    });
  });
});
