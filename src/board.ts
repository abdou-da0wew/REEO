import type { BoardFile, Point } from './types';
const unsafeKeys = new Set(['__proto__', 'prototype', 'constructor']);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isPoint = (value: unknown): value is Point =>
  isRecord(value) &&
  typeof value.x === 'number' &&
  Number.isFinite(value.x) &&
  typeof value.y === 'number' &&
  Number.isFinite(value.y) &&
  Math.abs(value.x) <= 1_000_000 &&
  Math.abs(value.y) <= 1_000_000;
function parseJSON(text: string): unknown {
  let count = 0;
  return JSON.parse(text, (key, value: unknown) => {
    if (++count > 100_000 || unsafeKeys.has(key)) throw new Error('Unsafe board data');
    return value;
  });
}
const isVariableName = (name: string): boolean =>
  name.length <= 64 && /^[A-Za-z'`´_-]+$/.test(name) && !unsafeKeys.has(name);

function numericVariables(value: unknown): Record<string, number | string> {
  if (value === undefined) return {};
  if (
    !isRecord(value) ||
    Object.entries(value).some(
      ([key, item]) =>
        !isVariableName(key) ||
        (typeof item !== 'string' && typeof item !== 'number') ||
        (typeof item === 'string' && item.length > 500) ||
        (typeof item === 'number' && !Number.isFinite(item)),
    )
  )
    throw new Error('Invalid variables');
  return value as Record<string, number | string>;
}

function validateVariableReferences(value: unknown): Record<string, unknown[]> {
  if (value === undefined) return {};
  if (!isRecord(value)) throw new Error('Invalid variable references');
  let referenceCount = 0;
  for (const [name, references] of Object.entries(value)) {
    if (!isVariableName(name) || !Array.isArray(references) || references.length > 10_000)
      throw new Error('Invalid variable references');
    referenceCount += references.length;
    if (referenceCount > 20_000) throw new Error('Too many variable references');
    for (const reference of references) {
      if (
        !isRecord(reference) ||
        !isId(reference.id) ||
        typeof reference.str !== 'string' ||
        reference.str.length > 500 ||
        !Array.isArray(reference.property) ||
        reference.property.length !== 2 ||
        reference.property[0] !== 'properties' ||
        !['delay', 'addressWidth', 'rom'].includes(reference.property[1] as string)
      )
        throw new Error('Invalid variable reference entry');
    }
  }
  return value as Record<string, unknown[]>;
}
/** Decode the original portable format, never executable constructor expressions. */
export function decodeBoard(text: string): BoardFile | unknown[] {
  if (new TextEncoder().encode(text).length > 2_000_000) throw new Error('Board exceeds 2 MB');
  const value = parseJSON(text);
  if (Array.isArray(value)) {
    validateCircuitData(value);
    return value;
  }
  if (
    !isRecord(value) ||
    typeof value.name !== 'string' ||
    value.name.length > 200 ||
    typeof value.data !== 'string' ||
    !isPoint(value.offset) ||
    typeof value.zoom !== 'number' ||
    !Number.isFinite(value.zoom) ||
    value.zoom < 2 ||
    value.zoom > 300
  )
    throw new Error('Invalid board metadata');
  validateCircuitData(parseJSON(value.data));
  const references = validateVariableReferences(value.variableReferences);
  return {
    name: value.name,
    offset: value.offset,
    zoom: value.zoom,
    variables: numericVariables(value.variables),
    variableReferences: references as Record<string, unknown[]>,
    data: value.data,
  };
}
const constructors = new Set([
  'Input',
  'Output',
  'NOT',
  'AND',
  'OR',
  'XOR',
  'Button',
  'Constant',
  'Delay',
  'Clock',
  'Debug',
  'Beep',
  'Buzzer',
  'Tone',
  'DipSwitch',
  'Slider',
  'Counter',
  'Splitter',
  'Merger',
  'Procedural',
  'LED',
  'RGBLed',
  'RGBLed2',
  'BarGraph',
  'SevenSegment',
  'Lamp',
  'Motor',
  'Display',
  'Custom',
  'TimerStart',
  'TimerEnd',
  'ROM',
]);
const allowedProperties = new Set([
  'id',
  'name',
  'pos',
  'width',
  'height',
  'rotation',
  'color',
  'properties',
  'value',
  'input',
  'output',
  'componentData',
]);
function isIndex(value: unknown, upperBound: number): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < upperBound;
}

