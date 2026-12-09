import { describe, expect, it } from "vitest";
import type { Block } from '../types/project';
import { createStlBlob, toStlFileName } from './exportStl';

function makeBlock(overrides: Partial<Block> = {}): Block {
    return {
        id: 1,
        type: 'cube',
        color: '#0ea5e9',
        position: { x: 0, y: 0, z: 0 },
        scale: 1,
        rotation: { x: 0, y: 0, z: 0 },
        ...overrides,
    };
}

describe('toStlFileName', () => {
    it('adds .stl and replaces spaces and illegal characters', () => {
        expect(toStlFileName('My Robot/1')).toBe('My-Robot-1.stl');
    });
    it('uses the fallback name when the name is empty', () => {
        expect(toStlFileName('   ')).toBe('blockcad-model.stl');
    });

    it('does not add .stl twice', () => {
        expect(toStlFileName('robot.STL')).toBe('robot.stl');
    });

    it('uses the fallback when only illegal characters are left', () => {
        expect(toStlFileName('???')).toBe('blockcad-model.stl');
    });

});

describe('createStlBlob', () => {
    it('makes a binary STL blob for one cube', () => {
        const blob = createStlBlob([makeBlock()]);

        expect(blob.type).toBe('model/stl');
        expect(blob.size).toBe(684); // 84 + 12 triangles x 50
    });

    it('throws when the design has no shapes', () => {
        expect(() => createStlBlob([])).toThrow('no shapes');
    });

    it('throws for an unknown shape type', () => {
        expect(() => createStlBlob([makeBlock({ type: 'star' as Block['type'] })])).toThrow('Unknown shape type');
    });

    it('does not change the blocks', () => {
        const blocks = [makeBlock(), makeBlock({ id: 2, type: 'torus', rotation: { x: 1, y: 0, z: 0 } })];
        const before = structuredClone(blocks);

        createStlBlob(blocks);

        expect(blocks).toEqual(before);
    });
});