// @ts-nocheck
// biome-ignore-all lint: transitional legacy interface module
/* eslint-disable */
var socket;

function connectToSocket(url, callback) {
  try {
    if (typeof url !== 'string' || url.length > 2048) throw new Error('Invalid server URL');
    const target = new URL(url);
    if (
      !['ws:', 'wss:'].includes(target.protocol) ||
      target.username ||
      target.password ||
      target.hash ||
      (location.protocol === 'https:' && target.protocol !== 'wss:')
    )
      throw new Error('Unsupported server URL');
    socket = new WebSocket(target.href);
  } catch (e) {
    callback && callback(false);
    return false;
  }

  socket.onopen = function () {
    components = [];
    notifications.push('Connected to ' + url);

    callback && callback(true);
  };

  socket.onclose = function () {
    notifications.push('Connection closed', 'error');
    socket = null;

    callback && callback(false);
  };

  socket.onerror = function (err) {
    notifications.push('Connection error: ' + err, 'error');
    socket = null;

    callback && callback(false);
  };

  socket.onmessage = function (e) {
    try {
      if (typeof e.data !== 'string' || new TextEncoder().encode(e.data).byteLength > 2_000_000)
        throw new Error('Invalid or oversized server message');
      const msg = JSON.parse(e.data);
      if (
        !msg ||
        typeof msg !== 'object' ||
        typeof msg.type !== 'string' ||
        typeof msg.data !== 'string' ||
        msg.data.length > 2_000_000
      )
        throw new Error('Malformed server message');

      const supportedTypes = ['board', 'add', 'remove', 'connect', 'move', 'mousedown', 'mouseup'];
      if (!supportedTypes.includes(msg.type)) return;
      const data = JSON.parse(msg.data);
      switch (msg.type) {
        case 'board': {
          const parsed = parse(data);
          components = [];
          wires = [];
          redoStack = [];
          undoStack = [];
          addSelection(
            parsed.components,
            parsed.wires,
            undefined,
            undefined,
            undefined,
            false,
            false,
          );
          break;
        }
        case 'add': {
          const parsed = parse(msg.data);
          components.push(...parsed.components);
          wires.push(...parsed.wires);
          break;
        }
        case 'remove': {
          if (!Array.isArray(data) || !Array.isArray(data[1]))
            throw new Error('Malformed remove message');
          const component = findComponentByID(data[0]);
          if (component) removeComponent(component, false, false);
          for (const id of data[1]) {
            const wire = findWireByID(id);
            if (wire) removeWire(wire);
          }
          break;
        }
        case 'connect': {
          if (!Array.isArray(data) || !Array.isArray(data[0]) || !Array.isArray(data[0][1]))
            throw new Error('Malformed connection message');
          const wireData = data[0][1][0];
          if (!Array.isArray(wireData)) throw new Error('Malformed connection wire');
          let wire = findWireByID(wireData[6]);
          if (!wire) {
            wire = parse(data[0]).wires[0];
            if (wire) wires.push(wire);
          }
          const fromIndex = data[1],
            fromPortIndex = data[2],
            toIndex = data[3],
            toPortIndex = data[4];
          if (
            !Number.isInteger(fromIndex) ||
            !Number.isInteger(toIndex) ||
            !Number.isInteger(fromPortIndex) ||
            !Number.isInteger(toPortIndex) ||
            !components[fromIndex]?.output?.[fromPortIndex] ||
            !components[toIndex]?.input?.[toPortIndex] ||
            !wire
          )
            throw new Error('Invalid connection endpoints');
          connect(
            components[fromIndex].output[fromPortIndex],
            components[toIndex].input[toPortIndex],
            wire,
            false,
            false,
          );
          break;
        }
        case 'move': {
          if (!Array.isArray(data) || data.length < 3) throw new Error('Malformed move message');
          const component = findComponentByID(Number(data[0]));
          if (component && Number.isFinite(Number(data[1])) && Number.isFinite(Number(data[2])))
            moveComponent(component, Number(data[1]), Number(data[2]), false, false);
          break;
        }
        case 'mousedown': {
          const component = findComponentByID(Number(data));
          if (component) component.onmousedown && component.onmousedown(false);
          break;
        }
        case 'mouseup': {
          const component = findComponentByID(Number(data));
          if (component) component.onmouseup && component.onmouseup(false);
          break;
        }
      }
    } catch (error) {
      notifications.push('Rejected an invalid message from the collaboration server', 'error');
      socket?.close(1003, 'Invalid collaboration message');
    }
  };
}
