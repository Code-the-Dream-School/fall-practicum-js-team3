import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Block, BlockType } from '../types/project';
import { buildExportGroup } from './exportGeometry';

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

// Size and corners of everything in the group.
function boundsOf(group: THREE.Group) {
    const box = new THREE.Box3().setFromObject(group);
    return { box, size: box.getSize(new THREE.Vector3()) };
}

describe('buildExportGroup', () => {
    it('returns an empty group when there are no blocks', () => {
        expect(buildExportGroup([]).children).toHaveLength(0);
    });

    it('creates one mesh for every block', () => {
        const group = buildExportGroup([
            makeBlock({ id: 1 }),
            makeBlock({ id: 2, type: 'sphere' }),
            makeBlock({ id: 3, type: 'torus' }),
        ]);

        expect(group.children).toHaveLength(3);
        expect(group.children.every((child) => child instanceof THREE.Mesh)).toBe(true);
    });

    it('builds every shape type with real geometry', () => {
        const types: BlockType[] = ['cube', 'sphere', 'cylinder', 'cone', 'pyramid', 'torus'];

        types.forEach((type) => {
            const { size } = boundsOf(buildExportGroup([makeBlock({ type })]));
            expect(size.x).toBeGreaterThan(0);
            expect(size.y).toBeGreaterThan(0);
            expect(size.z).toBeGreaterThan(0);
        });
    });

    it('puts the bottom of a shape at block.position.y', () => {
        const { box } = boundsOf(buildExportGroup([makeBlock({ position: { x: 0, y: 2, z: 0 } })]));

        expect(box.min.y).toBeCloseTo(2, 5);
        expect(box.max.y).toBeCloseTo(3, 5);
    });

    it('moves a shape to its x and z position', () => {
        const { box } = boundsOf(buildExportGroup([makeBlock({ position: { x: 2, y: 0, z: 3 } })]));

        expect(box.min.x).toBeCloseTo(1.5, 5);
        expect(box.max.x).toBeCloseTo(2.5, 5);
        expect(box.min.z).toBeCloseTo(2.5, 5);
        expect(box.max.z).toBeCloseTo(3.5, 5);
    });

    it('applies the size and keeps the bottom on the grid', () => {
        const { box, size } = boundsOf(buildExportGroup([makeBlock({ scale: 2 })]));

        expect(size.x).toBeCloseTo(2, 5);
        expect(size.y).toBeCloseTo(2, 5);
        expect(size.z).toBeCloseTo(2, 5);
        expect(box.min.y).toBeCloseTo(0, 5);
    });

    it('applies rotation in radians', () => {
        // A cylinder is 1.2 tall and 1 wide. Turned a quarter turn about X, the height lies along z.
        const { size } = boundsOf(
            buildExportGroup([makeBlock({ type: 'cylinder', rotation: { x: Math.PI / 2, y: 0, z: 0 } })]),
        );

        expect(size.y).toBeCloseTo(1, 5);
        expect(size.z).toBeCloseTo(1.2, 5);
    });

    it('combines several shapes into one group', () => {
        const { size } = boundsOf(
            buildExportGroup([
                makeBlock({ id: 1, position: { x: 0, y: 0, z: 0 } }),
                makeBlock({ id: 2, position: { x: 3, y: 0, z: 0 } }),
            ]),
        );

        // Two 1-wide cubes with centers 3 apart span 4 units.
        expect(size.x).toBeCloseTo(4, 5);
    });

    it('does not change the blocks it is given', () => {
        const blocks = [
            makeBlock({ id: 1, scale: 2, rotation: { x: 0.3, y: 0.2, z: 0.1 } }),
            makeBlock({ id: 2, type: 'cone', position: { x: 1, y: 1, z: 1 } }),
        ];
        const before = structuredClone(blocks);

        buildExportGroup(blocks);

        expect(blocks).toEqual(before);
    });
});