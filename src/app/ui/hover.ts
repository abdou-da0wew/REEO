// @ts-nocheck
// biome-ignore-all lint: transitional legacy interface module
/* eslint-disable */
// Component hover balloon

let hoverTime = 0;
setInterval(function () {
  const component = findComponentByPos();

  if (mouse.hover && mouse.hover == component) {
    ++hoverTime;
    hoverTime > 6 && hoverBalloon.show(component);
  } else if (component) {
    hoverBalloon.hide();

    mouse.hover = component;
  } else {
    hoverBalloon.hide();
  }
}, 100);

// TODO: moet worden bijgewerkt!
const hoverBalloon = document.getElementById('hoverBalloon');
hoverBalloon.show = function (component) {
  if (this.display) return;
  this.display = true;

  this.replaceChildren();
  const heading = document.createElement('h1');
  const addLine = (label, value) => {
    const line = document.createElement('div');
    line.textContent = `${label}: ${String(value ?? '')}`;
    this.appendChild(line);
  };
  if (component.constructor == Wire) {
    heading.textContent = 'Wire';
    this.appendChild(heading);
    addLine('From', component.from?.name);
    addLine('To', component.to?.name);
    addLine('Value', component.value);
  } else {
    heading.textContent = String(component.name ?? '');
    this.appendChild(heading);
    addLine('Position', `${Math.round(component.pos.x)},${Math.round(component.pos.y)}`);
    addLine('ID', component.id);
    addLine('Placed by', component.placedBy || 'you');
    if (Object.prototype.hasOwnProperty.call(component, 'value')) addLine('Value', component.value);
  }

  this.style.display = 'block';
  setTimeout(() => {
    if (this.dataset.overlayClosed === 'true') return;
    this.style.opacity = 1;
    this.style.transform = 'translateY(20px)';
  }, 10);
};

hoverBalloon.hide = function () {
  hoverTime = 0;

  if (!this.display) return;
  this.display = false;
  this.style.opacity = 0;
  this.style.transform = 'translateY(30px)';
  setTimeout(() => !hoverBalloon.display && (hoverBalloon.style.display = 'none'), 200);
};

// Toolbar hover balloon

function renderToolbarTooltip(element, text, showDetails) {
  element.replaceChildren(document.createTextNode(String(text || '')));
  if (showDetails) {
    const hint = document.createElement('span');
    hint.style.fontSize = '10px';
    hint.style.color = '#555';
    hint.textContent = 'Right click for details';
    element.append(document.createElement('br'), hint);
  }
}

for (let i = 0; i < document.getElementsByClassName('slot').length; ++i) {
  document.getElementsByClassName('slot')[i].onmouseenter = function (e) {
    this.hover = true;
    const toolbartip = document.getElementById('toolbartip');

    if (toolbartip.style.display == 'block') {
      renderToolbarTooltip(toolbartip, this.getAttribute('tooltip'), i > 0 && i < 5);
      toolbartip.style.left =
        this.getBoundingClientRect().left +
        this.clientWidth / 2 -
        toolbartip.clientWidth / 2 +
        'px';
    } else {
      toolbartip.style.display = 'block';
      renderToolbarTooltip(toolbartip, this.getAttribute('tooltip'), i > 0 && i < 5);
      setTimeout(() => {
        if (toolbartip.dataset.overlayClosed === 'true') return;
        toolbartip.style.opacity = 1;
        toolbartip.style.transform = 'translateY(20px)';
      }, 1);
      toolbartip.style.left =
        this.getBoundingClientRect().left +
        this.clientWidth / 2 -
        toolbartip.clientWidth / 2 +
        'px';
      setTimeout(() => (toolbartip.style.transition = 'transform .2s, opacity .2s, left .2s'), 100);
    }
  };

  document.getElementsByClassName('slot')[i].onmouseleave = function (e) {
    this.hover = false;
    const toolbartip = document.getElementById('toolbartip');

    setTimeout(() => {
      if (this.hover) return;

      let removeTooltip = true;
      for (let j = 0; j < document.getElementsByClassName('slot').length; ++j) {
        if (document.getElementsByClassName('slot')[j].hover) removeTooltip = false;
      }

      if (removeTooltip) {
        toolbartip.style.opacity = 0;
        toolbartip.style.transform = 'translateY(30px)';
        toolbartip.style.transition = 'transform .2s, opacity .2s';
        setTimeout(() => (toolbartip.style.display = 'none'), 200);
      }
    }, 200);
  };
}
toolbar.onmousedown = function () {
  document.getElementById('toolbartip').style.display = 'none';
};

// Credits hover balloon
for (let i = 0; i < document.querySelectorAll('#credits button').length; ++i) {
  document.querySelectorAll('#credits button')[i].onmouseenter = function (e) {
    this.hover = true;
    const creditstip = document.getElementById('creditstip');

    if (creditstip.style.display == 'block') {
      creditstip.textContent = this.getAttribute('tooltip') || '';
      creditstip.style.left =
        this.getBoundingClientRect().left +
        this.clientWidth / 2 -
        creditstip.clientWidth / 2 +
        'px';
    } else {
      setTimeout(() => {
        if (this.hover) {
          if (creditstip.dataset.overlayClosed === 'true') return;
          creditstip.style.display = 'block';
          creditstip.textContent = this.getAttribute('tooltip') || '';
          setTimeout(() => {
            creditstip.style.opacity = 1;
            creditstip.style.transform = 'translateY(20px)';
          }, 1);
          creditstip.style.left =
            this.getBoundingClientRect().left +
            this.clientWidth / 2 -
            creditstip.clientWidth / 2 +
            'px';
          setTimeout(
            () => (creditstip.style.transition = 'transform .2s, opacity .2s, left .2s'),
            100,
          );
        }
      }, 200);
    }
  };

  document.querySelectorAll('#credits button')[i].onmouseleave = function (e) {
    this.hover = false;
    const creditstip = document.getElementById('creditstip');

    setTimeout(() => {
      let removeTooltip = true;
      for (let j = 0; j < document.querySelectorAll('#credits button').length; ++j) {
        if (document.querySelectorAll('#credits button')[j].hover) removeTooltip = false;
      }

      if (removeTooltip) {
        creditstip.style.opacity = 0;
        creditstip.style.transform = 'translateY(30px)';
        creditstip.style.transition = 'transform .2s, opacity .2s';
        setTimeout(() => (creditstip.style.display = 'none'), 200);
      }
    }, 200);
  };
}
