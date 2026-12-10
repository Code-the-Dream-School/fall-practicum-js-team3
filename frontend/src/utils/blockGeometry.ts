import * as THREE from 'three';
import type { Block, BlockType } from '../types/project';

// creating the correct geometry for each of the shapes
export function createGeometry(type: BlockType): THREE.BufferGeometry {
    switch (type) {
        case 'cube':
            return new THREE.BoxGeometry(1, 1, 1);
        case 'sphere':
            return new THREE.SphereGeometry(0.6, 32, 16);
        case 'cylinder':
            return new THREE.CylinderGeometry(0.5, 0.5, 1.2, 32);
        case 'cone':
            return new THREE.ConeGeometry(0.6, 1.2, 32);
        case 'pyramid':
            return new THREE.ConeGeometry(0.7, 1.2, 4);
        case 'torus':
            return new THREE.TorusGeometry(0.4, 0.15, 12, 48);
        default:
            throw new Error(`Unknown shape type: ${type}`);
    }
}

// Match the mesh's rotation, size, and position to the block.
// Lift Y because block.position.y represents the bottom of the shape.

export function placeMesh(mesh: THREE.Mesh, block: Block): void {
    mesh.rotation.set(block.rotation.x, block.rotation.y, block.rotation.z);

    mesh.geometry.computeBoundingBox();
    const bottom = mesh.geometry.boundingBox?.min.y ?? 0;

    mesh.scale.setScalar(block.scale);
    mesh.position.set(
        block.position.x,
        block.position.y - bottom * block.scale,
        block.position.z
    );
}