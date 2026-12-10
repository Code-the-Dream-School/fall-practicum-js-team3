import * as THREE from 'three';
import type { Block } from '../types/project';
import { createGeometry, placeMesh } from './blockGeometry';

// Build one group with every shape of the design, placed exactly as in the viewport.
// It only reads the blocks, so the design in the store is never changed.
export function buildExportGroup(blocks: Block[]): THREE.Group {
    const group = new THREE.Group();

    blocks.forEach((block) => {
        const mesh = new THREE.Mesh(
            createGeometry(block.type),
            new THREE.MeshBasicMaterial({ color: block.color })
        );
        placeMesh(mesh, block);
        group.add(mesh);
    });

    group.updateMatrixWorld(true);
    return group;
}

// Slack message: agreed on 1 unit = 10 mm. STL files have no units, so slicers read them as millimeters.
export const UNITS_TO_MM = 10;

// Turn the export group into slicer expectations: millimeters, Z up, resting on the bed.
export function toPrintSpace(group: THREE.Group): THREE.Group {
    // The group is moved into printGroup, so build a fresh group for each export.
    const printGroup = new THREE.Group();
    printGroup.add(group);
    printGroup.scale.setScalar(UNITS_TO_MM);
    printGroup.rotation.x = Math.PI / 2; // three.js is Y-up, slicers are Z-up
    printGroup.updateMatrixWorld(true);

    // A tilted shape can dip below the grid, so lower the whole model until its lowest point is 0.
    // Measure the real vertices. The plain box of a rotated shape is bigger than the shape.
    const box = new THREE.Box3().setFromObject(printGroup, true);
    if (!box.isEmpty()) {
        printGroup.position.z -= box.min.z;
        printGroup.updateMatrixWorld(true);
    }

    return printGroup;
}