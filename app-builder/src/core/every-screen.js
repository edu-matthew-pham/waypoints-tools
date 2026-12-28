// An object that shows on every screen (a menu, a header, a Back button): it's made once, on its own screen, and
// `everyScreen: true` on it brings it, and whatever is inside it, to the others. `notOn` lists the screens that go
// without it. A screen with an object of its own by that name keeps its own.
//
//   object.everyScreen = true, object.notOn = [screen id]
//
// Nothing else has to know: the runtime, the editors' lists of names and the Design tab ask for a screen with its guests.
export const isGuest = (o) => o.home !== undefined; // here from another screen: home is that screen's id

// Every object this screen shows from others, the first screens' first
export function guestsOf(project, screen) {
  const names = new Set((screen?.objects || []).map((o) => o.name)), guests = [];
  for (const s of project?.screens || []) {
    if (s.id === screen?.id) continue;
    const ids = new Set();
    for (const o of s.objects || []) {
      if (!o.everyScreen || names.has(o.name) || (o.notOn || []).includes(screen.id)) continue;
      for (const i of o.instances) if (!i.parent) ids.add(i.id);
    }
    if (!ids.size) continue;
    const all = s.objects.flatMap((o) => o.instances);
    for (let more = true; more;) { more = false; for (const i of all) if (i.parent && ids.has(i.parent) && !ids.has(i.id)) { ids.add(i.id); more = true; } }
    for (const o of s.objects) {
      const instances = o.instances.filter((i) => ids.has(i.id));
      if (!instances.length || names.has(o.name)) continue;
      names.add(o.name);
      guests.push({ ...o, instances, home: s.id });
    }
  }
  return guests;
}
// guests first: they're behind the screen's own objects, and a keyboard reaches a menu first
export function withEveryScreen(project, screen) {
  if (!screen || !project?.screens?.some((s) => s.objects?.some((o) => o.everyScreen))) return screen;
  const guests = guestsOf(project, screen);
  return guests.length ? { ...screen, objects: [...guests, ...(screen.objects || [])] } : screen;
}
export function projectWithEveryScreen(project) {
  return project.screens.some((s) => s.objects?.some((o) => o.everyScreen)) ? { ...project, screens: project.screens.map((s) => withEveryScreen(project, s)) } : project;
}
// Only something at the top of a screen can be on every screen, and only screens the app has can go without it
export function cleanEveryScreen(project) {
  const ids = new Set(project.screens.map((s) => s.id));
  for (const s of project.screens) for (const o of s.objects) {
    if (o.everyScreen !== undefined && (o.everyScreen !== true || o.instances.every((i) => i.parent))) delete o.everyScreen;
    if (o.notOn === undefined) continue;
    o.notOn = o.everyScreen && Array.isArray(o.notOn) ? o.notOn.filter((id) => ids.has(id) && id !== s.id) : [];
    if (!o.notOn.length) delete o.notOn;
  }
}

// ---- the Menu ----
// Which screens it goes to: the ones it names, in its order, or all of them. { id, name }
export function menuScreens(project, props) {
  const named = String(props.screens ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const all = project.screens.map(({ id, name }) => ({ id, name }));
  return named.length ? named.map((n) => all.find((s) => s.name === n)).filter(Boolean) : all;
}
