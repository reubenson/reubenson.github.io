import {
  DfuDevice,
  DFU_VID,
  DFU_PID,
  WrongLoaderError,
  detectLoader,
  sha256,
} from './dfu.js?v=7b88522dbb';

const el = (id) => document.getElementById(id);

// The manifest and firmware live next to this script, wherever it is served
// from: tools/web-updater/ locally, or a support page's asset folder (see
// tools/support-page). Resolving against import.meta.url keeps both working.
const asset = (path) => new URL(path, import.meta.url).href;
const ui = {
  support: el('support'),
  grant: el('grant'),
  arm: el('arm'),
  verify: el('verify'),
  target: el('target'),
  state: el('state'),
  detail: el('detail'),
  bar: el('bar'),
  barWrap: el('barWrap'),
  log: el('log'),
  flashNow: el('flashNow'),
  midiEnable: el('midiEnable'),
  midiOut: el('midiOut'),
  midiSend: el('midiSend'),
};

// "Enter update mode" SysEx: F0, 0x7D (non-commercial ID), "unda-maris:update", F7.
// Must match update::kRequestSysEx in core/UpdateMode.h.
const UPDATE_SYSEX = new Uint8Array([
  0xf0,
  0x7d,
  ...new TextEncoder().encode('unda-maris:update'),
  0xf7,
]);

// How to get each kind of board into a DFU loader. 'rom' is ST's ROM DFU
// (unda-maris BOARD=prod: no Daisy bootloader); 'daisy' is the Daisy
// bootloader's power-up grace window (dev Patch, daisy-patch).
const ENTER = {
  rom: 'Hold BOOT, press and release RESET, release BOOT. The instrument goes silent and waits.',
  daisy: 'Plug in or power-cycle the Seed; the Daisy bootloader listens for ~2 s at power-up.',
};
const WRONG_LOADER = {
  rom:
    'This board is running the Daisy bootloader, but the device firmware needs ST update mode: ' +
    'hold BOOT, press and release RESET, release BOOT.',
  daisy:
    'This board is in ST ROM update mode, which cannot reach QSPI. Dev firmware needs the Daisy ' +
    'bootloader: run `make program-boot` from this mode first.',
};

let manifest = null;
let busy = false;

const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* private window etc. */
    }
  },
};

function log(msg, kind = '') {
  const line = document.createElement('div');
  line.className = `line ${kind}`;
  const t = new Date().toLocaleTimeString();
  line.textContent = `${t}  ${msg}`;
  ui.log.prepend(line);
}

function setState(text, kind = 'idle') {
  ui.state.textContent = text;
  ui.state.dataset.kind = kind;
}

function setDetail(text) {
  ui.detail.textContent = text ?? '';
}

// The local page draws its own bar (a div whose width grows); the support page
// uses a native <progress> so it needs no styles of its own.
function setBar(pct) {
  if (ui.bar.tagName === 'PROGRESS') ui.bar.value = pct;
  else ui.bar.style.width = `${pct}%`;
}

function progress(phase, done, total) {
  ui.barWrap.hidden = false;
  const pct = total ? Math.round((done / total) * 100) : 0;
  setBar(pct);
  setDetail(`${phase} ${(done / 1024).toFixed(0)} / ${(total / 1024).toFixed(0)} KB`);
}

function selectedFirmware() {
  return manifest?.firmwares.find((f) => f.id === ui.target.value) ?? null;
}

function loaderOf(fw) {
  // Manifests from before the prod board carry no loader field: all QSPI.
  return fw?.loader ?? 'daisy';
}

function isDfuDevice(device) {
  return device.vendorId === DFU_VID && device.productId === DFU_PID;
}

