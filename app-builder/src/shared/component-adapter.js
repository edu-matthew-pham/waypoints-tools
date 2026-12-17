// Host-independent contract: component properties, named actions and primitive event values.
// Transport is injected so the same adapter can be used directly in a lesson or in App Builder's Embed.
import { plainValue } from '../core/embed-bridge.js';

export function bindComponent(element, { properties = {}, actions = {}, events = {} }, send) {
  const controller = new AbortController();
  for (const [type, project] of Object.entries(events)) {
    element.addEventListener(type, event => {
      for (const [name, value] of Object.entries(project(event.detail) || {})) {
        const safe = plainValue(value);
        if (safe !== undefined) send(name, safe);
      }
    }, { signal: controller.signal });
  }
  return {
    receive(name, value) {
      const safe = plainValue(value);
      if (safe === undefined) return;
      if (Object.hasOwn(properties, name)) properties[name](element, safe);
      if (Object.hasOwn(actions, name)) actions[name](element, safe);
    },
    disconnect() { controller.abort(); },
  };
}

// For a sandboxed Embed, accept only messages from its actual parent window.
export function attachEmbedAdapter(element, contract) {
  const binding = bindComponent(element, contract, (name, value) => {
    if (parent !== window) parent.postMessage({ name, value }, '*');
  });
  const onMessage = event => {
    if (event.source === parent && parent !== window && event.data && typeof event.data === 'object') {
      binding.receive(event.data.name, event.data.value);
    }
  };
  window.addEventListener('message', onMessage);
  return () => { binding.disconnect(); window.removeEventListener('message', onMessage); };
}
