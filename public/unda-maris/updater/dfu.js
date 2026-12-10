// Minimal DfuSe (ST's DFU extension) implementation over WebUSB.
//
// Two loaders enumerate as VID 0483 / PID df11 and speak DfuSe:
//   - the Daisy bootloader (writes QSPI at 0x90040000; dev boards), and
//   - ST's ROM DFU in system memory (writes internal flash at 0x08000000;
//     the unda-maris BOARD=prod device, which has no Daisy bootloader).
// They are told apart by the memory layout in their interface names; see
// DfuDevice.open(target). Plain DFU 1.1 is not enough: DfuSe adds the
// set-address-pointer and erase-page commands that STM32 targets require.

export const DFU_VID = 0x0483;
export const DFU_PID = 0xdf11;

const REQ_DNLOAD = 1;
const REQ_UPLOAD = 2;
const REQ_GETSTATUS = 3;
const REQ_CLRSTATUS = 4;
const REQ_ABORT = 6;

const STATE = {
  dfuIDLE: 2,
  dfuDNLOAD_SYNC: 3,
  dfuDNBUSY: 4,
  dfuDNLOAD_IDLE: 5,
  dfuMANIFEST_SYNC: 6,
  dfuUPLOAD_IDLE: 9,
  dfuERROR: 10,
};

// DfuSe commands are sent as a download into block 0.
const CMD_SET_ADDRESS = 0x21;
const CMD_ERASE = 0x41;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Parse a DfuSe memory layout string from an interface name, e.g.
 * "@QSPI Flash /0x90000000/128*064Kg" -> [{start, end, size}]
 */
export function parseMemoryLayout(name) {
  if (!name) return null;
  const parts = name.split('/');
  const segments = [];
  // parts[0] is "@Name"; the rest are (address, sector-spec) pairs.
  for (let i = 1; i + 1 < parts.length; i += 2) {
    let addr = parseInt(parts[i], 16);
    if (!Number.isFinite(addr)) continue;
    for (const spec of parts[i + 1].split(',')) {
      const m = spec.trim().match(/^(\d+)\s*\*\s*(\d+)\s*([BKM])/i);
      if (!m) continue;
      const count = parseInt(m[1], 10);
      let size = parseInt(m[2], 10);
      const unit = m[3].toUpperCase();
      if (unit === 'K') size *= 1024;
      else if (unit === 'M') size *= 1024 * 1024;
      segments.push({ start: addr, end: addr + count * size, size });
      addr += count * size;
    }
  }
  return segments.length ? segments : null;
}

/**
 * Which loader is this, judged from descriptors alone (no open/claim, so the
 * Daisy bootloader's grace timer is not touched)? 'rom' if some alt setting
 * advertises internal flash at 0x08000000, 'daisy' if one advertises QSPI,
 * null if the layouts don't say.
 */
export function detectLoader(device) {
  const names = [];
  for (const cfg of device.configurations ?? []) {
    for (const intf of cfg.interfaces) {
      for (const alt of intf.alternates) names.push(alt.interfaceName ?? '');
    }
  }
  const covers = (addr) =>
    names.some((n) => parseMemoryLayout(n)?.some((s) => addr >= s.start && addr < s.end));
  if (covers(0x08000000)) return 'rom';
  if (covers(0x90040000)) return 'daisy';
  return null;
}

/** The device is in DFU, but through a loader that cannot reach the image's address. */
export class WrongLoaderError extends Error {}