function isId(value: unknown): boolean {
  return typeof value === 'string'
    ? value.length > 0 && value.length <= 128
    : typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isColor(value: unknown): boolean {
  if (Array.isArray(value))
    return (
      value.length === 3 &&
      value.every(
        (channel) =>
          typeof channel === 'number' &&
          Number.isInteger(channel) &&
          channel >= 0 &&
          channel <= 255,
      )
    );
  return (
    typeof value === 'string' &&
    (/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(value) ||
      /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/i.test(value))
  );
}

function validatePort(port: unknown): asserts port is Record<string, unknown> {
  if (
    !isRecord(port) ||
    !isRecord(port.pos) ||
    !Number.isInteger(port.pos.side) ||
    ![0, 1, 2, 3].includes(port.pos.side as number) ||
    typeof port.pos.pos !== 'number' ||
    !Number.isFinite(port.pos.pos) ||
    Math.abs(port.pos.pos) > 10_000 ||
    (port.id !== undefined && !isId(port.id)) ||
    (port.name !== undefined && (typeof port.name !== 'string' || port.name.length > 128)) ||
    (port.value !== undefined && (typeof port.value !== 'number' || !Number.isFinite(port.value)))
  )
    throw new Error('Invalid port');
}

function validateEndpoint(
  componentIndex: unknown,
  portIndex: unknown,
  components: Record<string, unknown>[],
  direction: 'input' | 'output',
): void {
  // Unconnected wire ends are serialized as -1/null pairs by the original editor.
  if (componentIndex === -1 || componentIndex === null) {
    if (portIndex !== null && portIndex !== undefined && portIndex !== -1)
      throw new Error('Invalid unconnected wire endpoint');
    return;
  }
  if (!isIndex(componentIndex, components.length))
    throw new Error('Invalid wire component reference');
  const component = components[componentIndex];
  const ports = component?.[direction];
  if (!Array.isArray(ports) || !isIndex(portIndex, ports.length))
    throw new Error('Invalid wire port reference');
}

export function validateCircuitData(value: unknown, depth = 0): asserts value is unknown[] {
  if (
    depth > 12 ||
    !Array.isArray(value) ||
    (value.length !== 2 && value.length !== 3) ||
    !Array.isArray(value[0]) ||
    !Array.isArray(value[1]) ||
    value[0].length > 5000 ||
    value[1].length > 25000
  )
    throw new Error('Invalid circuit data');

  const components = value[0] as unknown[];
  const wires = value[1] as unknown[];
  const validatedComponents: Record<string, unknown>[] = [];

  for (const entry of components) {
    if (
      !Array.isArray(entry) ||
      entry.length !== 2 ||
      typeof entry[0] !== 'string' ||
      !constructors.has(entry[0])
    )
      throw new Error('Unknown component');

    const props: unknown = typeof entry[1] === 'string' ? parseJSON(entry[1]) : entry[1];
    if (
      !isRecord(props) ||
      Object.keys(props).some((key) => !allowedProperties.has(key)) ||
      !isPoint(props.pos) ||
      typeof props.name !== 'string' ||
      props.name.length > 200 ||
      !Array.isArray(props.input) ||
      !Array.isArray(props.output) ||
      props.input.length > 1024 ||
      props.output.length > 1024 ||
      (props.id !== undefined && !isId(props.id)) ||
      (props.rotation !== undefined &&
        (typeof props.rotation !== 'number' ||
          !Number.isInteger(props.rotation) ||
          props.rotation < 0 ||
          props.rotation > 3)) ||
      (props.value !== undefined &&
        (typeof props.value !== 'number' || !Number.isFinite(props.value))) ||
      (props.color !== undefined && !isColor(props.color)) ||
      (props.properties !== undefined && !isRecord(props.properties))
    )
      throw new Error('Invalid component properties');

    for (const port of [...props.input, ...props.output] as unknown[]) validatePort(port);

    for (const dimension of ['width', 'height'] as const) {
      if (
        props[dimension] !== undefined &&
        (typeof props[dimension] !== 'number' ||
          !Number.isFinite(props[dimension]) ||
          props[dimension] <= 0 ||
          props[dimension] > 2000)
      )
        throw new Error('Invalid component dimensions');
    }

    if (entry[0] === 'Custom') validateCircuitData(props.componentData, depth + 1);
    else if (props.componentData !== undefined) throw new Error('Unexpected custom component data');
    validatedComponents.push(props);
  }

  for (const wire of wires) {
    if (!Array.isArray(wire) || (wire.length !== 10 && wire.length !== 11))
      throw new Error('Invalid wire');

    const legacy = wire.length === 10;
    const fromComponent = wire[0];
    const fromPort = wire[1];
    const toComponent = wire[2];
    const toPort = wire[3];
    const inputWires: unknown = wire[4];
    const outputWires: unknown = wire[5];
    const id = legacy ? undefined : wire[6];
    const signal = wire[legacy ? 6 : 7];
    const positions: unknown = wire[legacy ? 7 : 8];
    const intersections: unknown = wire[legacy ? 8 : 9];
    const color: unknown = wire[legacy ? 9 : 10];

    validateEndpoint(fromComponent, fromPort, validatedComponents, 'output');
    validateEndpoint(toComponent, toPort, validatedComponents, 'input');

    if (
      (!legacy && !isId(id)) ||
      typeof signal !== 'number' ||
      !Number.isFinite(signal) ||
      !Array.isArray(inputWires) ||
      !Array.isArray(outputWires) ||
      inputWires.length > wires.length ||
      outputWires.length > wires.length ||
      !inputWires.every((index) => isIndex(index, wires.length)) ||
      !outputWires.every((index) => isIndex(index, wires.length)) ||
      !Array.isArray(positions) ||
      positions.length < 2 ||
      positions.length > 50_000 ||
      !positions.every(isPoint) ||
      !Array.isArray(intersections) ||
      intersections.length > 50_000 ||
      !intersections.every((point) => isPoint(point)) ||
      !isColor(color)
    )
      throw new Error('Invalid wire data');
  }

  if (value[2] !== undefined) {
    const selection = value[2];
    if (
      !Array.isArray(selection) ||
      selection.length !== 4 ||
      !selection.every(
        (coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate),
      )
    )
      throw new Error('Invalid selection');
  }
}
