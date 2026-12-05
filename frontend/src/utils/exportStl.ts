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