export async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export class DfuDevice {
  constructor(device, interfaceNumber = 0, alternate = 0) {
    this.device = device;
    this.interfaceNumber = interfaceNumber;
    this.alternate = alternate;
    this.transferSize = 1024;
    this.attributes = 0;
    this.segments = null;
    this.layoutName = '';
    // Used only when the device advertises no memory layout. 64K is the
    // sector size of the Seed's QSPI part.
    this.fallbackPageSize = 65536;
  }

  get canUpload() {
    return (this.attributes & 0x02) !== 0;
  }

  /**
   * Open the device and claim the DFU alternate setting to write through.
   *
   * With `target` ({address, length}) the alt setting is chosen by layout:
   * the one whose advertised memory covers the whole image. That is the
   * guard between the two loaders sharing 0483:df11 -- the Daisy bootloader
   * (QSPI) and ST's ROM DFU (internal flash, option bytes, ...) -- so a QSPI
   * image can never be aimed at a ROM-DFU board or vice versa. If layouts are
   * advertised and none covers the image, this throws before anything is
   * erased. If none are advertised at all, alt 0 is used (old behaviour).
   */
  async open(target = null) {
    if (!this.device.opened) await this.device.open();
    if (!this.device.configuration) await this.device.selectConfiguration(1);

    if (target) {
      const pick = this.#pickAlternate(target.address, target.length);
      this.interfaceNumber = pick.interfaceNumber;
      this.alternate = pick.alternate;
    }

    await this.device.claimInterface(this.interfaceNumber);
    await this.device.selectAlternateInterface(this.interfaceNumber, this.alternate);

    this.transferSize = await this.#readFunctionalDescriptor();
    this.layoutName = this.#interfaceName();
    this.segments = parseMemoryLayout(this.layoutName);
    await this.#clearErrors();
  }

  /** Every DFU alt setting the device advertises, with parsed layouts. */
  alternates() {
    const out = [];
    for (const intf of this.device.configuration?.interfaces ?? []) {
      for (const alt of intf.alternates) {
        // DFU class 0xFE, subclass 0x01.
        if (alt.interfaceClass !== 0xfe || alt.interfaceSubclass !== 0x01) continue;
        out.push({
          interfaceNumber: intf.interfaceNumber,
          alternate: alt.alternateSetting,
          name: alt.interfaceName ?? '',
          segments: parseMemoryLayout(alt.interfaceName),
        });
      }
    }
    return out;
  }

  async close() {
    try {
      await this.device.releaseInterface(this.interfaceNumber);
      await this.device.close();
    } catch {
      // The device drops off the bus after `leave`; nothing to clean up.
    }
  }

  async getStatus() {
    const r = await this.device.controlTransferIn(
      {
        requestType: 'class',
        recipient: 'interface',
        request: REQ_GETSTATUS,
        value: 0,
        index: this.interfaceNumber,
      },
      6,
    );
    if (r.status !== 'ok' || !r.data || r.data.byteLength < 6) {
      throw new Error('DFU_GETSTATUS failed');
    }
    const d = r.data;
    return {
      status: d.getUint8(0),
      pollTimeout: d.getUint8(1) | (d.getUint8(2) << 8) | (d.getUint8(3) << 16),
      state: d.getUint8(4),
    };
  }

  async clearStatus() {
    await this.device.controlTransferOut({
      requestType: 'class',
      recipient: 'interface',
      request: REQ_CLRSTATUS,
      value: 0,
      index: this.interfaceNumber,
    });
  }

  async abort() {
    await this.device.controlTransferOut({
      requestType: 'class',
      recipient: 'interface',
      request: REQ_ABORT,
      value: 0,
      index: this.interfaceNumber,
    });
  }

  /**
   * Erase every page overlapping [start, start+length).
   *
   * Page geometry comes from the layout string the device advertises. If it
   * advertises none, fall back to `fallbackPageSize` anchored at `start` --
   * erasing only upward from the app base, never below it.
   */
  async erase(start, length, onProgress) {
    const end = start + length;
    let addr = start;
    while (addr < end) {
      let base;
      let size;
      if (this.segments) {
        const seg = this.segments.find((s) => addr >= s.start && addr < s.end);
        if (!seg) throw new Error(`no flash segment covers 0x${addr.toString(16)}`);
        base = seg.start;
        size = seg.size;
      } else {
        base = start;
        size = this.fallbackPageSize;
      }
      const page = base + Math.floor((addr - base) / size) * size;
      await this.#command(CMD_ERASE, page);
      addr = page + size;
      onProgress?.('erase', Math.min(addr - start, length), length);
    }
  }

  async download(baseAddress, data, onProgress) {
    await this.#clearErrors();
    await this.erase(baseAddress, data.length, onProgress);
    await this.#command(CMD_SET_ADDRESS, baseAddress);

    // DfuSe derives the target address from the block number:
    //   address = pointer + (blockNum - 2) * transferSize
    let block = 2;
    for (let off = 0; off < data.length; off += this.transferSize) {
      const chunk = data.subarray(off, Math.min(off + this.transferSize, data.length));
      const r = await this.#dnload(block, chunk);
      if (r.status !== 'ok') {
        throw new Error(`write rejected at +0x${off.toString(16)}`);
      }
      await this.#poll([STATE.dfuDNLOAD_IDLE]);
      block++;
      onProgress?.('write', off + chunk.length, data.length);
    }
  }

  /** Read `length` bytes back from the device (DFU upload). */
  async upload(baseAddress, length, onProgress) {
    if (!this.canUpload) {
      throw new Error('device reports upload is unsupported');
    }
    await this.#clearErrors();
    await this.#command(CMD_SET_ADDRESS, baseAddress);
    await this.abort(); // return to dfuIDLE so block numbering restarts

    const out = new Uint8Array(length);
    let block = 2;
    let off = 0;
    while (off < length) {
      const want = Math.min(this.transferSize, length - off);
      const r = await this.device.controlTransferIn(
        {
          requestType: 'class',
          recipient: 'interface',
          request: REQ_UPLOAD,
          value: block,
          index: this.interfaceNumber,
        },
        want,
      );
      if (r.status !== 'ok' || !r.data || r.data.byteLength === 0) break;
      out.set(new Uint8Array(r.data.buffer, 0, r.data.byteLength), off);
      off += r.data.byteLength;
      block++;
      onProgress?.('read', off, length);
    }
    await this.abort();
    if (off < length) throw new Error(`short read: ${off}/${length} bytes`);
    return out;
  }

  /**
   * Finish manifestation and hand control to the freshly written app.
   *
   * DfuSe "leave" is SET_ADDRESS to the jump target, then a ZERO-LENGTH
   * DNLOAD with wBlockNum 2, then GETSTATUS to trigger it -- what
   * `dfu-util -s <addr>:leave` sends (dfuse_do_leave). Block 0 is the
   * DfuSe command slot; an empty block 0 is not a leave request, and the
   * H750's ROM loader ignored it (the device stayed in DFU; seen 2026-11-30).
   *
   * Resolves once the request is sent; whether the device actually dropped
   * off the bus is the caller's to check.
   */
  async leave(baseAddress) {
    await this.#command(CMD_SET_ADDRESS, baseAddress);
    try {
      await this.#dnload(2, new Uint8Array(0));
      await this.getStatus();
    } catch {
      // Expected: the device resets and leaves the bus mid-request.
    }
  }

  // --- internals ---------------------------------------------------------

  #pickAlternate(address, length) {
    const alts = this.alternates();
    const end = address + length;
    const covers = (a) =>
      a.segments?.some((s) => address >= s.start && end <= s.end) ?? false;
    const hit = alts.find(covers);
    if (hit) return hit;
    if (alts.length && alts.every((a) => !a.segments)) {
      // Nothing advertised: cannot check, fall back to the first alt.
      return alts[0];
    }
    if (!alts.length) return { interfaceNumber: 0, alternate: 0 };
    const offered = alts.map((a) => a.name.trim() || `alt ${a.alternate}`).join('; ');
    throw new WrongLoaderError(
      `device offers no memory at 0x${address.toString(16)}-0x${end.toString(16)} (offers: ${offered})`,
    );
  }

  #interfaceName() {
    const cfg = this.device.configuration;
    const intf = cfg?.interfaces.find((i) => i.interfaceNumber === this.interfaceNumber);
    const alt = intf?.alternates.find((a) => a.alternateSetting === this.alternate);
    return alt?.interfaceName ?? '';
  }

  async #readFunctionalDescriptor() {
    const r = await this.device.controlTransferIn(
      {
        requestType: 'standard',
        recipient: 'device',
        request: 0x06, // GET_DESCRIPTOR
        value: 0x0200, // CONFIGURATION, index 0
        index: 0,
      },
      512,
    );
    if (r.status !== 'ok' || !r.data) return 1024;
    const d = new Uint8Array(r.data.buffer);
    let i = 0;
    while (i + 1 < d.length) {
      const len = d[i];
      const type = d[i + 1];
      if (len === 0) break;
      if (type === 0x21 && i + 6 < d.length) {
        // DFU functional descriptor:
        // bmAttributes @2, wDetachTimeOut @3..4, wTransferSize @5..6
        this.attributes = d[i + 2];
        const size = d[i + 5] | (d[i + 6] << 8);
        return size || 1024;
      }
      i += len;
    }
    return 1024;
  }

  async #dnload(blockNum, data) {
    return this.device.controlTransferOut(
      {
        requestType: 'class',
        recipient: 'interface',
        request: REQ_DNLOAD,
        value: blockNum,
        index: this.interfaceNumber,
      },
      data,
    );
  }

  async #command(cmd, addr) {
    const payload = new Uint8Array([
      cmd,
      addr & 0xff,
      (addr >>> 8) & 0xff,
      (addr >>> 16) & 0xff,
      (addr >>> 24) & 0xff,
    ]);
    const r = await this.#dnload(0, payload);
    if (r.status !== 'ok') {
      throw new Error(`DfuSe command 0x${cmd.toString(16)} rejected`);
    }
    // The first GETSTATUS executes the command; the device reports dfuDNBUSY
    // with a poll timeout, then settles into dfuDNLOAD_IDLE.
    await this.#poll([STATE.dfuDNLOAD_IDLE, STATE.dfuIDLE]);
  }

  async #poll(targets, maxIterations = 400) {
    for (let i = 0; i < maxIterations; i++) {
      const s = await this.getStatus();
      if (s.state === STATE.dfuERROR) {
        await this.clearStatus();
        throw new Error(`DFU error (bStatus ${s.status})`);
      }
      if (targets.includes(s.state)) return s;
      await sleep(Math.max(s.pollTimeout, 1));
    }
    throw new Error('timed out waiting for the device to become ready');
  }

  async #clearErrors() {
    const s = await this.getStatus();
    if (s.state === STATE.dfuERROR) {
      await this.clearStatus();
    } else if (s.state !== STATE.dfuIDLE) {
      await this.abort();
    }
  }
}
