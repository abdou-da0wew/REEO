// @ts-nocheck
// biome-ignore-all lint: transitional legacy interface module
/* eslint-disable */
function select(Component) {
  Selected = Component;
  toolbar.message(`Selected ${Component.name || 'Custom'} ${'gate'}`);
  document.getElementById('list').style.display = 'none';
}

const toolbar = document.getElementById('toolbar');
let hideToolbarMessage;
toolbar.message = function (msg, type) {
  clearTimeout(hideToolbarMessage);

  const toast = document.getElementById('toast');
  toast.style.display = 'block';
  toast.textContent = String(msg ?? '').replace(/<\/?i>/gi, '');
  if (type == 'warning') {
    const icon = document.createElement('span');
    icon.className = 'material-icons';
    icon.style.opacity = '.5';
    icon.textContent = 'warning';
    toast.prepend(icon);
  } else if (type == 'action') {
    const action = document.createElement('button');
    action.style.fontFamily = 'Ubuntu';
    const icon = document.createElement('span');
    icon.className = 'material-icons';
    icon.textContent = 'undo';
    action.append(icon, document.createTextNode('Undo'));
    action.addEventListener('click', undo);
    toast.appendChild(action);
  }

  toast.classList.add('is-visible');
  toast.style.opacity = 1;
  hideToolbarMessage = setTimeout(() => {
    toast.style.opacity = 0;
    toast.classList.remove('is-visible');
  }, 3000);
};

// Input/Output list
const list = document.getElementById('list');
list.show = function () {
  list.style.display = 'block';
  setTimeout(() => {
    if (list.dataset.overlayClosed === 'true') return;
    list.style.opacity = 1;
    list.style.transform = 'scale(1)';
  }, 1);
};
list.hide = function () {
  list.style.opacity = 0;
  list.style.transform = 'scale(.5) translateX(-63px) translateY(150px)';
  c.focus();
  setTimeout(() => {
    if (list.style.opacity === '0') list.style.display = 'none';
  }, 200);
};

document.getElementsByClassName('slot')[0].onmousedown = function () {
  document.getElementById('toolbartip').style.display = 'none';
  if (list.style.display == 'none') list.show();
  else list.hide();
};
document.getElementsByClassName('slot')[0].onmouseup = function () {
  document.getElementsByClassName('slot')[0].focus();
};

document.getElementById('list').onblur = function () {
  list.hide();
};

const listItems = document.getElementById('list').children;
for (let i = 0; i < listItems.length; ++i) {
  listItems[i].onmouseenter = function () {
    this.style.background = '#222';
  };
  listItems[i].onmouseleave = function () {
    this.style.background = '#111';
  };
  listItems[i].onmouseup = function () {
    this.onclick();
  };
}
