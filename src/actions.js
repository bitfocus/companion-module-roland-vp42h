// Protocol: XS-42H / VP-42H reference manual version 1.3, "LAN/RS-232 command reference"

const numbered = (label, count) =>
	Array.from({ length: count }, (_, i) => ({ id: String(i), label: `${label} ${i + 1}` }))
const dropdown = (id, label, choices) => ({ type: 'dropdown', id, label, default: choices[0].id, choices })

const INPUTS = numbered('Input', 4)
const scene = dropdown('scene', 'Scene', numbered('Scene', 10))
const layer = dropdown('layer', 'Layer', numbered('Layer', 4))
const videoInput = dropdown('input', 'Input', [...INPUTS, { id: '4', label: 'Black' }])
const audioInput = dropdown('input', 'Input', INPUTS)
const visibility = dropdown('value', 'Show/Hide', [
	{ id: '1', label: 'Show (Enabled)' },
	{ id: '0', label: 'Hide (Disabled)' },
])
const volume = { type: 'number', id: 'value', label: 'Volume', default: 0, min: 0, max: 127 }

export function getActions(instance) {
	const action = (name, options, command) => ({
		name,
		options,
		callback: ({ options: values }) => instance.device?.send(command(values)),
	})

	return {
		specify_transition_time: action(
			'Specify the video/scene transition time',
			[{ type: 'number', id: 'value', label: 'Time (ms)', default: 0, min: 0, max: 4000 }],
			({ value }) => `set,10,19,0,${value}`,
		),
		switch_scenes: action('Switch scenes', [scene], ({ scene }) => `set,11,11,0,${scene}`),
		showhide_layer: action(
			'Show/Hide a layer',
			[scene, layer, visibility],
			({ scene, layer, value }) => `set,${scene},41,${layer},${value}`,
		),
		specify_input_layer: action(
			'Specify the input channel assigned to a layer',
			[scene, layer, videoInput],
			({ scene, layer, input }) => `set,${scene},42,${layer},${input}`,
		),
		adjust_inputvolume: action(
			'Adjust the input channel volume',
			[scene, audioInput, volume],
			({ scene, input, value }) => `set,${scene},1,${input},${value}`,
		),
		adjust_overallvolume: action(
			'Adjust the overall volume',
			[scene, volume],
			({ scene, value }) => `set,${scene},2,0,${value}`,
		),
	}
}