function showWaiting() {
  const fw = selectedFirmware();
  setState('Waiting for device…', 'idle');
  setDetail(fw ? ENTER[loaderOf(fw)] : '');
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

/** Resolves true when `device` leaves the bus within `ms`, false otherwise. */
function waitForDisconnect(device, ms) {
  return new Promise((resolve) => {
    const onDisconnect = (ev) => {
      if (ev.device !== device) return;
      cleanup();
      resolve(true);
    };
    const timer = setTimeout(() => {
      cleanup();
      resolve(false);
    }, ms);
    function cleanup() {
      clearTimeout(timer);
      navigator.usb.removeEventListener('disconnect', onDisconnect);
    }
    navigator.usb.addEventListener('disconnect', onDisconnect);
  });
}

// --- firmware fetching -----------------------------------------------------

async function fetchFirmware(fw) {
  const res = await fetch(asset(fw.file), { cache: 'no-store' });
  if (!res.ok) throw new Error(`fetching ${fw.file}: HTTP ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const hash = await sha256(bytes);
  if (fw.sha256 && fw.sha256.toLowerCase() !== hash) {
    throw new Error(
      `checksum mismatch for ${fw.file} (manifest says ${fw.sha256.slice(0, 12)}…, got ${hash.slice(0, 12)}…)`,
    );
  }
  return { bytes, hash };
}

// --- the flash flow --------------------------------------------------------

async function flash(usbDevice, fw) {
  if (busy) return;
  busy = true;
  ui.flashNow.disabled = true;
  ui.barWrap.hidden = true;
  setBar(0);

  const dfu = new DfuDevice(usbDevice);
  const address = Number(fw.address);

  try {
    setState('Claiming device…', 'work');
    // Picks the alt setting whose memory covers the image, or throws
    // WrongLoaderError before anything is erased. On the Daisy bootloader,
    // claiming also cancels its ~2s grace period.
    await dfu.open({ address, length: fw.size });
    log(`claimed DFU "${dfu.layoutName.trim()}" — transfer size ${dfu.transferSize} B`);
    if (!dfu.segments) {
      log(
        `device reported no memory layout; assuming ${dfu.fallbackPageSize / 1024}K erase pages`,
        'warn',
      );
    }

    setState('Downloading firmware…', 'work');
    const { bytes, hash } = await fetchFirmware(fw);
    log(`${fw.file}: ${bytes.length} bytes, sha256 ${hash.slice(0, 16)}…`);

    let alreadyCurrent = false;
    if (ui.verify.checked && dfu.canUpload) {
      setState('Reading current firmware…', 'work');
      try {
        const current = await dfu.upload(address, bytes.length, progress);
        alreadyCurrent = (await sha256(current)) === hash;
        log(alreadyCurrent ? 'read-back matches, skipping write' : 'read-back differs, proceeding with write', alreadyCurrent ? 'ok' : '');
      } catch (e) {
        log(`read-back unavailable (${e.message}), writing unconditionally`, 'warn');
      }
    } else if (ui.verify.checked) {
      log('device does not advertise DFU upload; writing unconditionally', 'warn');
    }

    if (!alreadyCurrent) {
      setState('Writing…', 'work');
      await dfu.download(address, bytes, progress);
      log(`wrote ${bytes.length} bytes to 0x${address.toString(16)}`);

      if (dfu.canUpload) {
        setState('Verifying…', 'work');
        const written = await dfu.upload(address, bytes.length, progress);
        if ((await sha256(written)) !== hash) {
          throw new Error('verify failed: flash contents differ from the image — run the update again');
        }
        log('verified: read-back matches', 'ok');
      }
    }

    // Either way, leave update mode for the app.
    setState(alreadyCurrent ? 'Already up to date — starting it…' : 'Starting the new firmware…', 'work');
    setDetail('');
    const gone = waitForDisconnect(usbDevice, 3000);
    await withTimeout(dfu.leave(address), 3000).catch(() => {});
    const left = await gone;

    setState(
      alreadyCurrent ? `Already up to date — ${fw.version}` : `Updated to ${fw.name} ${fw.version}`,
      'ok',
    );
    if (left) {
      setDetail('The instrument is starting.');
      log('device left DFU', 'ok');
    } else {
      await dfu.close();
      setDetail('Unplug the instrument and plug it in again to start it.');
      log('device stayed in DFU after the leave request — power-cycle to start it', 'warn');
    }
  } catch (e) {
    const wrong = e instanceof WrongLoaderError;
    setState(wrong ? 'Wrong update mode for this firmware' : 'Failed', 'err');
    setDetail(wrong ? WRONG_LOADER[loaderOf(fw)] : e.message);
    log(e.message, 'err');
    try {
      await dfu.close();
    } catch {
      /* already gone */
    }
    ui.flashNow.disabled = false;
  } finally {
    busy = false;
  }
}

// --- device arrival --------------------------------------------------------

/** Switch the dropdown to firmware this loader can take, if the current pick can't. */
function matchSelectionTo(loader) {
  const fw = selectedFirmware();
  if (!loader || !fw || loaderOf(fw) === loader) return;
  const alt = manifest.firmwares.find((f) => loaderOf(f) === loader);
  if (!alt) {
    log(`device is in ${loader} DFU but the manifest has no firmware for it`, 'warn');
    return;
  }
  ui.target.value = alt.id;
  store.set('target', alt.id);
  log(`device is in ${loader === 'rom' ? 'ST ROM' : 'Daisy bootloader'} DFU — selected ${alt.name}`);
}

async function onDeviceArrived(device, viaEvent) {
  if (!isDfuDevice(device)) return;
  const loader = detectLoader(device);
  log(`DFU device ${viaEvent ? 'connected' : 'present'}${loader ? ` (${loader})` : ''}`);
  matchSelectionTo(loader);

  const fw = selectedFirmware();
  if (!fw) {
    setState('No firmware selected', 'warn');
    return;
  }
  ui.flashNow.disabled = false;
  if (!ui.arm?.checked) {
    setState('Ready', 'ok');
    setDetail(`Device is in update mode. Press Update to install ${fw.name} ${fw.version}.`);
    return;
  }
  await flash(device, fw);
}

async function refreshKnownDevices() {
  const devices = await navigator.usb.getDevices();
  const dfuDevices = devices.filter(isDfuDevice);
  if (dfuDevices.length) {
    await onDeviceArrived(dfuDevices[0], false);
  } else {
    showWaiting();
  }
  return devices.length;
}

// --- update mode over MIDI -------------------------------------------------
//
// The firmware answers the SysEx by resetting into a DFU loader (prod: ST ROM
// DFU; dev: the Daisy bootloader with no timeout), which then appears over USB
// and is handled by onDeviceArrived like any other DFU arrival.

let midiAccess = null;

function fillMidiOutputs() {
  const saved = store.get('midiOut');
  const prev = ui.midiOut.value || saved;
  ui.midiOut.replaceChildren();
  for (const out of midiAccess.outputs.values()) {
    const opt = document.createElement('option');
    opt.value = out.id;
    opt.textContent = out.name;
    ui.midiOut.append(opt);
  }
  if (prev && [...ui.midiOut.options].some((o) => o.value === prev)) ui.midiOut.value = prev;
  const none = ui.midiOut.options.length === 0;
  ui.midiSend.disabled = none;
  if (none) {
    const opt = document.createElement('option');
    opt.textContent = 'No MIDI outputs';
    ui.midiOut.append(opt);
  }
}

async function enableMidi() {
  if (!navigator.requestMIDIAccess) {
    log('Web MIDI is not available in this browser', 'err');
    return;
  }
  try {
    midiAccess = await navigator.requestMIDIAccess({ sysex: true });
  } catch (e) {
    log(`MIDI access refused (${e.message}); SysEx needs the permission`, 'err');
    return;
  }
  midiAccess.addEventListener('statechange', fillMidiOutputs);
  fillMidiOutputs();
  ui.midiEnable.hidden = true;
  ui.midiOut.hidden = false;
  ui.midiSend.hidden = false;
  log('MIDI ready — choose the output wired to the instrument', 'ok');
}

function sendUpdateRequest() {
  const out = midiAccess?.outputs.get(ui.midiOut.value);
  if (!out) return;
  store.set('midiOut', out.id);
  out.send(UPDATE_SYSEX);
  log(`sent "enter update mode" to ${out.name}`);
  setState('Waiting for the instrument to restart in update mode…', 'work');
  setDetail(
    'It goes silent and reappears over USB. If nothing happens within a few seconds, ' +
      'check the MIDI cable, or use BOOT + RESET.',
  );
}

// --- wiring ----------------------------------------------------------------

async function init() {
  if (!('usb' in navigator)) {
    ui.support.hidden = false;
    setState('WebUSB unavailable', 'err');
    setDetail('Use Chrome, Edge, or Opera over https:// or http://localhost.');
    return;
  }

  try {
    const res = await fetch(asset('manifest.json'), { cache: 'no-store' });
    manifest = await res.json();
  } catch (e) {
    setState('Cannot read manifest.json', 'err');
    setDetail(e.message);
    return;
  }

  for (const fw of manifest.firmwares) {
    const opt = document.createElement('option');
    opt.value = fw.id;
    opt.textContent = `${fw.name} — ${fw.version}`;
    ui.target.append(opt);
  }
  const saved = store.get('target');
  if (saved && manifest.firmwares.some((f) => f.id === saved)) ui.target.value = saved;
  // Off by default: auto-flash only existed to beat the Daisy bootloader's
  // 2s window. ROM DFU waits indefinitely, so a deliberate click is safer.
  // The public support page leaves the option out entirely.
  if (ui.arm) ui.arm.checked = store.get('arm') === '1';

  ui.target.addEventListener('change', () => {
    store.set('target', ui.target.value);
    if (!busy && ui.flashNow.disabled) showWaiting();
  });
  ui.arm?.addEventListener('change', () => store.set('arm', ui.arm.checked ? '1' : '0'));

  navigator.usb.addEventListener('connect', (ev) => onDeviceArrived(ev.device, true));
  navigator.usb.addEventListener('disconnect', (ev) => {
    if (!isDfuDevice(ev.device) || busy) return;
    ui.flashNow.disabled = true;
    // Keep a finished result on screen; the device leaving DFU is expected.
    if (ui.state.dataset.kind !== 'ok') showWaiting();
  });

  ui.grant.addEventListener('click', async () => {
    try {
      const device = await navigator.usb.requestDevice({
        filters: [{ vendorId: DFU_VID, productId: DFU_PID }],
      });
      log('permission granted — the device will be recognised automatically from now on', 'ok');
      await onDeviceArrived(device, false);
    } catch {
      log('permission dialog dismissed', 'warn');
    }
  });

  ui.flashNow.addEventListener('click', async () => {
    const devices = (await navigator.usb.getDevices()).filter(isDfuDevice);
    const fw = selectedFirmware();
    if (devices.length && fw) await flash(devices[0], fw);
  });

  ui.midiEnable.addEventListener('click', enableMidi);
  ui.midiSend.addEventListener('click', sendUpdateRequest);
  ui.midiOut.addEventListener('change', () => store.set('midiOut', ui.midiOut.value));

  const known = await refreshKnownDevices();
  if (known === 0) {
    setState('Permission needed', 'warn');
    setDetail('Put the instrument in update mode, then click "Connect" and choose it.');
  }
}

init();
