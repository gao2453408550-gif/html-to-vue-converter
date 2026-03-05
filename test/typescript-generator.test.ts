import { describe, it, expect } from 'vitest';
import { TypeScriptGenerator } from '../src/generator';
import type { VueComponentInfo, PropInfo } from '../src/types';

describe('TypeScriptGenerator', () => {
  const generator = new TypeScriptGenerator();

  describe('generatePropsInterface', () => {
    it('should generate props interface from component info', () => {
      const componentName = 'TestComponent';
      const props: PropInfo[] = [
        { name: 'title', type: 'String', required: true },
        { name: 'count', type: 'Number', required: false, default: '0' },
      ];
      
      const result = generator.generatePropsInterfaceFromInfo(componentName, props);
      
      expect(result).toContain('export interface TestComponentProps');
      expect(result).toContain('title: string');
      expect(result).toContain('count?: number');
    });
  });

  describe('mapToTypeScript', () => {
    it('should map Vue types to TypeScript types', () => {
      const testCases = [
        { vueType: 'String', expected: 'string' },
        { vueType: 'Number', expected: 'number' },
        { vueType: 'Boolean', expected: 'boolean' },
        { vueType: 'Array', expected: 'unknown[]' },
        { vueType: 'Object', expected: 'Record<string, unknown>' },
        { vueType: 'Function', expected: '(...args: unknown[]) => unknown' },
      ];

      testCases.forEach(({ vueType, expected }) => {
        // Access private method through any
        const result = (generator as unknown as Record<string, (t: string) => string>).mapToTypeScript(vueType);
        expect(result).toBe(expected);
      });
    });
  });

  describe('generateDefineProps', () => {
    it('should generate defineProps with types', () => {
      const props: PropInfo[] = [
        { name: 'title', type: 'String', required: true },
        { name: 'count', type: 'Number', default: '0' },
      ];
      
      const result = generator.generateDefineProps('Test', props);
      
      expect(result).toContain('defineProps');
      expect(result).toContain('title');
      expect(result).toContain('PropType<string>');
      expect(result).toContain('PropType<number>');
    });
  });

  describe('generateDefineEmits', () => {
    it('should generate defineEmits with types', () => {
      const emits: VueComponentInfo['emits'] = [
        { name: 'submit' },
        { name: 'change', payload: 'string' },
      ];
      
      const result = generator.generateDefineEmits('Test', emits);
      
      expect(result).toContain('defineEmits');
      expect(result).toContain("e: 'submit'");
      expect(result).toContain("e: 'change'");
    });
  });

  describe('inferInputType', () => {
    it('should infer correct TypeScript types from input types', () => {
      const testCases = [
        { inputType: 'text', expected: 'string' },
        { inputType: 'number', expected: 'number' },
        { inputType: 'checkbox', expected: 'boolean' },
        { inputType: 'email', expected: 'string' },
        { inputType: 'file', expected: 'File | FileList' },
      ];

      testCases.forEach(({ inputType, expected }) => {
        const result = (generator as unknown as Record<string, (t: string) => string>).inferInputType(inputType);
        expect(result).toBe(expected);
      });
    });
  });
});
