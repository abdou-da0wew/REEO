// @ts-nocheck
// biome-ignore-all lint: transitional legacy interface module
/* eslint-disable */
const componentInfo = document.getElementById('componentInfo');
componentInfo.expanded = false;

componentInfo.show = function (component, pos) {
  this.replaceChildren();

  const heading = document.createElement('h1');
  heading.textContent = String(component.name ?? '');
  this.appendChild(heading);

  const addLine = (label, value) => {
    const line = document.createElement('div');
    line.textContent = `${label}: ${String(value ?? '')}`;
    this.appendChild(line);
  };
  addLine('Type', component.constructor.name);
  addLine('x', component.pos.x);
  addLine('y', component.pos.y);

  if (!this.expanded) {
    const hint = document.createElement('span');
    hint.textContent = 'Press tab for more details';
    hint.style.fontSize = '12px';
    hint.style.color = '#444';
    hint.style.marginTop = '10px';
    this.appendChild(hint);
  } else {
    for (const key in component) {
      if (key === 'component') continue;
      addLine(key, component[key]);
    }
  }

  this.style.top = pos.y - this.clientHeight - zoom / 2 + 'px';
  this.style.left = pos.x - this.clientWidth / 2 + 'px';

  setTimeout(() => {
    if (this.dataset.overlayClosed === 'true') return;
    this.style.display = 'block';
    window.reeoPositionPopup(
      this,
      pos.x - this.offsetWidth / 2,
      pos.y - this.offsetHeight - zoom / 2,
    );
    setTimeout(() => {
      if (this.dataset.overlayClosed === 'true') return;
      this.style.transform = 'translateY(0px)';
      this.style.opacity = 1;
    }, 100);
  });
};
componentInfo.hide = function () {
  componentInfo.expanded = false;

  this.style.transform = 'translateY(20px)';
  this.style.opacity = 0;
  setTimeout(() => {
    if (this.style.opacity === '0') this.style.display = 'none';
  }, 100);
};
