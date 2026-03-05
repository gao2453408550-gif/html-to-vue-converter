import { describe, it, expect } from 'vitest';
import { CSSToSCSSConverter, cssToSCSS } from '../src/converter/css-to-scss';

describe('CSSToSCSSConverter', () => {
  describe('basic conversion', () => {
    it('should convert simple CSS to SCSS', () => {
      const css = `
        .container {
          width: 100%;
          max-width: 1200px;
        }
      `;
      const result = cssToSCSS(css);
      expect(result.scss).toContain('.container');
      expect(result.scss).toContain('width: 100%');
    });

    it('should preserve CSS comments', () => {
      const css = `
        /* Main container */
        .container {
          padding: 20px;
        }
      `;
      const result = cssToSCSS(css);
      expect(result.scss).toContain('/* Main container */');
    });
  });

  describe('nesting', () => {
    it('should create nested rules for related selectors', () => {
      const css = `
        .card {
          padding: 10px;
        }
        .card-header {
          font-size: 18px;
        }
        .card-body {
          padding: 15px;
        }
        .card-footer {
          text-align: right;
        }
      `;
      const converter = new CSSToSCSSConverter({ enableNesting: true });
      const result = converter.convert(css);
      
      expect(result.scss).toContain('&-header');
      expect(result.scss).toContain('&-body');
      expect(result.scss).toContain('&-footer');
    });

    it('should create nested pseudo-classes', () => {
      const css = `
        .button {
          background: blue;
        }
        .button:hover {
          background: darkblue;
        }
        .button:active {
          background: navy;
        }
        .button:focus {
          outline: none;
        }
      `;
      const converter = new CSSToSCSSConverter({ enableNesting: true });
      const result = converter.convert(css);
      
      expect(result.scss).toContain('&:hover');
      expect(result.scss).toContain('&:active');
      expect(result.scss).toContain('&:focus');
    });

    it('should create nested media queries', () => {
      const css = `
        .container {
          width: 100%;
        }
        @media (max-width: 768px) {
          .container {
            width: 90%;
          }
        }
      `;
      const converter = new CSSToSCSSConverter({ enableNesting: true });
      const result = converter.convert(css);
      
      expect(result.scss).toContain('@media');
      expect(result.scss).toContain('& {');
    });
  });

  describe('variable extraction', () => {
    it('should extract colors as SCSS variables', () => {
      const css = `
        .header {
          background-color: #3b82f6;
          color: #1f2937;
        }
        .button {
          background-color: #3b82f6;
        }
      `;
      const converter = new CSSToSCSSConverter({ 
        extractColors: true,
        extractVariables: true 
      });
      const result = converter.convert(css);
      
      // Should have extracted color variables
      expect(result.variables.length).toBeGreaterThan(0);
      expect(result.scss).toMatch(/\$color-\w+:/);
    });

    it('should extract spacing as SCSS variables', () => {
      const css = `
        .container {
          padding: 16px;
          margin: 24px;
        }
        .section {
          padding: 16px;
        }
      `;
      const converter = new CSSToSCSSConverter({ 
        extractSpacing: true,
        extractVariables: true 
      });
      const result = converter.convert(css);
      
      expect(result.variables.some(v => v.name.includes('spacing') || v.name.includes('padding') || v.name.includes('margin'))).toBe(true);
    });

    it('should replace repeated values with variables', () => {
      const css = `
        .primary {
          color: #3b82f6;
        }
        .secondary {
          color: #3b82f6;
        }
      `;
      const converter = new CSSToSCSSConverter({ extractVariables: true });
      const result = converter.convert(css);
      
      // Should reference the same variable
      const varMatches = result.scss.match(/\$color-\w+/g);
      expect(varMatches).not.toBeNull();
      expect(varMatches!.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('font extraction', () => {
    it('should extract font-family as variables', () => {
      const css = `
        body {
          font-family: 'Helvetica Neue', Arial, sans-serif;
        }
        h1 {
          font-family: 'Helvetica Neue', Arial, sans-serif;
        }
      `;
      const converter = new CSSToSCSSConverter({ extractVariables: true });
      const result = converter.convert(css);
      
      expect(result.variables.some(v => v.name.includes('font'))).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('should handle empty CSS', () => {
      const result = cssToSCSS('');
      expect(result.scss).toBe('');
      expect(result.variables).toHaveLength(0);
    });

    it('should handle CSS with only comments', () => {
      const css = `
        /* This is a comment */
        /* Another comment */
      `;
      const result = cssToSCSS(css);
      expect(result.scss).toContain('/*');
    });

    it('should preserve @keyframes', () => {
      const css = `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .fade {
          animation: fadeIn 0.3s ease;
        }
      `;
      const result = cssToSCSS(css);
      expect(result.scss).toContain('@keyframes fadeIn');
    });

    it('should handle CSS variables (custom properties)', () => {
      const css = `
        :root {
          --primary-color: #3b82f6;
          --spacing: 16px;
        }
        .button {
          background: var(--primary-color);
          padding: var(--spacing);
        }
      `;
      const result = cssToSCSS(css);
      expect(result.scss).toContain('--primary-color');
      expect(result.scss).toContain('var(--primary-color)');
    });
  });

  describe('complex selectors', () => {
    it('should handle multi-class selectors', () => {
      const css = `
        .card.featured {
          border: 2px solid gold;
        }
        .card.large {
          padding: 40px;
        }
      `;
      const converter = new CSSToSCSSConverter({ enableNesting: true });
      const result = converter.convert(css);
      
      expect(result.scss).toContain('&.featured');
      expect(result.scss).toContain('&.large');
    });

    it('should handle child selectors', () => {
      const css = `
        .menu > li {
          display: inline-block;
        }
        .menu > li > a {
          text-decoration: none;
        }
      `;
      const converter = new CSSToSCSSConverter({ enableNesting: true });
      const result = converter.convert(css);
      
      expect(result.scss).toContain('> li');
      expect(result.scss).toContain('> a');
    });

    it('should handle descendant selectors', () => {
      const css = `
        .card {
          border: 1px solid #ddd;
        }
        .card .title {
          font-size: 20px;
        }
        .card .content {
          padding: 10px;
        }
      `;
      const converter = new CSSToSCSSConverter({ enableNesting: true });
      const result = converter.convert(css);
      
      expect(result.scss).toContain('.title');
      expect(result.scss).toContain('.content');
    });
  });

  describe('media queries', () => {
    it('should handle multiple media queries', () => {
      const css = `
        .container {
          width: 100%;
        }
        @media (min-width: 768px) {
          .container {
            width: 750px;
          }
        }
        @media (min-width: 992px) {
          .container {
            width: 970px;
          }
        }
      `;
      const converter = new CSSToSCSSConverter({ enableNesting: true });
      const result = converter.convert(css);
      
      const mediaCount = (result.scss.match(/@media/g) || []).length;
      expect(mediaCount).toBe(2);
    });
  });
});
