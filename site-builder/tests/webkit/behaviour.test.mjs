// Exercise the very same Behaviour output journeys in Safari's engine.
process.env.BEHAVIOUR_WEBKIT = '1';
await import('../browser/behaviour-runtime.test.mjs');
