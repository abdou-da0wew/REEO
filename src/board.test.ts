import { describe, expect, test } from 'bun:test';
import { decodeBoard, validateCircuitData } from './board';

const inputPart = {
  name: 'A',
  pos: { x: 0, y: 0 },
  input: [],
  output: [{ id: 1, name: 'OUT', pos: { side: 1, pos: 0 }, value: 0 }],
};
const ledPart = {
  name: 'L',
  pos: { x: 2, y: 0 },
  input: [{ id: 2, name: 'IN', pos: { side: 3, pos: 0 }, value: 0 }],
  output: [],
};
const wirePath = [
  { x: 1, y: 0 },
  { x: 2, y: 0 },
];
const wireRecord = [0, 0, 1, 0, [], [], 3, 0, wirePath, [], [136, 136, 136]];

function validCircuit(): unknown[] {
  return structuredClone([
    [
      ['Input', inputPart],
      ['LED', ledPart],
    ],
    [wireRecord],
  ]) as unknown[];
}

function setWireField(circuit: unknown[], field: number, value: unknown): void {
  const wires = circuit[1] as unknown[][];
  const wire = wires[0];
  if (!wire) throw new Error('Test fixture wire is missing');
  wire[field] = value;
}

function setComponentField(circuit: unknown[], field: string, value: unknown): void {
  const parts = circuit[0] as [string, Record<string, unknown>][];
  const properties = parts[0]?.[1];
  if (!properties) throw new Error('Test fixture component is missing');
  properties[field] = value;
}

describe('portable circuit structure validation', () => {
  test('accepts valid current-format, legacy, and imported circuits', () => {
    expect(() => validateCircuitData(validCircuit())).not.toThrow();
    expect(() => decodeBoard(JSON.stringify(validCircuit()))).not.toThrow();
    const legacyWire = [0, 0, 1, 0, [], [], 0, wirePath, [], [136, 136, 136]];
    const legacy = structuredClone(validCircuit());
    (legacy[1] as unknown[][])[0] = legacyWire;
    expect(() => validateCircuitData(legacy)).not.toThrow();
  });

  test('rejects wire endpoints that refer to missing components', () => {
    const circuit = validCircuit();
    setWireField(circuit, 0, 99);
    expect(() => validateCircuitData(circuit)).toThrow('Invalid wire component reference');
  });

  test('rejects wire endpoints that refer to missing ports', () => {
    const badOutput = validCircuit();
    setWireField(badOutput, 1, 4);
    expect(() => validateCircuitData(badOutput)).toThrow('Invalid wire port reference');

    const badInput = validCircuit();
    setWireField(badInput, 3, 4);
    expect(() => validateCircuitData(badInput)).toThrow('Invalid wire port reference');
  });

  test('allows only correctly represented unconnected endpoints', () => {
    const circuit = validCircuit();
    setWireField(circuit, 0, -1);
    setWireField(circuit, 1, null);
    expect(() => validateCircuitData(circuit)).not.toThrow();

    setWireField(circuit, 1, 0);
    expect(() => validateCircuitData(circuit)).toThrow('Invalid unconnected wire endpoint');
  });

  test('rejects invalid cross-wire references and malformed paths', () => {
    const badInput = validCircuit();
    setWireField(badInput, 4, [4]);
    expect(() => validateCircuitData(badInput)).toThrow('Invalid wire data');

    const badPath = validCircuit();
    setWireField(badPath, 8, [{ x: 0, y: 0 }]);
    expect(() => validateCircuitData(badPath)).toThrow('Invalid wire data');
  });

  test('rejects component and port names with non-string values', () => {
    const badName = validCircuit();
    setComponentField(badName, 'name', { html: '<img>' });
    expect(() => validateCircuitData(badName)).toThrow('Invalid component properties');

    const badPort = validCircuit();
    const props = (badPort[0] as [string, Record<string, unknown>][])[0]?.[1];
    const outputs = props?.output as Record<string, unknown>[];
    const output = outputs[0];
    if (!output) throw new Error('Test fixture output port is missing');
    output.name = { html: '<img>' };
    expect(() => validateCircuitData(badPort)).toThrow('Invalid port');
  });

  test('rejects malformed selections', () => {
    const circuit = [...validCircuit(), [0, 1, 2]];
    expect(() => validateCircuitData(circuit)).toThrow('Invalid selection');
  });

  test('rejects malformed nested boards before component construction', () => {
    const circuit = validCircuit();
    const parts = circuit[0] as [string, Record<string, unknown>][];
    const first = parts[0];
    if (!first) throw new Error('Test fixture component is missing');
    first[0] = 'Custom';
    first[1].componentData = [[], [[99, 0, -1, null, [], [], 1, 0, wirePath, [], [136, 136, 136]]]];
    expect(() => validateCircuitData(circuit)).toThrow('Invalid wire component reference');
  });
  test('validates saved variable-reference paths before they can mutate runtime objects', () => {
    const board = {
      name: 'Variables',
      offset: { x: 0, y: 0 },
      zoom: 100,
      variables: { delay: 100 },
      variableReferences: {
        delay: [{ id: 1, property: ['properties', 'delay'], str: 'delay' }],
      },
      data: JSON.stringify(validCircuit()),
    };
    expect(() => decodeBoard(JSON.stringify(board))).not.toThrow();

    const badPath = structuredClone(board);
    const pathReference = badPath.variableReferences.delay[0];
    if (!pathReference) throw new Error('Test fixture variable reference is missing');
    pathReference.property = ['properties', '__proto__'];
    expect(() => decodeBoard(JSON.stringify(badPath))).toThrow('Invalid variable reference entry');

    const badId = structuredClone(board);
    const idReference = badId.variableReferences.delay[0];
    if (!idReference) throw new Error('Test fixture variable reference is missing');
    (idReference as unknown as Record<string, unknown>).id = { toString: '1' };
    expect(() => decodeBoard(JSON.stringify(badId))).toThrow('Invalid variable reference entry');

    const badTarget = structuredClone(board);
    const targetReference = badTarget.variableReferences.delay[0];
    if (!targetReference) throw new Error('Test fixture variable reference is missing');
    (targetReference as unknown as Record<string, unknown>).property = ['name'];
    expect(() => decodeBoard(JSON.stringify(badTarget))).toThrow(
      'Invalid variable reference entry',
    );
  });
});
