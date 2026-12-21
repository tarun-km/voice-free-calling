// One-switch scanning for people with limited hand movement.
// Row-column scanning: groups ([data-scan-group]) are highlighted in turn; a switch press enters the
// group; items inside are then highlighted; a press activates the item. A long pause returns to groups.
// Switch = Space, Enter, any Bluetooth switch that sends those keys, or a tap anywhere on screen.

export function createScanner({ intervalMs = 1600 } = {}) {
  let touchAnywhere = false;
  let enabled = false;
  let timer = null;
  let level = 'groups';
  let groups = [];
  let items = [];
  let gi = -1;
  let ii = -1;
  let idleLoops = 0;
  let interval = intervalMs;

  const clear = () => document.querySelectorAll('.scan-focus, .scan-group-focus').forEach((el) => el.classList.remove('scan-focus', 'scan-group-focus'));
  const visible = (el) => el.offsetParent !== null && !el.closest('[hidden]') && !el.disabled;

  function collect() {
    const root = document.querySelector('.sheet') || document;
    groups = [...root.querySelectorAll('[data-scan-group]')].filter(visible).filter((g) => g.querySelector('[data-scan]'));
    if (!groups.length) groups = [...root.querySelectorAll('[data-scan]')].filter(visible).map((el) => el);
  }

  function itemsOf(group) {
    if (group.matches('[data-scan]') && !group.matches('[data-scan-group]')) return [group];
    return [...group.querySelectorAll('[data-scan]')].filter(visible);
  }

  function step() {
    clear();
    if (level === 'groups') {
      collect();
      if (!groups.length) return;
      gi = (gi + 1) % groups.length;
      if (gi === 0) idleLoops++;
      const g = groups[gi];
      g.classList.add(itemsOf(g).length > 1 ? 'scan-group-focus' : 'scan-focus');
      g.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    } else {
      ii += 1;
      if (ii >= items.length) {
        // one pass through the items with no choice: back to groups
        level = 'groups';
        ii = -1;
        return step();
      }
      items[ii].classList.add('scan-focus');
      items[ii].scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }

  function select() {
    if (!enabled) return;
    idleLoops = 0;
    if (level === 'groups') {
      const g = groups[gi];
      if (!g) return restart();
      const list = itemsOf(g);
      if (list.length === 1) {
        activate(list[0]);
      } else {
        level = 'items';
        items = list;
        ii = -1;
        restart(true);
      }
    } else {
      const el = items[ii];
      if (el) activate(el);
    }
  }

  function activate(el) {
    clear();
    level = 'groups';
    gi = -1;
    ii = -1;
    if (el.matches('input[type="checkbox"]')) el.click();
    else if (el.matches('input, textarea, select')) el.focus();
    else el.click();
    restart();
  }

  function restart(immediate = false) {
    clearInterval(timer);
    if (!enabled) return;
    if (immediate) step();
    timer = setInterval(step, interval);
  }

  function onKey(e) {
    if (!enabled) return;
    if (e.target.matches?.('textarea, input[type="text"], input[type="tel"]') && e.key !== 'Enter') return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      select();
    }
  }

  let suppressClick = false;
  function onPointer(e) {
    if (!enabled || !touchAnywhere) return;
    if (e.target.closest('[data-scan-ignore]')) return;
    e.preventDefault();
    e.stopPropagation();
    suppressClick = true;
    select();
  }
  function onClick(e) {
    if (suppressClick && e.isTrusted) {
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    }
  }

  return {
    get enabled() { return enabled; },
    enable(ms = interval, anywhere = false) {
      interval = ms;
      touchAnywhere = anywhere;
      if (enabled) return restart();
      enabled = true;
      document.addEventListener('keydown', onKey, true);
      document.addEventListener('pointerdown', onPointer, true);
      document.addEventListener('click', onClick, true);
      level = 'groups';
      gi = -1;
      restart();
    },
    disable() {
      enabled = false;
      clearInterval(timer);
      clear();
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('click', onClick, true);
    },
    refresh() {
      if (!enabled) return;
      level = 'groups';
      gi = -1;
      ii = -1;
      restart();
    },
  };
}
