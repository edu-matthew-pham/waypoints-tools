// Keeping one app's records in its owner's own drive, so they follow the owner to any device (My apps, my-apps.js;
// plans/private-home-plan.md). No DOM, and no sign-in: `file` does the talking (driveFile, below).
//
// The records are a file of their own, beside the app's file, so changing the app never touches them.
//   { records: 1, app, by, at, values: { <name>: <value> } }     what "Remember between visits" keeps, by name
//
// file:  read()  -> { text, version }      text is null when there's no file yet
//        version() -> what's there now     cheap: asked before every save
//        write(text) -> { version }
//        keepCopy(text)                    a second file, for the changes that weren't chosen
// say({ phase, ... }): opening, saved, saving, unsaved, newer (records from another device are in, so start the app
//        again), clash (names: the same list was changed in two places, so the owner chooses)
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export class HomeRecords {
  constructor({ file, app, by = '', say = () => {}, pause = 800, now = () => Date.now() }) {
    Object.assign(this, { file, app, by, say, pause, now });
    this.values = {}; this.base = {}; this.version = null;
    this.changed = new Set(); this.timer = null; this.saving = null; this.clash = null;
    // what the Player asks for (player.js localStore has the same shape)
    this.store = { load: (name) => structuredClone(this.values[name]), save: (name, value) => this.#change(name, value) };
  }
  get unsaved() { return this.changed.size > 0 || !!this.saving; }

  // start(): what to begin with ({ name: value }) when there's no records file yet
  async open(start) {
    this.say({ phase: 'opening' });
    const got = await this.#read();
    this.#take(got);
    if (got.isNew && start) { this.values = structuredClone(await start()) || {}; await this.#write(structuredClone(this.values)); this.lastBy = this.by; }
    this.say({ phase: 'saved', at: this.at, by: this.lastBy });
  }

  #change(name, value) {
    const v = value === undefined ? undefined : structuredClone(value);
    if (same(v, this.values[name])) return;
    this.values[name] = v;
    this.changed.add(name);
    if (this.clash) return;
    this.say({ phase: 'saving' });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), this.pause);
  }

  // -> whether everything is in the drive
  save() { clearTimeout(this.timer); this.saving ??= this.#save().finally(() => { this.saving = null; }); return this.saving; }
  async #save() {
    while (this.changed.size) {
      if (this.clash) return false;
      clearTimeout(this.timer); // a change made during the last write goes in this one
      const sending = new Set(this.changed);
      try {
        // Saved somewhere else since? Lists only they changed come in; one that both changed is the owner's choice
        let brought = false;
        if ((await this.file.version()) !== this.version) {
          const theirs = await this.#read(), both = [...this.changed].filter((n) => !same(theirs.values[n], this.base[n]) && !same(theirs.values[n], this.values[n]));
          if (both.length) { this.clash = theirs; this.say({ phase: 'clash', names: both, by: theirs.by }); return false; }
          brought = this.#merge(theirs);
        }
        const values = structuredClone(this.values);
        this.changed.clear();
        await this.#write(values);
        if (brought) this.say({ phase: 'newer', by: this.lastBy });
      } catch (problem) {
        for (const n of sending) this.changed.add(n);
        this.say({ phase: 'unsaved', problem });
        return false;
      }
    }
    this.say({ phase: 'saved', at: this.at, by: this.by });
    return true;
  }
  async #write(values) {
    const at = this.now();
    const { version } = await this.file.write(JSON.stringify({ records: 1, app: this.app, by: this.by, at, values }));
    this.version = version; this.base = values; this.at = at;
  }

  // The owner came back to this device: bring in anything saved on another one
  async check() {
    if (this.clash || this.saving) return;
    if (this.changed.size) { await this.save(); return; }
    try {
      if ((await this.file.version()) === this.version) { if (!this.changed.size) this.say({ phase: 'saved', at: this.at, by: this.lastBy }); return; }
      const theirs = await this.#read();
      if (this.changed.size) { await this.save(); return; } // changed while it was asking
      this.#take(theirs);
      this.say({ phase: 'newer', by: this.lastBy });
    } catch (problem) { this.say({ phase: 'unsaved', problem }); }
  }

  // After a clash. mine: keep this device's lists. Either way the other ones are kept in a copy
  async choose(mine) {
    const theirs = this.clash;
    if (!theirs) return;
    const asFile = (values, by) => JSON.stringify({ records: 1, app: this.app, by, at: this.now(), values });
    try { await this.file.keepCopy(mine ? asFile(theirs.values, theirs.by) : asFile(this.values, this.by)); } catch (problem) { this.say({ phase: 'unsaved', problem }); return; }
    this.clash = null;
    if (!mine) { this.changed.clear(); this.#take(theirs); this.say({ phase: 'newer', by: this.lastBy }); return; }
    this.#merge(theirs);
    if (await this.save()) this.say({ phase: 'newer', by: this.by });
  }

  // Their lists, except the ones changed here -> whether anything came in
  #merge(theirs) {
    let brought = false;
    for (const n of new Set([...Object.keys(theirs.values), ...Object.keys(this.values)])) {
      if (this.changed.has(n) || same(theirs.values[n], this.values[n])) continue;
      this.values[n] = structuredClone(theirs.values[n]); brought = true;
    }
    this.base = theirs.values; this.version = theirs.version; this.lastBy = theirs.by;
    return brought;
  }
  #take(got) { this.values = structuredClone(got.values); this.base = got.values; this.version = got.version; this.at = got.at; this.lastBy = got.by; }
  async #read() {
    const { text, version } = await this.file.read();
    if (text == null) return { values: {}, version, by: '', at: null, isNew: true };
    const d = JSON.parse(text);
    if (d?.records !== 1 || d.app !== this.app || !d.values || typeof d.values !== 'object') throw new Error('These aren’t this app’s records');
    return { values: d.values, version, by: d.by || '', at: d.at ?? null };
  }
}

// One app's records file in a drive (gdrive.js, onedrive.js). It's found by the end of the app file's id, so renaming
// either file doesn't lose it, and it isn't an .app file, so it's never offered as an app to open.
export const recordsEnding = (appId) => `.${String(appId).replace(/[^\w-]/g, '').slice(-10)}.records.json`;
export function driveFile(drive, app, now = () => new Date()) {
  const ending = recordsEnding(app.id), base = app.name.replace(/\.app\.(json|zip)$/i, ''), type = 'application/json';
  let id = null;
  const find = async () => { if (!id) id = (await drive.listRecords(ending))[0]?.id || null; return id; };
  return {
    // the version is asked for first: if the file changes in between, the next check reads it again
    async read() {
      if (!(await find())) return { text: null, version: null };
      const version = await drive.version(id);
      return { text: new TextDecoder().decode(await drive.open(id)), version };
    },
    version: async () => ((await find()) ? drive.version(id) : null),
    async write(text) {
      const done = await drive.save({ name: base + ending, data: text, type, id: await find() });
      id = done.id;
      return { version: done.version ?? await drive.version(id) };
    },
    async keepCopy(text) {
      const d = now(), two = (n) => String(n).padStart(2, '0');
      await drive.save({ name: `${base} records copy ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}.json`, data: text, type });
    },
  };
}
