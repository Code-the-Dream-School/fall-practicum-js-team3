import { describe, expect, it } from "vitest";
import { toStlFileName } from "./exportStl";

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