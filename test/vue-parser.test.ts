import { describe, it, expect } from 'vitest';
import { VueParser } from '../src/parser';

describe('VueParser', () => {
  const parser = new VueParser();

  describe('parse', () => {
    it('should parse Vue SFC with template and script', () => {
      const vue = `
        <template>
          <div>{{ message }}</div>
        </template>
        <script>
        export default {
          data() {
            return {
              message: 'Hello'
            }
          }
        }
        </script>
        <style scoped>
        div { color: red; }
        </style>
      `;
      
      const result = parser.parse(vue);
      
      expect(result.template).toContain('{{ message }}');
      expect(result.script).toBeDefined();
      expect(result.script?.content).toContain('export default');
      expect(result.styles).toHaveLength(1);
      expect(result.styles[0].scoped).toBe(true);
    });

    it('should parse Vue SFC with script setup', () => {
      const vue = `
        <template>
          <div>{{ message }}</div>
        </template>
        <script setup>
        import { ref } from 'vue';
        const message = ref('Hello');
        </script>
      `;
      
      const result = parser.parse(vue);
      
      expect(result.scriptSetup).toBeDefined();
      expect(result.scriptSetup?.content).toContain('import { ref }');
    });

    it('should parse TypeScript Vue SFC', () => {
      const vue = `
        <template>
          <div>{{ count }}</div>
        </template>
        <script setup lang="ts">
        import { ref } from 'vue';
        const count = ref<number>(0);
        </script>
      `;
      
      const result = parser.parse(vue);
      
      expect(result.scriptSetup?.lang).toBe('ts');
    });

    it('should parse multiple style blocks', () => {
      const vue = `
        <template><div></div></template>
        <style>
        .a { color: red; }
        </style>
        <style scoped>
        .b { color: blue; }
        </style>
        <style lang="scss" module>
        .c { color: green; }
        </style>
      `;
      
      const result = parser.parse(vue);
      
      expect(result.styles).toHaveLength(3);
      expect(result.styles[0].scoped).toBe(false);
      expect(result.styles[1].scoped).toBe(true);
      expect(result.styles[2].lang).toBe('scss');
      expect(result.styles[2].module).toBe(true);
    });
  });

  describe('isOptionsAPI', () => {
    it('should detect Options API', () => {
      const vue = `
        <template><div></div></template>
        <script>
        export default {
          data() { return {}; },
          methods: {}
        }
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.isOptionsAPI(result)).toBe(true);
    });

    it('should not detect Options API in Composition API', () => {
      const vue = `
        <template><div></div></template>
        <script setup>
        import { ref } from 'vue';
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.isOptionsAPI(result)).toBe(false);
    });
  });

  describe('isCompositionAPI', () => {
    it('should detect Composition API with script setup', () => {
      const vue = `
        <template><div></div></template>
        <script setup>
        import { ref } from 'vue';
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.isCompositionAPI(result)).toBe(true);
    });

    it('should detect Composition API with setup function', () => {
      const vue = `
        <template><div></div></template>
        <script>
        import { ref } from 'vue';
        export default {
          setup() {
            return {};
          }
        }
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.isCompositionAPI(result)).toBe(true);
    });
  });

  describe('isTypeScript', () => {
    it('should detect TypeScript', () => {
      const vue = `
        <template><div></div></template>
        <script lang="ts">
        export default {};
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.isTypeScript(result)).toBe(true);
    });

    it('should not detect TypeScript for plain JS', () => {
      const vue = `
        <template><div></div></template>
        <script>
        export default {};
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.isTypeScript(result)).toBe(false);
    });
  });

  describe('detectVueVersion', () => {
    it('should detect Vue 3 with defineComponent', () => {
      const vue = `
        <template><div></div></template>
        <script>
        import { defineComponent } from 'vue';
        export default defineComponent({});
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.detectVueVersion(result)).toBe(3);
    });

    it('should detect Vue 3 with script setup', () => {
      const vue = `
        <template><div></div></template>
        <script setup>
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.detectVueVersion(result)).toBe(3);
    });

    it('should detect Vue 2 with Vue.extend', () => {
      const vue = `
        <template><div></div></template>
        <script>
        import Vue from 'vue';
        export default Vue.extend({});
        </script>
      `;
      
      const result = parser.parse(vue);
      expect(parser.detectVueVersion(result)).toBe(2);
    });
  });

  describe('extractImports', () => {
    it('should extract import statements', () => {
      const vue = `
        <template><div></div></template>
        <script>
        import { ref, reactive } from 'vue';
        import MyComponent from './MyComponent.vue';
        </script>
      `;
      
      const result = parser.parse(vue);
      const imports = parser.extractImports(result);
      
      expect(imports).toHaveLength(2);
      expect(imports[0].source).toBe('vue');
      expect(imports[0].specifiers).toContain('ref');
      expect(imports[0].specifiers).toContain('reactive');
    });
  });

  describe('extractComponentRegistrations', () => {
    it('should extract component registrations', () => {
      const vue = `
        <template><div></div></template>
        <script>
        import MyButton from './MyButton.vue';
        export default {
          components: {
            MyButton
          }
        }
        </script>
      `;
      
      const result = parser.parse(vue);
      const components = parser.extractComponentRegistrations(result);
      
      expect(components).toContain('MyButton');
    });
  });
});
