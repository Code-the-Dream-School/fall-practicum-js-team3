//import { STLExporter } from "three/examples/jsm/Addons.js";
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import type { Block } from "../types/project";
import { buildExportGroup, toPrintSpace } from "./exportGeometry";


const FALLBACK_NAME = 'blockcad-model';

// Turn the name the user typed into a safe file name ending in .stl
export function toStlFileName(name: string): string {
    const base = name
        .trim()
        .replace(/\.stl$/i, '')
        .replace(/[\\/:*?"<>|\s]+/g, '-')
        .replace(/^[-.]+|[-.]+$/g, '');

    return `${base || FALLBACK_NAME}.stl`;
}

export function createStlBlob(blocks: Block[]): Blob {
    if (blocks.length === 0) {
        throw new Error('The desiggn has no shapes to export');
    }
    const printGroup = toPrintSpace(buildExportGroup(blocks));
    const data = new STLExporter().parse(printGroup, { binary: true });

    // becasue ts 5.9 doesn't accept a plan DataView as a Blob part
    return new Blob([data.buffer as ArrayBuffer], { type: 'model/stl' });
}

// save the blob as a file through a temporary link

export function downloadBlob(blob: Blob, filename: string){
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

