var LF = '\u000a';

function buildCommand(action, options) {
	options = options || {};

	switch (action) {
		case 'specify_transition_time':
			return 'set,10,19,0,' + options.value + LF;
		case 'switch_scenes':
			return 'set,11,11,0,' + options.scene + LF;
		case 'showhide_layer':
			return 'set,' + options.scene + ',41,' + options.layer + ',' + options.value + LF;
		case 'specify_input_layer':
			return 'set,' + options.scene + ',42,' + options.layer + ',' + options.input + LF;
		case 'adjust_inputvolume':
			return 'set,' + options.scene + ',1,' + options.input + ',' + options.value + LF;
		case 'adjust_overallvolume':
			return 'set,' + options.scene + ',2,0,' + options.value + LF;
	}
}

module.exports = buildCommand;
