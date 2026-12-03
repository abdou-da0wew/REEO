// @ts-nocheck
// biome-ignore-all lint: transitional legacy interface module
/* eslint-disable */
let waypoints = [];

function setWaypoint(x, y, label = `Waypoint#${waypoints.length}`) {
  waypoints.push({
    x,
    y,
    label,
  });
  toolbar.message(`Waypoint <i>${label}</i> set at <i>${x}</i>,<i>${y}</i>`);
}

function gotoWaypoint(index) {
  if (!waypoints[index]) return;
  scroll(waypoints[index].x - mouse.grid.x, waypoints[index].y - mouse.grid.y);
  toolbar.message(`Jumped to waypoint#${index} at ${waypoints[index].x}, ${waypoints[index].y}`);
}

const waypointsMenu = document.getElementById('waypointsMenu');
let hideWaypointsTimer;

waypointsMenu.show = function (
  x = mouse.screen.x / zoom + offset.x,
  y = -mouse.screen.y / zoom + offset.y,
) {
  // A delayed hide from a previous close must never hide a newly reopened menu.
  clearTimeout(hideWaypointsTimer);
  hideWaypointsTimer = undefined;

  if (waypoints.length == 0) {
    toolbar.message('You have no waypoints set. Press <i>s</i> to add a waypoint');
    return;
  } else if (waypoints.length == 1 && contextMenu.style.display == 'none') {
    gotoWaypoint(0);
    return;
  }

  this.x = x;
  this.y = y;

  this.textContent = 'Jump to...';
  for (let i = 0; i < waypoints.length; ++i) {
    const li = document.createElement('li');
    li.onclick = () => {
      gotoWaypoint(i);
      this.hide();
      contextMenu.hide();
      c.focus();
    };

    li.textContent = `${waypoints[i].label}\t|\t${waypoints[i].x},${waypoints[i].y}`;

    const deleteBtn = document.createElement('i');
    deleteBtn.className = 'material-icons remove';
    deleteBtn.textContent = 'close';
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      if (waypoints.length <= 1) {
        this.style.display = 'none';
        this.style.opacity = 0;
        c.focus();
      }

      const index = Array.from(this.children).indexOf(deleteBtn.parentNode) - 1;
      toolbar.message(`Removed waypoint ${waypoints[index].label}`);
      waypointsMenu.removeChild(deleteBtn.parentNode);
      waypoints.splice(index, 1);
    };
    li.appendChild(deleteBtn);

    this.appendChild(li);
  }

  this.style.display = 'block';
  window.reeoPositionPopup(this, (x - offset.x) * zoom, -(y - offset.y) * zoom);
  setTimeout(() => (this.style.opacity = 0.95), 1);
};

waypointsMenu.hide = function () {
  clearTimeout(hideWaypointsTimer);
  this.style.opacity = 0;
  hideWaypointsTimer = setTimeout(() => {
    if (this.style.opacity === '0') this.style.display = 'none';
    hideWaypointsTimer = undefined;
  }, 200);
};
