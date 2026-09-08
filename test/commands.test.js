var assert = require('assert');
var buildCommand = require('../commands');

assert.strictEqual(
	buildCommand('showhide_layer', { scene: '15', layer: '2', value: '1' }),
	'set,15,41,2,1\n'
);
assert.strictEqual(
	buildCommand('specify_input_layer', { scene: '4', layer: '3', input: '4' }),
	'set,4,42,3,4\n'
);
assert.strictEqual(buildCommand('unknown', {}), undefined);

console.log('command tests passed');
