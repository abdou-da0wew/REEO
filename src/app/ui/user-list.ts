// @ts-nocheck
// biome-ignore-all lint: transitional legacy interface module
/* eslint-disable */
const userList = document.getElementById('userList');

userList.show = function () {
  this.style.display = 'block';
  this.replaceChildren();

  for (const name of Object.keys(socket.users || {})) {
    const row = document.createElement('div');
    const label = document.createElement('span');
    label.textContent = `${name}: `;
    const status = document.createElement('strong');
    const online = Boolean(socket.users[name]?.online);
    status.textContent = online ? 'online' : 'offline';
    status.style.color = online ? '#050' : '#500';
    row.append(label, status);
    this.appendChild(row);
  }

  const spectators = document.createElement('div');
  spectators.textContent = `Spectators: ${socket.spectators || 0}`;
  this.appendChild(spectators);
};
