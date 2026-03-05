import { describe, it, expect } from 'vitest';
import { VueUpgrader } from '../src/converter';
import type { ConvertOptions } from '../src/types';

describe('VueUpgrader', () => {
  const defaultOptions: ConvertOptions = {
    typescript: true,
    elementPlus: true,
    prettier: false,
  };

  describe('upgrade', () => {
    it('should upgrade Vue 2 Options API to Vue 3 Composition API', () => {
      const vue2 = `
        <template>
          <div>{{ message }}</div>
          <button @click="increment">Count: {{ count }}</button>
        </template>
        <script>
        export default {
          data() {
            return {
              message: 'Hello',
              count: 0
            }
          },
          methods: {
            increment() {
              this.count++;
            }
          },
          mounted() {
            console.log('mounted');
          }
        }
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue2, 'TestComponent.vue', 'TestComponent.vue');
      
      expect(result.content).toContain('<script setup');
      expect(result.content).toContain('import { ref');
      expect(result.content).toContain('onMounted');
    });

    it('should convert lifecycle hooks', () => {
      const vue2 = `
        <template><div></div></template>
        <script>
        export default {
          created() {
            console.log('created');
          },
          mounted() {
            console.log('mounted');
          },
          destroyed() {
            console.log('destroyed');
          }
        }
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue2, 'Test.vue', 'Test.vue');
      
      expect(result.content).toContain('onCreated');
      expect(result.content).toContain('onMounted');
      expect(result.content).toContain('onUnmounted');
    });

    it('should add TypeScript when enabled', () => {
      const vue = `
        <template><div></div></template>
        <script>
        export default {
          data() {
            return { count: 0 }
          }
        }
        </script>
      `;
      
      const upgrader = new VueUpgrader({ ...defaultOptions, typescript: true });
      const result = upgrader.upgrade(vue, 'Test.vue', 'Test.vue');
      
      expect(result.content).toContain('lang="ts"');
    });

    it('should preserve existing Composition API setup', () => {
      const vue3 = `
        <template><div>{{ count }}</div></template>
        <script setup>
        import { ref } from 'vue';
        const count = ref(0);
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue3, 'Test.vue', 'Test.vue');
      
      expect(result.content).toContain('<script setup');
      expect(result.content).toContain('const count = ref');
    });
  });

  describe('Element UI to Element Plus conversion', () => {
    it('should detect Element UI components', () => {
      const vue = `
        <template>
          <el-button type="primary">Click</el-button>
          <el-input v-model="value"></el-input>
        </template>
        <script>
        export default {
          data() {
            return { value: '' }
          }
        }
        </script>
      `;
      
      const upgrader = new VueUpgrader({ ...defaultOptions, elementPlus: true });
      const result = upgrader.upgrade(vue, 'Test.vue', 'Test.vue');
      
      expect(result.elementPlusComponents.length).toBeGreaterThan(0);
    });

    it('should convert value to model-value', () => {
      const vue = `
        <template>
          <el-input value="test"></el-input>
        </template>
        <script>
        export default {}
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue, 'Test.vue', 'Test.vue');
      
      expect(result.content).toContain('model-value');
    });

    it('should convert deprecated .native modifier', () => {
      const vue = `
        <template>
          <my-component @click.native="handleClick"></my-component>
        </template>
        <script>
        export default {
          methods: {
            handleClick() {}
          }
        }
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue, 'Test.vue', 'Test.vue');
      
      expect(result.content).not.toContain('.native');
      expect(result.warnings.some(w => w.includes('.native'))).toBe(true);
    });
  });

  describe('style upgrades', () => {
    it('should convert deep selectors', () => {
      const vue = `
        <template><div class="a"></div></template>
        <style scoped>
        .a >>> .b { color: red; }
        </style>
        <script>
        export default {}
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue, 'Test.vue', 'Test.vue');
      
      expect(result.content).toContain('::v-deep');
    });
  });

  describe('props and emits', () => {
    it('should convert props to defineProps', () => {
      const vue = `
        <template><div>{{ title }}</div></template>
        <script>
        export default {
          props: {
            title: {
              type: String,
              required: true
            },
            count: {
              type: Number,
              default: 0
            }
          }
        }
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue, 'Test.vue', 'Test.vue');
      
      expect(result.content).toContain('defineProps');
      expect(result.content).toContain('title');
      expect(result.content).toContain('String');
    });

    it('should convert emits to defineEmits', () => {
      const vue = `
        <template><button @click="submit">Submit</button></template>
        <script>
        export default {
          emits: ['submit', 'cancel'],
          methods: {
            submit() {
              this.$emit('submit');
            }
          }
        }
        </script>
      `;
      
      const upgrader = new VueUpgrader(defaultOptions);
      const result = upgrader.upgrade(vue, 'Test.vue', 'Test.vue');
      
      expect(result.content).toContain('defineEmits');
      expect(result.content).toContain("'submit'");
    });
  });
});
