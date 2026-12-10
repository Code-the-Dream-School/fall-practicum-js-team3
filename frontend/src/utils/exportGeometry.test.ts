import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Block } from '../types/project';
import { buildExportGroup, toPrintSpace } from './exportGeometry';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';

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

// Size and corners of everything in the group, measured from the real vertices.
function boundsOf(group: THREE.Group) {
    const box = new THREE.Box3().setFromObject(group, true);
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

    it.each([
        ['cube', [1, 1, 1]],
        ['sphere', [1.2, 1.2, 1.2]],
        ['cylinder', [1, 1.2, 1]],
        ['cone', [1.2, 1.2, 1.2]],
        ['pyramid', [1.4, 1.2, 1.4]],
        ['torus', [1.1, 1.1, 0.3]],
    ] as const)('gives a %s its expected size', (type, [x, y, z]) => {
        const { size } = boundsOf(buildExportGroup([makeBlock({ type })]));

        expect(size.x).toBeCloseTo(x, 4);
        expect(size.y).toBeCloseTo(y, 4);
        expect(size.z).toBeCloseTo(z, 4);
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

describe('toPrintSpace', () => {
    const printed = (blocks: Block[]) => boundsOf(toPrintSpace(buildExportGroup(blocks)));

    it('makes a 1-unit cube 10 mm wide and sits it on the bed', () => {
        const { box, size } = printed([makeBlock()]);

        expect(size.x).toBeCloseTo(10, 4);
        expect(size.y).toBeCloseTo(10, 4);
        expect(size.z).toBeCloseTo(10, 4);
        expect(box.min.z).toBeCloseTo(0, 4);
    });

    it('turns the height of a shape into the Z axis', () => {
        const { size } = printed([makeBlock({ type: 'cylinder' })]);

        expect(size.z).toBeCloseTo(12, 4);
        expect(size.x).toBeCloseTo(10, 4);
        expect(size.y).toBeCloseTo(10, 4);
    });

    it('scales a bigger shape up too', () => {
        const { size } = printed([makeBlock({ scale: 2 })]);

        expect(size.x).toBeCloseTo(20, 4);
    });

    it('keeps the distance between shapes', () => {
        const { size } = printed([
            makeBlock({ id: 1, position: { x: 0, y: 0, z: 0 } }),
            makeBlock({ id: 2, position: { x: 3, y: 0, z: 0 } }),
        ]);

        expect(size.x).toBeCloseTo(40, 4);
    });

    it('reads rotation as radians', () => {
        // A cube turned 45 degrees about the vertical axis is about 14.14 mm across (b/c 10 x the square root of 2).
        const { size } = printed([makeBlock({ rotation: { x: 0, y: Math.PI / 4, z: 0 } })]);

        expect(size.x).toBeCloseTo(14.142, 2);
    });

    it('lowers a tilted shape so its lowest point is exactly 0', () => {
        const { box } = printed([makeBlock({ rotation: { x: Math.PI / 4, y: 0, z: 0 } })]);

        expect(box.min.z).toBeCloseTo(0, 4);
    });

    it('lowers a tilted sphere so its real lowest point is exactly 0', () => {
        const { box } = printed([makeBlock({ type: 'sphere', rotation: { x: Math.PI / 4, y: 0, z: 0 } })]);

        expect(box.min.z).toBeCloseTo(0, 4);
    });

    it('handles an empty design without bad numbers', () => {
        const group = toPrintSpace(buildExportGroup([]));

        expect(Number.isFinite(group.position.z)).toBe(true);
    });
});

describe('STL generation', () => {
    // Binary STL: an 80-byte header, a 4-byte triangle count, then 50 bytes per triangle.
    const exportBinary = (blocks: Block[]) =>
        new STLExporter().parse(toPrintSpace(buildExportGroup(blocks)), { binary: true });

    // Smallest and largest x, y and z over every vertex in a binary STL.
    const stlBounds = (stl: DataView) => {
        const min = [Infinity, Infinity, Infinity];
        const max = [-Infinity, -Infinity, -Infinity];
        const triangles = stl.getUint32(80, true);

        for (let i = 0; i < triangles; i++) {
            const start = 84 + i * 50 + 12; // skip the 12-byte normal
            for (let vertex = 0; vertex < 3; vertex++) {
                for (let axis = 0; axis < 3; axis++) {
                    const value = stl.getFloat32(start + vertex * 12 + axis * 4, true);
                    min[axis] = Math.min(min[axis], value);
                    max[axis] = Math.max(max[axis], value);
                }
            }
        }
        return { min, max };
    };

    it('turns a cube into 12 triangles', () => {
        const stl = exportBinary([makeBlock()]);

        expect(stl.getUint32(80, true)).toBe(12);
        expect(stl.byteLength).toBe(84 + 12 * 50);
    });

    it('writes every shape of the design into one file', () => {
        const one = exportBinary([makeBlock({ id: 1 })]);
        const two = exportBinary([
            makeBlock({ id: 1 }),
            makeBlock({ id: 2, position: { x: 3, y: 0, z: 0 } }),
        ]);

        expect(two.getUint32(80, true)).toBe(one.getUint32(80, true) * 2);
    });

    it('writes the size and position into the vertices', () => {
        const { min, max } = stlBounds(
            exportBinary([makeBlock({ position: { x: 3, y: 0, z: 0 }, scale: 2 })]),
        );

        expect(min[0]).toBeCloseTo(20, 3);
        expect(max[0]).toBeCloseTo(40, 3);
        expect(min[1]).toBeCloseTo(-10, 3);
        expect(max[1]).toBeCloseTo(10, 3);
        expect(min[2]).toBeCloseTo(0, 3);
        expect(max[2]).toBeCloseTo(20, 3);
    });

    it('writes the rotation into the vertices', () => {
        const { min, max } = stlBounds(
            exportBinary([makeBlock({ rotation: { x: 0, y: Math.PI / 4, z: 0 } })]),
        );

        expect(max[0]).toBeCloseTo(7.071, 2);
        expect(min[0]).toBeCloseTo(-7.071, 2);
        expect(min[2]).toBeCloseTo(0, 3);
        expect(max[2]).toBeCloseTo(10, 3);
    });
});